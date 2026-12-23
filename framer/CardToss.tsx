import * as React from "react"
import { useEffect, useRef, useState } from "react"
import {
    motion,
    useInView,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
    type MotionValue,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Card Toss by Cycloto (https://cycloto.com)
// A pile of photo cards that pins to the screen while you scroll. The front
// card is tossed aside with a spin, the next one straightens and steps
// forward, and the cards behind it fan out again.

interface CardItem {
    title?: string
    image?: { src?: string; srcSet?: string; alt?: string }
    video?: string
    link?: string
    newTab?: boolean
}

interface PileSettings {
    show: number
    tilt: number
    visible: number
    darken: number
    border: string
    borderWidth: number
    shadow: number
}

interface MotionSettings {
    direction: "alternate" | "left" | "right"
    spin: number
    scroll: number
    hold: number
    smoothing: number
    spring: number
}

interface Props {
    cards: CardItem[]
    cardWidth: number
    ratio: number
    radius: number
    background: string
    pile: PileSettings
    motion: MotionSettings
    showTitles: boolean
    titleColor: string
    titleFont: React.CSSProperties
    style?: React.CSSProperties
}

const IMG = "https://images.unsplash.com/photo-"
const Q = "?w=1600&h=1200&fit=crop&q=80&auto=format"

// Demo cards, used only when the Cards list is empty.
const DEFAULT_CARDS: CardItem[] = [
    { title: "Still Water", image: { src: IMG + "1482192505345-5655af888cc4" + Q, alt: "Wooden boathouse on a calm mountain lake" } },
    { title: "Dry Heat", image: { src: IMG + "1473580044384-7ba9967e16a0" + Q, alt: "Rippled sand dunes under a low sun" } },
    { title: "Above Cloud", image: { src: IMG + "1506905925346-21bda4d32df4" + Q, alt: "Snowy peaks above a sea of clouds at dusk" } },
    { title: "Low Tide", image: { src: IMG + "1507525428034-b723cf961d3e" + Q, alt: "Turquoise waves on a pink beach at sunrise" } },
    { title: "Deep Green", image: { src: IMG + "1441974231531-c6227db76b6e" + Q, alt: "Path through a sunlit green forest" } },
    { title: "Open Sea", image: { src: IMG + "1518837695005-2083093ee35b" + Q, alt: "Dark blue sea under a pale sky" } },
]

const PILE: PileSettings = { show: 6, tilt: 4, visible: 3, darken: 8, border: "rgba(255, 255, 255, 0.35)", borderWidth: 1, shadow: 45 }
const MOTION: MotionSettings = { direction: "alternate", spin: 14, scroll: 90, hold: 20, smoothing: 65, spring: 20 }

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// How far a card leans out at each step back in the pile. Neighbours lean
// opposite ways, so the third card (same side as the first) has to go further
// to stay visible.
const FAN = [0, 1, 1.15, 2, 2.15, 2.8]
function fan(depth: number) {
    if (depth <= 0) return depth
    const i = Math.min(Math.floor(depth), FAN.length - 2)
    return mix(FAN[i], FAN[i + 1], Math.min(depth - i, 1))
}

// Moves the pile one step forward and lets it go slightly past, then settle.
function settle(t: number, amount: number) {
    const u = t - 1
    return 1 + (amount + 1) * u * u * u + amount * u * u
}

interface Pose {
    depth: number // 0 = front, 1 = first covered card, and so on
    toss: number // 0 = still on the pile, 1 = gone
}

function poseAt(index: number, position: number, hold: number, spring: number, reduce: boolean): Pose {
    const front = Math.floor(position)
    const part = position - front
    const t = clamp((part - hold) / (1 - hold), 0, 1)
    if (index < front) return { depth: 0, toss: 1 }
    if (index === front) return { depth: 0, toss: t }
    // The pile waits a moment, so the tossed card is on its way out first.
    const step = reduce ? (t > 0 ? 1 : 0) : settle(clamp((t - 0.22) / 0.78, 0, 1), spring)
    return { depth: index - front - step, toss: 0 }
}

interface CardProps {
    item: CardItem
    index: number
    count: number
    position: MotionValue<number>
    active: number
    playing: boolean
    isStatic: boolean
    reduce: boolean
    ratio: number
    radius: number
    pile: PileSettings
    move: MotionSettings
    onFocusCard: (index: number) => void
}

function Card(p: CardProps) {
    const { item, index, count, position, active, playing, isStatic, reduce, ratio, radius, pile, move, onFocusCard } = p
    const hold = clamp(move.hold / 100, 0, 0.8)
    const spring = (move.spring / 100) * 1.7
    const lean = index % 2 ? 1 : -1
    const side = move.direction === "left" ? -1 : move.direction === "right" ? 1 : lean
    const videoRef = useRef<HTMLVideoElement>(null)

    // Percentages are of the card itself, so the pile looks the same at any size.
    const transform = useTransform(position, (v: number) => {
        const { depth, toss } = poseAt(index, v, hold, spring, reduce)
        if (toss > 0 && !reduce) {
            const out = toss * toss * (1.6 - 0.6 * toss)
            const x = side * out
            // A small lift first, then the card drops as it flies off.
            const y = -14 * toss + 24 * toss * toss
            const size = 1 + 0.025 * Math.sin(Math.PI * Math.min(toss * 1.4, 1))
            return `translate(calc(${x * 90}% + ${x * 50}vw), ${y}%) rotate(${side * move.spin * Math.pow(toss, 1.2)}deg) scale(${size})`
        }
        const f = fan(depth)
        return `translate(${lean * f * pile.show}%, 0%) rotate(${lean * f * pile.tilt}deg) scale(${1 - 0.018 * Math.max(depth, 0)})`
    })
    const opacity = useTransform(position, (v: number) => {
        const { depth, toss } = poseAt(index, v, hold, spring, reduce)
        if (toss > 0) return reduce ? 1 - toss : toss >= 1 ? 0 : 1
        return clamp(pile.visible + 1 - depth, 0, 1)
    })
    const visibility = useTransform(opacity, (v: number) => (v <= 0 ? "hidden" : "visible"))
    const shade = useTransform(position, (v: number) => {
        const { depth } = poseAt(index, v, hold, spring, reduce)
        return clamp((Math.max(depth, 0) * pile.darken) / 100, 0, 0.85)
    })

    useEffect(() => {
        const el = videoRef.current
        if (!el || isStatic) return
        if (playing && !reduce) el.play().catch(() => {})
        else el.pause()
    }, [playing, isStatic, reduce, item.video])

    const fill: React.CSSProperties = {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
    }
    const image = item.image
    const label = item.title || (image && image.alt) || "Card " + (index + 1)
    const s = pile.shadow / 100

    return (
        <motion.div
            role="group"
            aria-label={index + 1 + " of " + count + ": " + label}
            style={{
                gridArea: "1 / 1",
                position: "relative",
                width: "100%",
                aspectRatio: String(ratio),
                zIndex: count - index,
                borderRadius: radius,
                // The shadow is tight on purpose: it separates the cards without
                // hiding the ones behind.
                boxShadow: `0 2px 6px rgba(0,0,0,${s * 0.6}), 0 18px 40px -12px rgba(0,0,0,${s})`,
                transform,
                opacity,
                visibility,
                pointerEvents: index === active ? "auto" : "none",
                willChange: "transform",
            }}
        >
            <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: "#26262C" }}>
                {item.video ? (
                    <video
                        ref={videoRef}
                        src={item.video}
                        poster={image && image.src}
                        aria-label={(image && image.alt) || label}
                        muted
                        loop
                        playsInline
                        preload={index < 2 ? "auto" : "metadata"}
                        style={fill}
                    />
                ) : image && image.src ? (
                    <img
                        src={image.src}
                        srcSet={image.srcSet}
                        sizes="(max-width: 809px) 72vw, 800px"
                        alt={image.alt || item.title || ""}
                        draggable={false}
                        decoding="async"
                        style={fill}
                    />
                ) : null}
                <motion.div aria-hidden style={{ position: "absolute", inset: 0, background: "#000", opacity: shade }} />
                <div
                    aria-hidden
                    style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: `inset 0 0 0 ${pile.borderWidth}px ${pile.border}` }}
                />
            </div>
            {item.link ? (
                <a
                    href={item.link}
                    target={item.newTab ? "_blank" : undefined}
                    rel={item.newTab ? "noopener" : undefined}
                    aria-label={label}
                    onFocus={() => onFocusCard(index)}
                    style={{ position: "absolute", inset: 0, borderRadius: radius, outlineOffset: 4 }}
                />
            ) : null}
        </motion.div>
    )
}

