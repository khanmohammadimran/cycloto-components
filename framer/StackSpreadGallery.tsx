import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Free Unsplash photos (cars, cyclists, abstract) used when no images are set
const DEFAULT_IMAGES = [
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=900&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=900&q=80&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=900&q=80&auto=format&fit=crop",
]

type ImageValue = { src?: string; srcSet?: string; alt?: string } | string | null | undefined
type Phase = "pile" | "spread" | "focus"

interface Props {
    images: ImageValue[]
    canvasState: "spread" | "stack"
    cardWidth: number
    aspect: number
    radius: number
    spacing: number
    tilt: number
    skew: number
    perspective: number
    curve: number
    frontSide: "right" | "left"
    trigger: string
    autoplay: boolean
    clickToFront: boolean
    focusScale: number
    focusDuration: number
    stackPeek: number
    pileSpeed: number
    enterScale: number
    enterDuration: number
    pileRotation: number
    stackOffset: number
    pileHold: number
    spreadDuration: number
    bounce: number
    stagger: number
    holdDuration: number
    stackHold: number
    hoverLift: number
    hoverScale: number
    hoverDuration: number
    autoFit: boolean
    fitPadding: number
    shadow: boolean
    shadowColor: string
    shadowBlur: number
    borderWidth: number
    borderColor: string
    style?: React.CSSProperties
}

function toImage(value: ImageValue, index: number) {
    const fallbackAlt = "Gallery image " + (index + 1)
    if (!value) return null
    if (typeof value === "string") return { src: value, srcSet: undefined, alt: fallbackAlt }
    if (!value.src) return null
    return { src: value.src, srcSet: value.srcSet, alt: value.alt || fallbackAlt }
}

// Stable pseudo-random number in [-1, 1] for each card (same on server and client)
function seeded(i: number, salt: number) {
    const v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453
    return (v - Math.floor(v)) * 2 - 1
}

/**
 * Stack Spread Gallery
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 600
 * @framerDisableUnlink
 */
