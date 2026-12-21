"use client"

import * as React from "react"
import { useEffect, useRef } from "react"

// Scroll Expand Gallery by Cycloto · https://cycloto.com
// Full-screen photos and videos where each next slide appears as a small card in the
// middle and grows until it fills the frame, covering the one before it. The big title
// belongs to its slide, so the growing card shows the new title inside it while the old
// one stays around it. Two modes: "scroll" (the section pins while you scroll) or "auto"
// (the slides grow in on a timer and loop). Videos only play near the screen, it pauses
// off screen and respects reduced motion. No dependencies.
// License: MIT · https://github.com/khanmohammadimran/cycloto-components

export interface ScrollExpandSlide {
    /** The big text in the middle of the slide. */
    title?: string
    /** Its own title colour (optional). */
    titleColor?: string
    /** Image link. With a video, it is the video's cover while it loads. */
    image?: string
    /** Video link (mp4 or webm). Plays muted on a loop. */
    video?: string
    /** Describes the image or video for screen readers. */
    alt?: string
}

export interface ScrollExpandGalleryProps {
    /** The slides, in order. Leave empty to show the demo slides. */
    slides?: ScrollExpandSlide[]
    /** "scroll": the section pins while you scroll. "auto": slides grow in on a timer and loop. */
    mode?: "scroll" | "auto"
    /** How big the card is when it first appears, in % (0 = grows from a point). */
    startSize?: number
    /** Rounded corners of the growing card, in px. They flatten as it fills the frame. */
    cardRadius?: number
    /** The photo starts this much zoomed in (%) and settles as the card grows. */
    zoom?: number
    /** Scrolling for each slide, in vh (scroll mode). */
    scrollPerSlide?: number
    /** Share of each scroll step where the slide rests, in % (scroll mode). */
    hold?: number
    /** How softly the cards follow the scroll, 0–95 (scroll mode). */
    smoothing?: number
    /** Seconds each slide stays before the next grows in (auto mode). */
    interval?: number
    /** Seconds one card takes to grow (auto mode). */
    growTime?: number
    /** Height of the section in vh (auto mode). */
    height?: number
    /** Dark layer over the media so the title reads well, in %. */
    darken?: number
    /** Space around the media frame, in px. */
    padding?: number
    /** Rounded corners of the media frame, in px. */
    radius?: number
    /** Title size on wide screens, in px. */
    titleSize?: number
    /** Title size on a 390px phone, in % of titleSize (it grows to full size at 1200px). */
    phoneTitle?: number
    /** Default title colour. */
    titleColor?: string
    /** Font family of the titles. */
    titleFont?: string
    /** Font weight of the titles. */
    titleWeight?: number
    /** Letter spacing of the titles. */
    letterSpacing?: string
    /** Page colour around the frame. */
    background?: string
    className?: string
}

const IMG = "https://framerusercontent.com/images/"