interface TitleProps {
    text: string
    index: number
    position: MotionValue<number>
    hold: number
    reduce: boolean
}

// Splits a title in two, so half sits on each side of the pile.
function halves(title: string): [string, string] {
    const words = title.trim().split(/\s+/).filter(Boolean)
    const cut = Math.ceil(words.length / 2)
    return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")]
}

// One half of a title. It rolls up as the next one rolls in.
function Title({ text, index, position, hold, reduce }: TitleProps) {
    const offset = (v: number) => {
        const front = Math.floor(v)
        const t = clamp((v - front - hold) / (1 - hold), 0, 1)
        return index - front - t * t * (3 - 2 * t)
    }
    const y = useTransform(position, (v: number) => (reduce ? "0%" : clamp(offset(v), -1, 1) * 105 + "%"))
    const opacity = useTransform(position, (v: number) => {
        const d = Math.abs(offset(v))
        return d >= 1 ? 0 : reduce ? 1 - d : 1
    })
    return (
        <motion.span style={{ gridArea: "1 / 1", display: "block", whiteSpace: "nowrap", y, opacity }}>
            {text}
        </motion.span>
    )
}

/**
 * Card Toss
 *
 * @framerDisableUnlink
 * @framerIntrinsicWidth 1200
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function CardToss(props: Props) {
    const {
        cards = [],
        cardWidth = 720,
        ratio = 1.33,
        radius = 20,
        background = "#111113",
        showTitles = false,
        titleColor = "#FFFFFF",
        titleFont = { fontSize: 120, lineHeight: "1.2em", letterSpacing: "-0.04em", fontWeight: 600 },
        style,
    } = props
    const pile: PileSettings = { ...PILE, ...props.pile }
    const move: MotionSettings = { ...MOTION, ...props.motion }

    const isStatic = useIsStaticRenderer()
    const reduce = !!useReducedMotion()

    const picked = (cards || []).filter((c) => c && ((c.image && c.image.src) || c.video))
    const list = picked.length ? picked : DEFAULT_CARDS
    const count = list.length

    const rootRef = useRef<HTMLElement>(null)
    const pileRef = useRef<HTMLDivElement>(null)
    const inView = useInView(rootRef)

    // Scroll length: one step per tossed card, plus a short rest on the last one.
    const step = Math.max(move.scroll, 20)
    const rest = 30
    const travel = (count - 1) * step
    const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] })
    const smooth = useSpring(scrollYProgress, {
        stiffness: 420 - clamp(move.smoothing, 0, 100) * 3.4,
        damping: 42,
        mass: 0.6,
        restDelta: 0.0001,
    })
    const source = move.smoothing > 0 && !reduce ? smooth : scrollYProgress
    // 0 = first card in front, count - 1 = last card in front.
    const position = useTransform(source, (v: number) =>
        isStatic || count < 2 ? 0 : clamp((v * (travel + rest)) / step, 0, count - 1)
    )

    const [active, setActive] = useState(0)
    useMotionValueEvent(position, "change", (v: number) => {
        const next = Math.round(v)
        setActive((prev) => (prev === next ? prev : next))
    })

    // Keyboard: moving focus to a card's link scrolls that card to the front.
    const showCard = (index: number) => {
        const el = rootRef.current
        if (!el || index === active) return
        const top = el.getBoundingClientRect().top + window.scrollY
        window.scrollTo({ top: top + (index * step * window.innerHeight) / 100, behavior: reduce ? "auto" : "smooth" })
    }

    // Big Titles need to know how much room is left around the pile.
    const [room, setRoom] = useState({ stage: 1200, pile: 720 })
    useEffect(() => {
        const root = rootRef.current
        const el = pileRef.current
        if (!showTitles || !root || !el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(() => {
            const next = { stage: root.offsetWidth, pile: el.offsetWidth }
            if (next.stage && next.pile) setRoom(next)
        })
        ro.observe(root)
        ro.observe(el)
        return () => ro.disconnect()
    }, [showTitles])

    const baseSize = parseFloat(String((titleFont && titleFont.fontSize) || 120)) || 120
    const titles = list.map((item) => halves(item.title || ""))
    const longest = Math.max(1, ...titles.map(([a, b]) => Math.max(a.length, b.length)))
    const side = (room.stage - room.pile * 1.24) / 2 - 24
    // Words sit left and right of the pile, or above and below when it is narrow.
    const stacked = side < 170
    const titleSize = Math.max(16, Math.min(baseSize, (stacked ? room.stage - 40 : side) / (longest * 0.6)))

    // Card Width is meant for a 1440px screen: it grows a little on bigger
    // screens and always fits both the width and the height.
    const grown = `clamp(${cardWidth}px, ${((cardWidth / 1440) * 100).toFixed(2)}vw, ${Math.round(cardWidth * 1.3)}px)`
    const width = isStatic ? `min(${cardWidth}px, 72%)` : `min(${grown}, 72%, ${Math.round(68 * ratio)}vh)`

    return (
        <section
            ref={rootRef}
            aria-label="Card gallery"
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: isStatic ? 800 : `calc(100vh + ${travel + (count > 1 ? rest : 0)}vh)`,
                background,
            }}
        >
            <div
                style={{
                    position: isStatic ? "absolute" : "sticky",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: isStatic ? "100%" : "100vh",
                    overflow: "hidden",
                    display: "grid",
                    placeItems: "center",
                    isolation: "isolate",
                }}
            >
                {showTitles ? (
                    <div
                        aria-hidden
                        style={{
                            gridArea: "1 / 1",
                            display: "flex",
                            flexDirection: stacked ? "column" : "row",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: stacked ? room.pile / ratio + room.pile * 0.2 : room.pile * 1.24,
                            width: "100%",
                            color: titleColor,
                            ...titleFont,
                            fontSize: titleSize,
                        }}
                    >
                        {[0, 1].map((half) => (
                            <div
                                key={half}
                                style={{
                                    display: "grid",
                                    flex: stacked ? "none" : "1 1 0",
                                    minWidth: 0,
                                    overflow: "hidden",
                                    justifyItems: stacked ? "center" : half ? "start" : "end",
                                }}
                            >
                                {titles.map((words, i) => (
                                    <Title
                                        key={i}
                                        text={words[half]}
                                        index={i}
                                        position={position}
                                        hold={clamp(move.hold / 100, 0, 0.8)}
                                        reduce={reduce}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                ) : null}
                <div ref={pileRef} style={{ gridArea: "1 / 1", display: "grid", width }}>
                    {list.map((item, i) => (
                        <Card
                            key={i}
                            item={item}
                            index={i}
                            count={count}
                            position={position}
                            active={active}
                            playing={inView && i >= active - 1 && i <= active + 1}
                            isStatic={isStatic}
                            reduce={reduce}
                            ratio={ratio}
                            radius={radius}
                            pile={pile}
                            move={move}
                            onFocusCard={showCard}
                        />
                    ))}
                </div>
            </div>
        </section>
    )
}

const num = (title: string, defaultValue: number, min: number, max: number, more?: object) => ({
    type: ControlType.Number as const,
    title,
    defaultValue,
    min,
    max,
    step: 1,
    ...more,
})

addPropertyControls(CardToss, {
    cards: {
        type: ControlType.Array,
        title: "Cards",
        maxCount: 8,
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "Title", defaultValue: "New Card" },
                image: { type: ControlType.ResponsiveImage, title: "Image" },
                video: {
                    type: ControlType.File,
                    title: "Video",
                    allowedFileTypes: ["mp4", "webm", "mov"],
                    description: "Optional. Plays muted on loop.",
                },
                link: { type: ControlType.Link, title: "Link" },
                newTab: { type: ControlType.Boolean, title: "New Tab", defaultValue: false },
            },
        },
    },
    cardWidth: num("Card Width", 720, 200, 1400, { step: 10, unit: "px", description: "On a 1440px screen. Grows and shrinks with the screen." }),
    ratio: num("Card Shape", 1.33, 0.5, 2.4, { step: 0.01, description: "Width ÷ height. 1 = square, below 1 = tall." }),
    radius: num("Radius", 20, 0, 80, { unit: "px" }),
    background: { type: ControlType.Color, title: "Background", defaultValue: "#111113" },
    pile: {
        type: ControlType.Object,
        title: "Pile",
        controls: {
            show: num("Show", PILE.show, 0, 16, { step: 0.5, unit: "%", description: "How much covered cards stick out." }),
            tilt: num("Tilt", PILE.tilt, 0, 15, { step: 0.5, unit: "°" }),
            visible: num("Visible", PILE.visible, 1, 5, { displayStepper: true, description: "Covered cards you can see." }),
            darken: num("Darken", PILE.darken, 0, 40, { unit: "%", description: "Per step back." }),
            border: { type: ControlType.Color, title: "Border", defaultValue: PILE.border },
            borderWidth: num("Border Width", PILE.borderWidth, 0, 24, { step: 0.5, unit: "px", displayStepper: true, description: "0 = no border." }),
            shadow: num("Shadow", PILE.shadow, 0, 100, { unit: "%" }),
        },
    },
    motion: {
        type: ControlType.Object,
        title: "Motion",
        controls: {
            direction: {
                type: ControlType.Enum,
                title: "Toss",
                options: ["alternate", "left", "right"],
                optionTitles: ["Both Sides", "Left", "Right"],
                defaultValue: MOTION.direction,
            },
            spin: num("Spin", MOTION.spin, 0, 90, { unit: "°" }),
            scroll: num("Scroll / Card", MOTION.scroll, 30, 200, { step: 5, unit: "vh" }),
            hold: num("Pause", MOTION.hold, 0, 60, { step: 5, unit: "%", description: "Rest on each card before the toss." }),
            smoothing: num("Smoothing", MOTION.smoothing, 0, 100, { step: 5 }),
            spring: num("Spring", MOTION.spring, 0, 100, { step: 5, description: "Bounce of the pile as it steps forward." }),
        },
    },
    showTitles: { type: ControlType.Boolean, title: "Big Titles", defaultValue: false, enabledTitle: "Show", disabledTitle: "Hide", description: "Two-word titles look best." },
    titleColor: { type: ControlType.Color, title: "Title Color", defaultValue: "#FFFFFF", hidden: (p: Props) => !p.showTitles },
    titleFont: {
        type: ControlType.Font,
        title: "Title Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        displayTextAlignment: false,
        defaultValue: { variant: "Semibold", fontSize: 120, lineHeight: "1.2em", letterSpacing: "-0.04em" },
        description: "Used when Big Titles is on.\n\nCreated by [Cycloto](https://cycloto.com)",
    },
})