export default function StackSpreadGallery(props: Props) {
    const {
        images,
        canvasState = "spread",
        cardWidth = 220,
        aspect = 1.3,
        radius = 18,
        spacing = 115,
        tilt = -45,
        skew = -8,
        perspective = 0,
        curve = 0,
        frontSide = "right",
        trigger: rawTrigger = "auto",
        autoplay = false,
        clickToFront = true,
        focusScale = 1.2,
        focusDuration = 0.45,
        stackPeek = 10,
        pileSpeed = 0.14,
        enterScale = 0,
        enterDuration = 0.45,
        pileRotation = 3,
        stackOffset = 4,
        pileHold = 0.35,
        spreadDuration = 0.9,
        bounce = 0.2,
        stagger = 0.03,
        holdDuration = 2.5,
        stackHold = 0.6,
        hoverLift = 16,
        hoverScale = 1.03,
        hoverDuration = 0.4,
        autoFit = true,
        fitPadding = 24,
        shadow = true,
        shadowColor = "rgba(0,0,0,0.18)",
        shadowBlur = 30,
        borderWidth = 0,
        borderColor = "rgba(255,255,255,0.6)",
        style,
    } = props

    // Older instances may still hold "loop" / "inView": treat them as Auto
    const trigger = rawTrigger === "hover" || rawTrigger === "click" || rawTrigger === "static" ? rawTrigger : "auto"

    // Canvas, thumbnails and other static renders get a still, non-animated view
    const isStaticRenderer = useIsStaticRenderer()
    const isCanvas = isStaticRenderer
    const reduceMotion = useReducedMotion()
    const rootRef = useRef<HTMLDivElement>(null)
    // inView starts the intro once; onScreen tracks visibility so autoplay pauses off-screen
    const inView = useInView(rootRef, { once: true, amount: 0.3 })
    const onScreen = useInView(rootRef, { amount: 0 })
    const onScreenRef = useRef(false)
    const resumeRef = useRef<(() => void)[]>([])
    useEffect(() => {
        onScreenRef.current = onScreen
        if (onScreen) {
            const queued = resumeRef.current
            resumeRef.current = []
            queued.forEach((fn) => fn())
        }
    }, [onScreen])
    // Card showing a keyboard focus ring (-1 = none)
    const [focusRing, setFocusRing] = useState(-1)

    let list = (images || []).map(toImage).filter(Boolean) as { src: string; srcSet?: string; alt: string }[]
    if (list.length === 0) {
        list = DEFAULT_IMAGES.map((src, i) => ({ src, srcSet: undefined, alt: "Gallery image " + (i + 1) }))
    }
    const n = list.length

    const staticMode = isCanvas || trigger === "static" || !!reduceMotion
    const staticPhase: Phase = isCanvas ? (canvasState === "stack" ? "pile" : "spread") : "spread"

    const [phase, setPhase] = useState<Phase>(staticMode ? staticPhase : "pile")
    const [shown, setShown] = useState(staticMode ? n : 0)
    const [open, setOpen] = useState(false)
    const [hovered, setHovered] = useState(-1)
    const [introDone, setIntroDone] = useState(false)
    const [focusIndex, setFocusIndex] = useState(n - 1)
    // Once someone clicks a card, autoplay stops so it does not fight the visitor
    const [userTook, setUserTook] = useState(false)
    const [box, setBox] = useState({ w: 1200, h: 600 })

    // Measure the container so the gallery scales down on small screens
    useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver((entries) => {
            const r = entries[0].contentRect
            if (r.width > 0 && r.height > 0) {
                setBox((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }))
            }
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    // Canvas / static: just show the chosen state
    useEffect(() => {
        if (staticMode) {
            setPhase(staticPhase)
            setShown(n)
        }
    }, [staticMode, staticPhase, n])

    // Main animation timeline
    useEffect(() => {
        if (staticMode || !inView || userTook) return
        let cancelled = false
        const timers: number[] = []
        // Timers hold while the gallery is off-screen, so autoplay pauses and resumes in view
        const wait = (s: number) =>
            new Promise<void>((resolve) => {
                timers.push(
                    window.setTimeout(() => {
                        if (cancelled) return
                        if (onScreenRef.current) resolve()
                        else resumeRef.current.push(resolve)
                    }, Math.max(0, s) * 1000)
                )
            })

        // Cards pop in one by one, each growing on top of the pile
        const build = async () => {
            setPhase("pile")
            setShown(0)
            await wait(0.05)
            for (let k = 1; k <= n; k++) {
                if (cancelled) return
                setShown(k)
                await wait(pileSpeed)
            }
            if (cancelled) return
            await wait(Math.max(0, enterDuration - pileSpeed) + pileHold)
        }

        const run = async () => {
            if (trigger === "auto") {
                while (!cancelled) {
                    await build()
                    if (cancelled) return
                    setPhase("spread")
                    if (!autoplay) return
                    await wait(spreadDuration + stagger * n + holdDuration)
                    if (cancelled) return
                    // Go back to the start: fold into the pile, then shrink away and rebuild
                    setPhase("pile")
                    await wait(spreadDuration * 0.7 + stackHold)
                    if (cancelled) return
                    setShown(0)
                    await wait(0.45)
                }
            } else {
                await build()
                if (cancelled) return
                setIntroDone(true)
            }
        }
        run()
        return () => {
            cancelled = true
            timers.forEach((t) => window.clearTimeout(t))
            resumeRef.current = []
        }
    }, [staticMode, inView, userTook, trigger, autoplay, pileSpeed, enterDuration, pileHold, spreadDuration, stagger, holdDuration, stackHold, n])

    // Hover trigger drives the spread after the intro
    useEffect(() => {
        if (staticMode) return
        if (trigger === "hover" && introDone) {
            setPhase(open ? "spread" : "pile")
        }
    }, [open, introDone, trigger, staticMode])

    // Fit-to-container scale
    const cardHeight = cardWidth * aspect
    const rad = Math.PI / 180
    const projW = cardWidth * Math.abs(Math.cos(tilt * rad))
    const contentW = Math.max((n - 1) * spacing + projW, cardWidth + stackOffset * 2) + stackOffset * 2
    const contentH = Math.max(
        cardHeight + projW * Math.abs(Math.tan(skew * rad)) + Math.abs(curve) + hoverLift,
        cardHeight * 1.1,
        clickToFront ? cardHeight * focusScale + stackPeek * Math.min(3, n - 1) : 0
    )
    const fit = autoFit
        ? Math.min(1, Math.max(0.05, (box.w - fitPadding * 2) / contentW), Math.max(0.05, (box.h - fitPadding * 2) / contentH))
        : 1

    const center = (n - 1) / 2
    const springT = { type: "spring" as const, duration: spreadDuration, bounce }

    const handlers = trigger === "hover" ? { onMouseEnter: () => setOpen(true), onMouseLeave: () => setOpen(false) } : {}

    // Clicking: pile (click trigger) opens the spread, a spread card jumps to the front, the front card spreads again
    const onCardClick = (i: number) => {
        if (isCanvas) return
        if (phase === "pile") {
            if (trigger === "click" && introDone) setPhase("spread")
            return
        }
        if (!clickToFront) return
        setUserTook(true)
        setHovered(-1)
        if (phase === "spread") {
            setShown(n)
            setFocusIndex(i)
            setPhase("focus")
        } else if (phase === "focus") {
            setPhase("spread")
        }
    }
    const clickable = !isCanvas && (clickToFront || trigger === "click")

    // Clickable cards are real buttons: focusable, Enter/Space work, screen readers hear the image name
    const Card: any = clickable ? motion.button : motion.div
    const buttonProps = (i: number, isVisible: boolean, alt: string) =>
        clickable
            ? {
                  type: "button",
                  "aria-label": alt,
                  tabIndex: isVisible ? 0 : -1,
                  onFocus: (e: React.FocusEvent<HTMLElement>) => {
                      // Show the ring only for keyboard focus. Browsers without :focus-visible
                      // support fall back to always showing it, so keyboard users never lose it.
                      const canCheck =
                          typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("selector(:focus-visible)")
                      const keyboard = canCheck ? e.currentTarget.matches(":focus-visible") : true
                      if (keyboard) setFocusRing(i)
                  },
                  // Hover lift only on cards that can actually be clicked
                  onHoverStart: () => setHovered(i),
                  onHoverEnd: () => setHovered((h) => (h === i ? -1 : h)),
                  onBlur: () => setFocusRing((f) => (f === i ? -1 : f)),
              }
            : {}

    return (
        <div
            ref={rootRef}
            {...handlers}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                minHeight: 200,
                overflow: "visible",
                cursor: "default",
                ...style,
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    transform: "scale(" + fit + ")",
                    transformOrigin: "50% 50%",
                    pointerEvents: "none",
                }}
            >
                {list.map((img, i) => {
                    const rel = i - center
                    const norm = center === 0 ? 0 : rel / center
                    const isHover = clickable && hovered === i && phase === "spread"
                    const isVisible = i < shown
                    const isTopOfPile = i === n - 1

                    // Messy pile: small random tilt and nudge, top card sits straight
                    const pileRot = isTopOfPile ? 0 : seeded(i, 1) * pileRotation
                    const pileX = isTopOfPile ? 0 : seeded(i, 2) * stackOffset
                    const pileY = isTopOfPile ? 0 : seeded(i, 3) * stackOffset

                    let target: Record<string, number>
                    let transition: any
                    let z = i + 1

                    if (!isVisible) {
                        target = { x: pileX, y: pileY, rotate: pileRot, scale: enterScale, rotateY: 0, skewY: 0, opacity: 0 }
                        transition = { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
                    } else if (phase === "pile") {
                        target = { x: pileX, y: pileY, rotate: pileRot, scale: 1, rotateY: 0, skewY: 0, opacity: 1 }
                        transition = {
                            default: { type: "spring", duration: enterDuration, bounce: 0.15 },
                            opacity: { duration: Math.min(0.15, enterDuration) },
                        }
                    } else if (phase === "focus") {
                        // Flat deck: clicked card in front and larger, the rest peek out above it
                        const d = (i - focusIndex + n) % n
                        const s = Math.max(0.5, 1 - d * 0.05)
                        target = {
                            x: 0,
                            // lift each card enough that its top edge shows stackPeek px above the one in front
                            y: -d * stackPeek - (cardHeight * focusScale * (1 - s)) / 2,
                            rotate: 0,
                            scale: focusScale * s,
                            rotateY: 0,
                            skewY: 0,
                            opacity: d > 3 ? 0 : 1,
                        }
                        z = n + 10 - d
                        transition = { type: "spring", duration: focusDuration, bounce: 0.12 }
                    } else {
                        target = {
                            x: rel * spacing,
                            y: curve * norm * norm,
                            rotate: 0,
                            scale: 1,
                            rotateY: tilt,
                            skewY: skew,
                            opacity: 1,
                        }
                        z = frontSide === "right" ? i + 1 : n - i
                        transition = { ...springT, delay: Math.abs(rel) * stagger }
                    }

                    // Static renders: no motion at all
                    if (staticMode) transition = { duration: 0 }

                    return (
                        <Card
                            key={i}
                            {...buttonProps(i, isVisible, img.alt)}
                            aria-hidden={isVisible ? undefined : true}
                            initial={staticMode ? false : { x: pileX, y: pileY, rotate: pileRot, scale: enterScale, opacity: 0 }}
                            animate={target}
                            transition={transition}
                            onClick={() => onCardClick(i)}
                            style={{
                                position: "absolute",
                                left: "50%",
                                top: "50%",
                                width: cardWidth,
                                height: cardHeight,
                                marginLeft: -cardWidth / 2,
                                marginTop: -cardHeight / 2,
                                zIndex: z,
                                pointerEvents: isVisible ? "auto" : "none",
                                cursor: clickable ? "pointer" : "default",
                                transformPerspective: perspective > 0 ? perspective : undefined,
                                willChange: "transform",
                                // reset default button look
                                padding: 0,
                                border: "none",
                                background: "transparent",
                                font: "inherit",
                                color: "inherit",
                                display: "block",
                                outline: "none",
                                appearance: "none",
                                WebkitTapHighlightColor: "transparent",
                            }}
                        >
                            {/* The outer layer never lifts, so the hover area stays put and the lift cannot flicker */}
                            <motion.div
                                initial={false}
                                animate={{ y: isHover ? -hoverLift : 0, scale: isHover ? hoverScale : 1 }}
                                transition={staticMode ? { duration: 0 } : { type: "spring", duration: hoverDuration, bounce: 0.1 }}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    borderRadius: radius,
                                    overflow: "hidden",
                                    boxShadow: shadow ? "0 " + Math.round(shadowBlur / 3) + "px " + shadowBlur + "px " + shadowColor : "none",
                                    border: borderWidth > 0 ? borderWidth + "px solid " + borderColor : "none",
                                    boxSizing: "border-box",
                                    background: "#ddd",
                                    // visible keyboard focus ring
                                    outline: focusRing === i ? "3px solid #3b82f6" : "none",
                                    outlineOffset: 3,
                                    willChange: "transform",
                                }}
                            >
                            <img
                                src={img.src}
                                srcSet={img.srcSet}
                                alt={img.alt}
                                draggable={false}
                                loading="eager"
                                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", userSelect: "none" }}
                            />
                            </motion.div>
                        </Card>
                    )
                })}
            </div>
        </div>
    )
}