export const DEMO_SLIDES: ScrollExpandSlide[] = [
    { title: "In Motion", image: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background" },
    { title: "Color Waves", video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", alt: "Slowly moving waves of orange, pink and teal" },
    { title: "City Rush", image: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur" },
    { title: "Still Water", titleColor: "#FFFFFF", image: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake" },
]

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
// Ease in-out for the auto-play growth
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const fill: React.CSSProperties = { position: "absolute", inset: 0 }
const mediaStyle: React.CSSProperties = {
    ...fill,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    maxWidth: "none",
    userSelect: "none",
    pointerEvents: "none",
}

export default function ScrollExpandGallery({
    slides,
    mode = "scroll",
    startSize = 0,
    cardRadius = 12,
    zoom = 0,
    scrollPerSlide = 90,
    hold = 15,
    smoothing = 50,
    interval = 3,
    growTime = 1.2,
    height = 100,
    darken = 22,
    padding = 12,
    radius = 14,
    titleSize = 112,
    phoneTitle = 45,
    titleColor = "#F4F2EE",
    titleFont = "inherit",
    titleWeight = 500,
    letterSpacing = "-0.045em",
    background = "#0B0B0C",
    className,
}: ScrollExpandGalleryProps) {
    const list = (slides || []).filter((s) => s && (s.image || s.video))
    const items = list.length ? list : DEMO_SLIDES
    const n = items.length
    const auto = mode === "auto"
    // Restart the animation only when the media really changes, not on every new array
    const mediaKey = items.map((s) => (s.image || "") + "|" + (s.video || "")).join(",")

    const rootRef = useRef<HTMLDivElement>(null)
    const boxRef = useRef<HTMLDivElement>(null)
    const layerRefs = useRef<(HTMLDivElement | null)[]>([])
    const mediaRefs = useRef<(HTMLDivElement | null)[]>([])
    const titleRefs = useRef<(HTMLHeadingElement | null)[]>([])
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

    // All animation runs on refs, outside React renders, so scrolling stays smooth.
    useEffect(() => {
        const root = rootRef.current
        const box = boxRef.current
        if (!root || !box) return
        const layers = layerRefs.current.slice(0, n)
        const medias = mediaRefs.current.slice(0, n)
        const titles = titleRefs.current.slice(0, n)
        const videos = videoRefs.current.slice(0, n)

        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        let reduce = mq.matches
        const onMq = () => (reduce = mq.matches)
        mq.addEventListener?.("change", onMq)

        let visible = false
        let active = 0
        let autoIndex = 0
        let autoT = 0
        let raf = 0
        let autoRaf = 0
        let autoTimer: ReturnType<typeof setTimeout> | 0 = 0
        let cur = -1
        let target = 0
        let growStart = 0
        let growDur = 0

        // How far layer i has grown: 0 = hidden, 1 = fills the frame.
        // The photo keeps its full-frame size, so the card works like a window opening up.
        const grow = (i: number, t: number) => {
            const layer = layers[i]
            if (!layer) return
            let v: string
            if (t <= 0) v = "inset(50% 50% 50% 50%)"
            else if (t >= 1) v = "none"
            else {
                const s0 = clamp(startSize, 0, 95) / 100
                const edge = ((1 - (s0 + (1 - s0) * t)) * 50).toFixed(3) + "%"
                const r = (cardRadius * (1 - t)).toFixed(2) + "px"
                v = `inset(${edge} ${edge} ${edge} ${edge} round ${r})`
            }
            layer.style.clipPath = v
            ;(layer.style as any).webkitClipPath = v
            const z = reduce ? 0 : zoom / 100
            const m = medias[i]
            if (m) m.style.transform = z && t < 1 ? `scale(${(1 + (1 - t) * z).toFixed(4)})` : ""
        }

        // Only the slides on screen (and the one growing in) play.
        const updateVideos = () => {
            for (let i = 0; i < n; i++) {
                const v = videos[i]
                if (!v) continue
                const c = autoIndex % n
                const near = auto ? i === c || i === (c + 1) % n : Math.abs(i - active) <= 1
                if (near && visible) {
                    const pr = v.play()
                    // play() can be refused (e.g. power saving); the cover then stays
                    if (pr && pr.catch) pr.catch(() => undefined)
                } else if (!v.paused) v.pause()
            }
        }

        // Title size scales with the frame: phoneTitle % at 390px wide, full size at 1200px
        const sizeTitles = () => {
            const w = box.getBoundingClientRect().width || 1200
            const fit = clamp((w - 390) / 810, 0, 1)
            const m = phoneTitle / 100
            const size = Math.max(24, titleSize * (m + (1 - m) * fit))
            titles.forEach((t) => t && (t.style.fontSize = size + "px"))
        }

        // ---------- Scroll mode ----------
        const applyScroll = (p: number) => {
            const pos = p * (n - 1)
            const h = clamp(hold / 100, 0, 0.9)
            for (let i = 1; i < n; i++) grow(i, clamp((pos - (i - 1) - h / 2) / (1 - h), 0, 1))
            const a = Math.round(pos)
            if (a !== active) {
                active = a
                updateVideos()
            }
        }
        const tick = () => {
            raf = 0
            const sm = clamp(smoothing, 0, 95) / 100
            const k = reduce || sm <= 0 ? 1 : 1 - (0.5 + 0.45 * sm)
            cur = cur < 0 ? target : cur + (target - cur) * k
            if (Math.abs(target - cur) < 0.00005) cur = target
            applyScroll(cur)
            if (cur !== target) raf = requestAnimationFrame(tick)
        }
        // 0 when the section reaches the top, 1 when its end reaches the bottom of the screen
        const onScroll = () => {
            if (auto) return
            const r = root.getBoundingClientRect()
            const vh = window.innerHeight || 800
            target = clamp(-r.top / Math.max(1, r.height - vh), 0, 1)
            if (!raf) raf = requestAnimationFrame(tick)
        }

        // ---------- Auto mode: the current slide, and the next one growing in on top ----------
        const showAuto = () => {
            const c = autoIndex % n
            const nx = (c + 1) % n
            layers.forEach((l, i) => {
                if (!l) return
                l.style.visibility = i === c || (i === nx && n > 1) ? "visible" : "hidden"
                l.style.zIndex = String(i === c ? 1 : i === nx ? 2 : 0)
                if (i === c) grow(i, 1)
                else if (i === nx) grow(i, ease(autoT))
            })
            updateVideos()
        }
        const autoFrame = (now: number) => {
            autoRaf = 0
            const t = growDur ? clamp((now - growStart) / growDur, 0, 1) : 1
            autoT = t
            const nx = (autoIndex + 1) % n
            grow(nx, ease(t))
            if (t < 1) {
                autoRaf = requestAnimationFrame(autoFrame)
                return
            }
            autoIndex = nx
            autoT = 0
            showAuto()
            if (visible) autoStart()
        }
        const play = () => {
            growDur = reduce ? 0 : Math.max(growTime, 0.1) * 1000
            growStart = performance.now() - autoT * growDur
            autoRaf = requestAnimationFrame(autoFrame)
        }
        const autoStart = () => {
            if (autoTimer || autoRaf || n < 2) return
            if (autoT > 0) return play() // resume a growth that was paused
            autoTimer = setTimeout(() => {
                autoTimer = 0
                play()
            }, Math.max(interval, 0.5) * 1000)
        }
        const autoStop = () => {
            if (autoTimer) clearTimeout(autoTimer)
            if (autoRaf) cancelAnimationFrame(autoRaf)
            autoTimer = 0
            autoRaf = 0
        }

        // Start state
        layers.forEach((l, i) => {
            if (!l) return
            l.style.visibility = ""
            l.style.zIndex = String(i + 1)
            grow(i, i === 0 ? 1 : 0)
        })
        if (auto) showAuto()
        sizeTitles()

        const ro = new ResizeObserver(sizeTitles)
        ro.observe(box)
        // Pause videos and auto play while off screen
        const io = new IntersectionObserver((entries) => {
            visible = entries[entries.length - 1].isIntersecting
            if (auto) {
                if (visible) autoStart()
                else autoStop()
            }
            updateVideos()
        })
        io.observe(root)
        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("resize", onScroll)
        onScroll()

        return () => {
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("resize", onScroll)
            mq.removeEventListener?.("change", onMq)
            ro.disconnect()
            io.disconnect()
            if (raf) cancelAnimationFrame(raf)
            autoStop()
            videos.forEach((v) => v && !v.paused && v.pause())
        }
    }, [n, mediaKey, auto, startSize, cardRadius, zoom, hold, smoothing, interval, growTime, titleSize, phoneTitle])

    const sectionHeight = auto ? `${Math.max(height, 20)}vh` : `calc(100vh + ${(n - 1) * Math.max(scrollPerSlide, 10)}vh)`

    return (
        <div
            ref={rootRef}
            role="region"
            aria-label="Image gallery"
            className={className}
            style={{ position: "relative", width: "100%", height: sectionHeight, background }}
        >
            <div
                style={{
                    position: auto ? "absolute" : "sticky",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: auto ? "100%" : "100svh",
                    padding,
                    boxSizing: "border-box",
                }}
            >
                <div
                    ref={boxRef}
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
                    {items.map((s, i) => {
                        const alt = s.alt || s.title || `Slide ${i + 1}`
                        return (
                            <div
                                key={i}
                                ref={(el) => {
                                    layerRefs.current[i] = el
                                }}
                                style={{ ...fill, overflow: "hidden", zIndex: i + 1, clipPath: i === 0 ? undefined : "inset(50% 50% 50% 50%)" }}
                            >
                                <div
                                    ref={(el) => {
                                        mediaRefs.current[i] = el
                                    }}
                                    style={{ ...fill, transformOrigin: "50% 50%" }}
                                >
                                    {s.video ? (
                                        <video
                                            ref={(el) => {
                                                videoRefs.current[i] = el
                                            }}
                                            src={s.video}
                                            poster={s.image}
                                            muted
                                            loop
                                            playsInline
                                            preload={i < 2 ? "auto" : "metadata"}
                                            aria-label={alt}
                                            style={mediaStyle}
                                        />
                                    ) : (
                                        <img src={s.image} alt={alt} draggable={false} loading={i < 3 ? "eager" : "lazy"} style={mediaStyle} />
                                    )}
                                </div>
                                {darken > 0 && <div style={{ ...fill, background: `rgba(0,0,0,${darken / 100})`, pointerEvents: "none" }} />}
                                {s.title ? (
                                    <div
                                        style={{
                                            ...fill,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            padding: "0 6%",
                                            pointerEvents: "none",
                                        }}
                                    >
                                        <h2
                                            ref={(el) => {
                                                titleRefs.current[i] = el
                                            }}
                                            style={{
                                                margin: 0,
                                                textAlign: "center",
                                                whiteSpace: "pre-line",
                                                lineHeight: 1,
                                                color: s.titleColor || titleColor,
                                                fontFamily: titleFont,
                                                fontWeight: titleWeight,
                                                letterSpacing,
                                                fontSize: titleSize,
                                            }}
                                        >
                                            {s.title}
                                        </h2>
                                    </div>
                                ) : null}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
