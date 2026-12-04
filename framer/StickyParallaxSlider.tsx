import * as React from "react"
import { useEffect, useRef, useState } from "react"
import {
    motion,
    useScroll,
    useSpring,
    useTransform,
    useMotionValueEvent,
    useReducedMotion,
    type MotionValue,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Sticky Parallax Slider by Cycloto (https://cycloto.com)
// The section pins to the screen while you scroll down. The row of cards
// slides sideways, each photo drifts inside its card (parallax), and the
// number at the bottom shows which slide is in the centre.

interface ImageItem {
    src?: string
    srcSet?: string
    alt?: string
}

interface Props {
    images: ImageItem[]
    background: string
    cardWidth: number
    cardHeight: number
    gap: number
    radius: number
    scrollPerSlide: number
    parallax: number
    smoothing: number
    mobileScale: number
    showTotal: boolean
    counterColor: string
    counterFont: any
    counterBottom: number
    style?: React.CSSProperties
}

const IMG = "https://images.unsplash.com/photo-"
const Q = "?w=1000&q=80&auto=format&fit=crop"

// Fallback photos, used only when the Images list is empty.
const DEFAULT_IMAGES: ImageItem[] = [
    { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall" },
    { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk" },
    { src: IMG + "1534787238916-9ba6764efd4f" + Q, alt: "Empty road curving through a dark forest" },
    { src: IMG + "1492144534655-ae79c964c9d7" + Q, alt: "Silver muscle car in a dim garage" },
    { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Deep blue and red abstract gradient" },
    { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing" },
    { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light" },
    { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave" },
    { src: IMG + "1544636331-e26879cd4d9b" + Q, alt: "White hypercar front under city lights" },
    { src: IMG + "1511919884226-fd3cad34687c" + Q, alt: "Yellow supercar parked under trees" },
]

interface CardProps {
    index: number
    item: ImageItem
    progress: MotionValue<number>
    count: number
    step: number
    stageWidth: number
    width: number
    height: number
    radius: number
    drift: number
}

// One card. The photo is wider than the card and slides against the
// row's movement, so it looks like it sits a little further back.
function Card(p: CardProps) {
    const { index, item, progress, count, step, stageWidth, width, height, radius, drift } = p

    const imageX = useTransform(progress, (value: number) => {
        if (!drift) return 0
        // Distance of this card from the centre of the screen, in px.
        const offset = (index - value * (count - 1)) * step
        let t = offset / Math.max(stageWidth / 2, 1)
        if (t > 1) t = 1
        if (t < -1) t = -1
        return -t * drift
    })

    return (
        <div
            style={{
                position: "relative",
                flexShrink: 0,
                width: width,
                height: height,
                borderRadius: radius,
                overflow: "hidden",
                background: "rgba(255, 255, 255, 0.04)",
            }}
        >
            <motion.img
                src={item.src}
                srcSet={item.srcSet}
                alt={item.alt || "Gallery image " + (index + 1)}
                draggable={false}
                loading={index < 4 ? "eager" : "lazy"}
                style={{
                    position: "absolute",
                    top: 0,
                    left: -drift,
                    width: width + drift * 2,
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    userSelect: "none",
                    pointerEvents: "none",
                    x: imageX,
                }}
            />
        </div>
    )
}

/**
 * Sticky Parallax Slider
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function StickyParallaxSlider(props: Props) {
    const {
        images = [],
        background = "#0D0D0E",
        cardWidth = 300,
        cardHeight = 430,
        gap = 14,
        radius = 2,
        scrollPerSlide = 45,
        parallax = 16,
        smoothing = 60,
        mobileScale = 72,
        showTotal = false,
        counterColor = "rgba(242, 242, 242, 0.85)",
        counterFont = { fontSize: 14, lineHeight: "1.2em", letterSpacing: "0.02em" },
        counterBottom = 40,
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()

    // Use the images from the panel; fall back to the demo set if empty.
    const picked = (images || []).filter((img) => img && img.src)
    const list = picked.length ? picked : DEFAULT_IMAGES
    const count = list.length

    const rootRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)

    // Measure the stage so cards can shrink on small screens.
    const [stageWidth, setStageWidth] = useState(1200)
    useEffect(() => {
        const el = stageRef.current
        if (!el) return
        setStageWidth(el.getBoundingClientRect().width || 1200)
        if (typeof ResizeObserver === "undefined") return
        const observer = new ResizeObserver((entries) => {
            const w = entries[0].contentRect.width
            if (w > 0) setStageWidth(w)
        })
        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    const scale = stageWidth < 810 ? mobileScale / 100 : 1
    const w = Math.round(cardWidth * scale)
    const h = Math.round(cardHeight * scale)
    const g = Math.round(gap * scale)
    const step = w + g
    const drift = reduceMotion ? 0 : Math.round((w * parallax) / 100)

    // 0 when the section reaches the top, 1 when its end leaves the screen.
    const { scrollYProgress } = useScroll({
        target: rootRef,
        offset: ["start start", "end end"],
    })
    const smooth = useSpring(scrollYProgress, {
        stiffness: Math.max(40, 300 - smoothing * 2.6),
        damping: 32,
        restDelta: 0.0001,
    })
    const progress = reduceMotion || smoothing <= 0 ? scrollYProgress : smooth

    const trackX = useTransform(progress, (value: number) => -value * (count - 1) * step)

    // Current slide number (1 based).
    const [active, setActive] = useState(1)
    useMotionValueEvent(progress, "change", (value: number) => {
        let n = Math.round(value * (count - 1)) + 1
        if (n < 1) n = 1
        if (n > count) n = count
        setActive((prev) => (prev === n ? prev : n))
    })

    const height = isStatic
        ? 800
        : "calc(100vh + " + (count - 1) * scrollPerSlide + "vh)"

    return (
        <section
            ref={rootRef}
            aria-label="Image gallery"
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: height,
                background: background,
            }}
        >
            <div
                ref={stageRef}
                style={{
                    position: isStatic ? "absolute" : "sticky",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: isStatic ? 800 : "100vh",
                    overflow: "hidden",
                }}
            >
                <motion.div
                    style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        marginLeft: -w / 2,
                        marginTop: -h / 2,
                        display: "flex",
                        gap: g,
                        x: trackX,
                        willChange: "transform",
                    }}
                >
                    {list.map((item, i) => (
                        <Card
                            key={i}
                            index={i}
                            item={item}
                            progress={progress}
                            count={count}
                            step={step}
                            stageWidth={stageWidth}
                            width={w}
                            height={h}
                            radius={radius}
                            drift={drift}
                        />
                    ))}
                </motion.div>

                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: counterBottom,
                        display: "flex",
                        justifyContent: "center",
                        color: counterColor,
                        fontVariantNumeric: "tabular-nums",
                        ...counterFont,
                    }}
                >
                    <motion.span
                        key={active}
                        initial={isStatic || reduceMotion ? false : { opacity: 0.25 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3, ease: "linear" }}
                        style={{ display: "inline-block" }}
                    >
                        {active}
                    </motion.span>
                    {showTotal ? <span style={{ opacity: 0.5 }}>{" — " + count}</span> : null}
                </div>
            </div>
        </section>
    )
}

addPropertyControls(StickyParallaxSlider, {
    images: {
        type: ControlType.Array,
        title: "Images",
        control: { type: ControlType.ResponsiveImage },
        maxCount: 30,
    },
    background: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#0D0D0E",
    },
    cardWidth: {
        type: ControlType.Number,
        title: "Card Width",
        defaultValue: 300,
        min: 120,
        max: 800,
        step: 1,
        unit: "px",
    },
    cardHeight: {
        type: ControlType.Number,
        title: "Card Height",
        defaultValue: 430,
        min: 120,
        max: 1000,
        step: 1,
        unit: "px",
    },
    gap: {
        type: ControlType.Number,
        title: "Gap",
        defaultValue: 14,
        min: 0,
        max: 120,
        step: 1,
        unit: "px",
    },
    radius: {
        type: ControlType.Number,
        title: "Radius",
        defaultValue: 2,
        min: 0,
        max: 60,
        step: 1,
        unit: "px",
    },
    scrollPerSlide: {
        type: ControlType.Number,
        title: "Scroll / Slide",
        description: "How far you scroll (in % of screen height) to move one slide.",
        defaultValue: 45,
        min: 10,
        max: 200,
        step: 5,
        unit: "vh",
    },
    parallax: {
        type: ControlType.Number,
        title: "Parallax",
        description: "How far each photo drifts inside its card.",
        defaultValue: 16,
        min: 0,
        max: 40,
        step: 1,
        unit: "%",
    },
    smoothing: {
        type: ControlType.Number,
        title: "Smoothing",
        defaultValue: 60,
        min: 0,
        max: 100,
        step: 5,
    },
    mobileScale: {
        type: ControlType.Number,
        title: "Small Screens",
        description: "Card size below 810px wide.",
        defaultValue: 72,
        min: 30,
        max: 100,
        step: 1,
        unit: "%",
    },
    showTotal: {
        type: ControlType.Boolean,
        title: "Show Total",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
    },
    counterColor: {
        type: ControlType.Color,
        title: "Number Color",
        defaultValue: "rgba(242, 242, 242, 0.85)",
    },
    counterFont: {
        type: ControlType.Font,
        title: "Number Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: {
            fontSize: 14,
            lineHeight: "1.2em",
            letterSpacing: "0.02em",
        },
    },
    counterBottom: {
        type: ControlType.Number,
        title: "Number Bottom",
        defaultValue: 40,
        min: 0,
        max: 300,
        step: 1,
        unit: "px",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