StackSpreadGallery.displayName = "Stack Spread Gallery"

const isStatic = (p: Props) => p.trigger === "static"

addPropertyControls(StackSpreadGallery, {
    images: {
        type: ControlType.Array,
        title: "Images",
        control: { type: ControlType.ResponsiveImage },
        maxCount: 16,
    },
    canvasState: {
        type: ControlType.Enum,
        title: "Canvas View",
        options: ["spread", "stack"],
        optionTitles: ["Spread", "Stack"],
        displaySegmentedControl: true,
        description: "What you see while editing.",
    },
    trigger: {
        type: ControlType.Enum,
        title: "Trigger",
        options: ["auto", "hover", "click", "static"],
        optionTitles: ["Auto (in view)", "On Hover", "On Click", "Always Spread"],
        defaultValue: "auto",
    },
    autoplay: {
        type: ControlType.Boolean,
        title: "Autoplay",
        defaultValue: false,
        description: "On: keeps replaying. Off: plays once and stays spread.",
        hidden: (p: Props) => p.trigger === "hover" || p.trigger === "click" || p.trigger === "static",
    },
    clickToFront: { type: ControlType.Boolean, title: "Click to Front", defaultValue: true, description: "Click a card to bring it to the top. Click again to spread." },
    focusScale: { type: ControlType.Number, title: "Front Size", min: 0.5, max: 2.5, step: 0.05, defaultValue: 1.2, hidden: (p: Props) => p.clickToFront === false },
    focusDuration: { type: ControlType.Number, title: "Front Speed", min: 0.15, max: 1.5, step: 0.05, unit: "s", defaultValue: 0.45, hidden: (p: Props) => p.clickToFront === false },
    stackPeek: { type: ControlType.Number, title: "Stack Peek", min: 0, max: 40, step: 1, unit: "px", defaultValue: 10, hidden: (p: Props) => p.clickToFront === false },
    holdDuration: {
        type: ControlType.Number,
        title: "Hold Spread",
        min: 0.2,
        max: 10,
        step: 0.1,
        unit: "s",
        defaultValue: 2.5,
        hidden: (p: Props) => !p.autoplay || isStatic(p) || p.trigger === "hover" || p.trigger === "click",
    },
    stackHold: {
        type: ControlType.Number,
        title: "Hold Stack",
        min: 0,
        max: 5,
        step: 0.1,
        unit: "s",
        defaultValue: 0.6,
        hidden: (p: Props) => !p.autoplay || isStatic(p) || p.trigger === "hover" || p.trigger === "click",
    },
    cardWidth: { type: ControlType.Number, title: "Card Width", min: 60, max: 600, step: 1, unit: "px", defaultValue: 220 },
    aspect: { type: ControlType.Number, title: "Height Ratio", min: 0.5, max: 2.5, step: 0.05, defaultValue: 1.3, description: "Card height = width x ratio" },
    radius: { type: ControlType.Number, title: "Radius", min: 0, max: 80, step: 1, unit: "px", defaultValue: 18 },
    spacing: { type: ControlType.Number, title: "Spread", min: 0, max: 500, step: 1, unit: "px", defaultValue: 115, description: "Distance between cards when spread." },
    tilt: { type: ControlType.Number, title: "Tilt", min: -80, max: 80, step: 1, unit: "deg", defaultValue: -45 },
    skew: { type: ControlType.Number, title: "Skew", min: -30, max: 30, step: 1, unit: "deg", defaultValue: -8 },
    perspective: { type: ControlType.Number, title: "Perspective", min: 0, max: 4000, step: 50, defaultValue: 0, description: "0 = flat (like the reference)." },
    curve: { type: ControlType.Number, title: "Arc", min: -200, max: 200, step: 1, unit: "px", defaultValue: 0 },
    frontSide: {
        type: ControlType.Enum,
        title: "On Top",
        options: ["right", "left"],
        optionTitles: ["Right", "Left"],
        displaySegmentedControl: true,
    },
    pileSpeed: {
        type: ControlType.Number,
        title: "Card Interval",
        min: 0.03,
        max: 1,
        step: 0.01,
        unit: "s",
        defaultValue: 0.14,
        description: "Time between each card popping in.",
        hidden: isStatic,
    },
    enterScale: { type: ControlType.Number, title: "Grow From", min: 0, max: 1, step: 0.05, defaultValue: 0, description: "Starting scale of each card (0 = dot).", hidden: isStatic },
    enterDuration: { type: ControlType.Number, title: "Grow Time", min: 0.1, max: 2, step: 0.05, unit: "s", defaultValue: 0.45, hidden: isStatic },
    pileRotation: { type: ControlType.Number, title: "Pile Messiness", min: 0, max: 15, step: 0.5, unit: "deg", defaultValue: 3 },
    stackOffset: { type: ControlType.Number, title: "Pile Offset", min: 0, max: 30, step: 1, unit: "px", defaultValue: 4 },
    pileHold: { type: ControlType.Number, title: "Pause Before Spread", min: 0, max: 5, step: 0.05, unit: "s", defaultValue: 0.35, hidden: isStatic },
    spreadDuration: { type: ControlType.Number, title: "Spread Time", min: 0.2, max: 3, step: 0.05, unit: "s", defaultValue: 0.9, hidden: isStatic },
    bounce: { type: ControlType.Number, title: "Bounce", min: 0, max: 0.8, step: 0.05, defaultValue: 0.2, hidden: isStatic },
    stagger: { type: ControlType.Number, title: "Stagger", min: 0, max: 0.3, step: 0.01, unit: "s", defaultValue: 0.03, hidden: isStatic },
    autoFit: { type: ControlType.Boolean, title: "Auto Fit", defaultValue: true, description: "Scales down to fit smaller screens." },
    fitPadding: { type: ControlType.Number, title: "Fit Padding", min: 0, max: 200, step: 1, unit: "px", defaultValue: 24, hidden: (p: Props) => !p.autoFit },
    shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: true },
    shadowColor: { type: ControlType.Color, title: "Shadow Color", defaultValue: "rgba(0,0,0,0.18)", hidden: (p: Props) => !p.shadow },
    shadowBlur: { type: ControlType.Number, title: "Shadow Blur", min: 0, max: 100, step: 1, unit: "px", defaultValue: 30, hidden: (p: Props) => !p.shadow },
    borderWidth: { type: ControlType.Number, title: "Border", min: 0, max: 12, step: 1, unit: "px", defaultValue: 0 },
    borderColor: { type: ControlType.Color, title: "Border Color", defaultValue: "rgba(255,255,255,0.6)", hidden: (p: Props) => !p.borderWidth },
    hoverLift: { type: ControlType.Number, title: "Hover Lift", min: 0, max: 80, step: 1, unit: "px", defaultValue: 16 },
    hoverScale: { type: ControlType.Number, title: "Hover Scale", min: 1, max: 1.3, step: 0.01, defaultValue: 1.03 },
    hoverDuration: { type: ControlType.Number, title: "Hover Speed", min: 0.1, max: 1.5, step: 0.05, unit: "s", defaultValue: 0.4, description: "Created by [Cycloto](https://cycloto.com)" },
})
