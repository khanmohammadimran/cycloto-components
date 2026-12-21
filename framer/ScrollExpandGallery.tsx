import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
    motion,
    animate,
    useMotionValue,
    useScroll,
    useSpring,
    useTransform,
    useMotionValueEvent,
    useReducedMotion,
    useInView,
    type MotionValue,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Scroll Expand Gallery by Cycloto (https://cycloto.com)
// Scroll mode: the section pins to the screen while you scroll. Each next
// slide (photo or video) appears as a small card in the middle and grows
// until it fills the frame, covering the current one. The big title belongs
// to its slide, so the growing card shows the new title inside it while the
// old one stays around it.
// Auto Play mode: the slides grow in on a timer and loop, no scrolling.

interface Slide {
    title?: string
    titleColor?: string
    image?: { src?: string; srcSet?: string; alt?: string }
    video?: string
}

interface Props {
    slides: Slide[]
    mode: "scroll" | "auto"
    interval: number
    wipeDuration: number
    autoHeight: number
    startSize: number
    cardRadius: number
    scrollPerSlide: number
    hold: number
    smoothing: number
    zoom: number
    overlay: number
    background: string
    padding: number
    radius: number
    titleColor: string
    titleFont: any
    mobileScale: number
    style?: React.CSSProperties
}

const IMG = "https://framerusercontent.com/images/"

// Demo slides, used only when the Slides list is empty.
const DEFAULT_SLIDES: Slide[] = [
    { title: "In Motion", image: { src: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background" } },
    { title: "Color Waves", video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", image: { alt: "Slowly moving waves of orange, pink and teal" } },
    { title: "City Rush", image: { src: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur" } },
    { title: "Still Water", titleColor: "#FFFFFF", image: { src: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake" } },
]

function clamp01(v: number) {
    return v < 0 ? 0 : v > 1 ? 1 : v
}

// How far slide `index` has grown in (0 = hidden, 1 = fully shown).
// `hold` is the share of each scroll step where nothing moves, so every
// slide rests on screen for a moment before the next one comes in.
function reveal(pos: number, index: number, hold: number) {
    if (index === 0) return 1
    const local = pos - (index - 1)
    const h = Math.min(Math.max(hold, 0), 0.9)
    return clamp01((local - h / 2) / (1 - h))
}

interface LayerProps {
    index: number
    slide: Slide
    pos: MotionValue<number>
    count: number
    hold: number
    startSize: number
    cardRadius: number
    zoom: number
    overlay: number
    titleColor: string
    titleStyle: React.CSSProperties
    playing: boolean
    isStatic: boolean
}

function Layer(p: LayerProps) {
    const { index, slide, pos, count, hold, startSize, cardRadius, zoom, overlay, titleColor, titleStyle, playing, isStatic } = p

    // How far this slide has grown in (0 = hidden, 1 = fills the frame).
    const shown = useTransform(pos, (v: number) => reveal(v, index, hold))

    // A centred card that grows from Start Size to the full frame. The photo
    // keeps its full-frame size, so the card works like a window opening up.
    const clipPath = useTransform(shown, (t: number) => {
        if (t <= 0) return "inset(50% 50% 50% 50%)"
        if (t >= 1) return "inset(0% 0% 0% 0%)"
        const s0 = Math.min(Math.max(startSize, 0), 95) / 100
        const size = s0 + (1 - s0) * t
        const edge = ((1 - size) * 50).toFixed(3) + "%"
        const r = (cardRadius * (1 - t)).toFixed(2) + "px"
        return "inset(" + edge + " " + edge + " " + edge + " " + edge + " round " + r + ")"
    })
    // Optional: the photo inside starts a little zoomed in and settles.
    const scale = useTransform(shown, (t: number) => 1 + (1 - t) * (zoom / 100))

    const videoRef = useRef<HTMLVideoElement>(null)
    useEffect(() => {
        const el = videoRef.current
        if (!el || isStatic) return
        if (playing) {
            const pr = el.play()
            // play() can be refused (e.g. power saving); the poster then stays.
            if (pr && typeof pr.catch === "function") pr.catch(() => undefined)
        } else {
            el.pause()
        }
    }, [playing, isStatic, slide.video])

    const img = slide.image || {}
    const mediaStyle: React.CSSProperties = {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
        userSelect: "none",
        pointerEvents: "none",
    }

    return (
        <motion.div
            style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                zIndex: index + 1,
                clipPath: index === 0 || isStatic ? undefined : clipPath,
                visibility: isStatic && index > 0 ? "hidden" : "visible",
            }}
        >
            <motion.div style={{ position: "absolute", inset: 0, scale: isStatic ? 1 : scale }}>
                {slide.video ? (
                    <video
                        ref={videoRef}
                        src={slide.video}
                        poster={img.src}
                        muted
                        loop
                        playsInline
                        preload={index < 2 ? "auto" : "metadata"}
                        aria-label={img.alt || slide.title || "Slide video " + (index + 1)}
                        style={mediaStyle}
                    />
                ) : img.src ? (
                    <img
                        src={img.src}
                        srcSet={img.srcSet}
                        alt={img.alt || slide.title || "Slide " + (index + 1)}
                        draggable={false}
                        loading={index < 3 ? "eager" : "lazy"}
                        style={mediaStyle}
                    />
                ) : null}
            </motion.div>
            {overlay > 0 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(0, 0, 0, " + overlay / 100 + ")",
                        pointerEvents: "none",
                    }}
                />
            )}
            {slide.title ? (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "0 6%",
                        pointerEvents: "none",
                    }}
                >
                    <motion.h2
                        style={{
                            margin: 0,
                            textAlign: "center",
                            color: slide.titleColor || titleColor,
                            whiteSpace: "pre-line",
                            ...titleStyle,
                        }}
                    >
                        {slide.title}
                    </motion.h2>
                </div>
            ) : null}
        </motion.div>
    )
}

// useLayoutEffect warns during server rendering; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

function parsePx(v: any, fallback: number) {
    if (typeof v === "number") return v
    const n = parseFloat(v)
    return isNaN(n) ? fallback : n
}

/**
 * Scroll Expand Gallery
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function ScrollExpandGallery(props: Props) {
    const {
        slides = [],
        mode = "scroll",
        interval = 3,
        wipeDuration = 1.2,
        autoHeight = 100,
        startSize = 0,
        cardRadius = 12,
        scrollPerSlide = 90,
        hold = 15,
        smoothing = 50,
        zoom = 0,
        overlay = 22,
        background = "#0B0B0C",
        padding = 12,
        radius = 14,
        titleColor = "#F4F2EE",
        titleFont = { fontSize: 112, lineHeight: "1em", letterSpacing: "-0.045em", fontWeight: 500 },
        mobileScale = 45,
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()

    const picked = (slides || []).filter((s) => s && ((s.image && s.image.src) || s.video))
    const list = picked.length ? picked : DEFAULT_SLIDES
    const count = list.length

    const rootRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const inView = useInView(rootRef)

    // Shrink the title on small screens.
    const [stageWidth, setStageWidth] = useState(1200)
    useEffect(() => {
        const el = stageRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver((entries) => {
            const w = entries[0] ? entries[0].contentRect.width : 0
            if (w) setStageWidth(w)
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] })
    const stiffness = 400 - Math.min(Math.max(smoothing, 0), 100) * 3.4
    const smooth = useSpring(scrollYProgress, { stiffness, damping: 40, mass: 0.6, restDelta: 0.0001 })
    const source = smoothing > 0 && !reduceMotion ? smooth : scrollYProgress
    // Position in slides: 0 = first slide, count - 1 = last slide.
    const pos = useTransform(source, (v: number) => v * (count - 1))

    // Which slide is (mostly) on screen; only nearby videos play.
    const [current, setCurrent] = useState(0)
    useMotionValueEvent(pos, "change", (v: number) => {
        const c = Math.round(v)
        if (c !== current) setCurrent(c)
    })

    // ---- Auto Play: grow the next slide in on a timer, then loop. ----
    const isAuto = mode === "auto"
    const autoT = useMotionValue(0)
    const [autoIndex, setAutoIndex] = useState(0)
    const cur = count ? autoIndex % count : 0
    const nxt = (cur + 1) % Math.max(count, 1)
    // Once a slide has grown in, it becomes the base layer; reset the
    // animation before paint so nothing flickers.
    useIsoLayoutEffect(() => {
        autoT.set(0)
    }, [autoIndex])
    useEffect(() => {
        // Pause while off-screen (and on the Framer canvas).
        if (!isAuto || isStatic || !inView || count < 2) return
        let anim: { stop: () => void } | null = null
        const timer = setTimeout(() => {
            anim = animate(autoT, 1, {
                duration: reduceMotion ? 0 : Math.max(wipeDuration, 0.1),
                ease: [0.65, 0, 0.35, 1],
                onComplete: () => setAutoIndex((i) => (i + 1) % count),
            })
        }, Math.max(interval, 0.5) * 1000)
        return () => {
            clearTimeout(timer)
            if (anim) anim.stop()
        }
    }, [isAuto, isStatic, inView, count, autoIndex, interval, wipeDuration, reduceMotion])

    const baseSize = parsePx(titleFont && titleFont.fontSize, 112)
    // Title size scales with the screen: Phone Title % at 390px wide,
    // growing to full size at 1200px and above.
    const fit = Math.min(Math.max((stageWidth - 390) / 810, 0), 1)
    const m = mobileScale / 100
    const size = Math.max(24, baseSize * (m + (1 - m) * fit))
    const titleStyle: React.CSSProperties = { ...(titleFont || {}), fontSize: size }

    const sectionHeight = isStatic
        ? 800
        : isAuto
        ? Math.max(autoHeight, 20) + "vh"
        : "calc(100vh + " + Math.max(count - 1, 0) * Math.max(scrollPerSlide, 10) + "vh)"

    return (
        <div
            ref={rootRef}
            style={{ ...style, position: "relative", width: "100%", height: sectionHeight, background }}
        >
            <div
                style={{
                    position: isStatic || isAuto ? "absolute" : "sticky",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: isStatic || isAuto ? "100%" : "100vh",
                    padding: padding,
                    boxSizing: "border-box",
                }}
            >
                <div
                    ref={stageRef}
                    style={{
                        position: "relative",
                        width: "100%",
                        height: "100%",
                        overflow: "hidden",
                        borderRadius: radius,
                        background: "#000",
                        isolation: "isolate",
                    }}
                >
                    {isAuto && !isStatic
                        ? (count > 1 ? [cur, nxt] : [cur]).map((real, i) => (
                              <Layer
                                  key={real}
                                  index={i}
                                  slide={list[real]}
                                  pos={autoT}
                                  count={2}
                                  hold={0}
                                  startSize={startSize}
                                  cardRadius={cardRadius}
                                  zoom={reduceMotion ? 0 : zoom}
                                  overlay={overlay}
                                  titleColor={titleColor}
                                  titleStyle={titleStyle}
                                  playing={inView}
                                  isStatic={isStatic}
                              />
                          ))
                        : list.map((slide, i) => (
                        <Layer
                            key={i}
                            index={i}
                            slide={slide}
                            pos={pos}
                            count={count}
                            hold={hold / 100}
                            startSize={startSize}
                            cardRadius={cardRadius}
                            zoom={reduceMotion ? 0 : zoom}
                            overlay={overlay}
                            titleColor={titleColor}
                            titleStyle={titleStyle}
                            playing={inView && Math.abs(i - current) <= 1}
                            isStatic={isStatic}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}

addPropertyControls(ScrollExpandGallery, {
    slides: {
        type: ControlType.Array,
        title: "Slides",
        maxCount: 12,
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "Title", defaultValue: "New Slide", displayTextArea: true },
                titleColor: {
                    type: ControlType.Color,
                    title: "Title Color",
                    optional: true,
                    description: "Optional. Leave empty to use the main Title Color.",
                },
                image: { type: ControlType.ResponsiveImage, title: "Image" },
                video: {
                    type: ControlType.File,
                    title: "Video",
                    allowedFileTypes: ["mp4", "webm", "mov"],
                    description: "Optional. Plays muted on loop; the image is its poster.",
                },
            },
        },
    },
    mode: {
        type: ControlType.Enum,
        title: "Mode",
        options: ["scroll", "auto"],
        optionTitles: ["Scroll", "Auto Play"],
        displaySegmentedControl: true,
        defaultValue: "scroll",
    },
    interval: {
        type: ControlType.Number,
        title: "Interval",
        min: 0.5,
        max: 15,
        step: 0.5,
        unit: "s",
        defaultValue: 3,
        description: "Time each slide stays before the next one grows in.",
        hidden: (p: any) => p.mode !== "auto",
    },
    wipeDuration: {
        type: ControlType.Number,
        title: "Grow Time",
        min: 0.2,
        max: 4,
        step: 0.1,
        unit: "s",
        defaultValue: 1.2,
        hidden: (p: any) => p.mode !== "auto",
    },
    autoHeight: {
        type: ControlType.Number,
        title: "Height",
        min: 20,
        max: 100,
        step: 5,
        unit: "vh",
        defaultValue: 100,
        hidden: (p: any) => p.mode !== "auto",
    },
    startSize: {
        type: ControlType.Number,
        title: "Start Size",
        min: 0,
        max: 80,
        step: 1,
        unit: "%",
        defaultValue: 0,
        description: "How big the card is when it first appears. 0 = grows from a single point.",
    },
    cardRadius: { type: ControlType.Number, title: "Card Radius", min: 0, max: 60, step: 1, defaultValue: 12 },
    scrollPerSlide: { type: ControlType.Number, title: "Scroll / Slide", min: 30, max: 200, step: 5, unit: "vh", defaultValue: 90, hidden: (p: any) => p.mode === "auto" },
    hold: { type: ControlType.Number, title: "Hold", min: 0, max: 60, step: 5, unit: "%", defaultValue: 15, hidden: (p: any) => p.mode === "auto" },
    smoothing: { type: ControlType.Number, title: "Smoothing", min: 0, max: 100, step: 5, defaultValue: 50, hidden: (p: any) => p.mode === "auto" },
    zoom: { type: ControlType.Number, title: "Image Zoom", min: 0, max: 40, step: 1, unit: "%", defaultValue: 0 },
    overlay: { type: ControlType.Number, title: "Darken", min: 0, max: 80, step: 1, unit: "%", defaultValue: 22 },
    background: { type: ControlType.Color, title: "Background", defaultValue: "#0B0B0C" },
    padding: { type: ControlType.Number, title: "Padding", min: 0, max: 80, step: 1, defaultValue: 12 },
    radius: { type: ControlType.Number, title: "Radius", min: 0, max: 60, step: 1, defaultValue: 14 },
    titleColor: { type: ControlType.Color, title: "Title Color", defaultValue: "#F4F2EE" },
    titleFont: {
        type: ControlType.Font,
        title: "Title Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 112, lineHeight: "1em", letterSpacing: "-0.045em" },
    },
    mobileScale: {
        type: ControlType.Number,
        title: "Phone Title",
        min: 20,
        max: 100,
        step: 5,
        unit: "%",
        defaultValue: 45,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
