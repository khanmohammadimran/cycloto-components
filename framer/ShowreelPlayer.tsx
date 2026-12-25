// Showreel Player by Cycloto · https://cycloto.com
import * as React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

// A showreel / video hero. A short silent loop plays as a preview, a "Play
// reel" label follows the mouse, and a click opens the full video with sound
// in a lightbox (or right in place) with controls in your own colours. Works
// with an uploaded video, an .mp4 link, YouTube or Vimeo. The preview only
// loads when it scrolls into view and pauses off screen; the full video only
// loads when someone clicks.

type ResponsiveImage = { src: string; srcSet?: string; alt?: string }
type Fit = "cover" | "contain"
type Source = "same" | "file" | "link"
type OpenIn = "lightbox" | "inline"
type LabelMove = "follow" | "center"
type Shape = "pill" | "circle"
type Skip = "5" | "10" | "20" | "custom"
type Full = { kind: "file"; src: string } | { kind: "embed"; src: string }
type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

interface Props {
    preview?: string
    previewUrl: string
    poster?: ResponsiveImage
    fit: Fit
    radius: number
    source: Source
    fullFile?: string
    fullLink: string
    openIn: OpenIn
    label: string
    labelMove: LabelMove
    hideCursor: boolean
    shape: Shape
    circleSize: number
    showIcon: boolean
    labelFill: string
    labelColor: string
    font?: React.CSSProperties
    accent: string
    controlsColor: string
    backdrop: string
    playerRadius: number
    skip: Skip
    skipCustom: number
    autoHide: number
    onOpen?: () => void
    onClose?: () => void
    style?: React.CSSProperties
}

const DEMO_VIDEO = "https://framerusercontent.com/assets/nMJO5J1qFKVqVr2eyvxq9uXTI.mp4"

const ICON = {
    play: "M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z",
    pause: "M6.5 5h4v14h-4zM13.5 5h4v14h-4z",
    sound: "M3 9v6h4l5 4V5L7 9H3zM14 7.97v8.06A4.5 4.5 0 0 0 16.5 12 4.5 4.5 0 0 0 14 7.97zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z",
    low: "M3 9v6h4l5 4V5L7 9H3zM14 7.97v8.06A4.5 4.5 0 0 0 16.5 12 4.5 4.5 0 0 0 14 7.97z",
    skip: "M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z",
    muted: "M3 9v6h4l5 4V5L7 9H3zM15.6 9.4 17 8l2 2 2-2 1.4 1.4-2 2 2 2L21 14.8l-2-2-2 2-1.4-1.4 2-2z",
    expand: "M4 9V4h5v2H6v3H4zm11-5h5v5h-2V6h-3V4zM4 15h2v3h3v2H4v-5zm14 3v-3h2v5h-5v-2h3z",
    shrink: "M7 4h2v5H4V7h3V4zm8 0h2v3h3v2h-5V4zM4 15h5v5H7v-3H4v-2zm11 0h5v2h-3v3h-2v-5z",
    close: "M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z",
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

function formatTime(s: number): string {
    if (!isFinite(s) || s < 0) s = 0
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = Math.floor(s % 60)
    const ss = sec < 10 ? "0" + sec : String(sec)
    if (h > 0) return h + ":" + (m < 10 ? "0" + m : m) + ":" + ss
    return m + ":" + ss
}

function resolveFull(link: string): Full | null {
    const u = link.trim()
    if (!u) return null
    const yt = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/)
    if (yt) {
        return {
            kind: "embed",
            src: "https://www.youtube-nocookie.com/embed/" + yt[1] + "?autoplay=1&rel=0&modestbranding=1&playsinline=1",
        }
    }
    const vm = u.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([A-Za-z0-9]+))?/)
    if (vm) {
        const h = vm[2] || (u.match(/[?&]h=([A-Za-z0-9]+)/) || [])[1]
        return {
            kind: "embed",
            src: "https://player.vimeo.com/video/" + vm[1] + "?autoplay=1&title=0&byline=0&portrait=0&dnt=1" + (h ? "&h=" + h : ""),
        }
    }
    return { kind: "file", src: u }
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" style={{ display: "block" }}>
            <path d={d} />
        </svg>
    )
}

const iconButton: React.CSSProperties = {
    appearance: "none",
    border: 0,
    margin: 0,
    padding: 0,
    width: 40,
    height: 40,
    flex: "0 0 auto",
    borderRadius: 999,
    background: "transparent",
    color: "inherit",
    display: "grid",
    placeItems: "center",
    cursor: "pointer",
}

const centerButton: React.CSSProperties = {
    ...iconButton,
    background: "rgba(0,0,0,0.5)",
}

// Round arrow with the number of seconds inside. `count` replays the little turn on every click.
function SkipButton({ dir, seconds, count, size, reduce, onSkip, onMouseDown }: { dir: -1 | 1; seconds: number; count: number; size: number; reduce: boolean; onSkip: () => void; onMouseDown: (e: React.MouseEvent) => void }) {
    const icon = Math.round(size * 0.62)
    return (
        <button
            type="button"
            aria-label={(dir < 0 ? "Back " : "Forward ") + seconds + " seconds"}
            onMouseDown={onMouseDown}
            onClick={onSkip}
            style={{ ...centerButton, width: size, height: size }}
        >
            <span aria-hidden="true" style={{ position: "relative", display: "block", width: icon, height: icon }}>
                <motion.span
                    key={count}
                    initial={count && !reduce ? { rotate: dir * -50 } : false}
                    animate={{ rotate: 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 18 }}
                    style={{ position: "absolute", inset: 0, transformOrigin: "50% 54%" }}
                >
                    <span style={{ display: "block", transform: dir > 0 ? "scaleX(-1)" : "none" }}>
                        <Icon d={ICON.skip} size={icon} />
                    </span>
                </motion.span>
                <span
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: "54%",
                        transform: "translateY(-50%)",
                        textAlign: "center",
                        fontFamily: "Inter, system-ui, sans-serif",
                        fontWeight: 700,
                        fontSize: icon * (seconds > 99 ? 0.22 : 0.29),
                        lineHeight: 1,
                    }}
                >
                    {seconds}
                </span>
            </span>
        </button>
    )
}

function CloseButton({ onClose, color, style }: { onClose: () => void; color: string; style?: React.CSSProperties }) {
    return (
        <button
            type="button"
            aria-label="Close video"
            onClick={(e) => {
                e.stopPropagation()
                onClose()
            }}
            style={{ ...iconButton, width: 44, height: 44, color, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", ...style }}
        >
            <Icon d={ICON.close} size={22} />
        </button>
    )
}

interface PlayerProps {
    full: Full
    poster?: string
    accent: string
    color: string
    autoHide: number
    skip: number
    fit: Fit
    inline: boolean
    title: string
    onClose: () => void
    onAspect?: (a: number) => void
}

function EmbedPlayer({ full, color, inline, title, onClose }: PlayerProps) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])
    return (
        <div style={{ position: "relative", width: "100%", height: "100%", background: "#000" }}>
            <iframe
                src={full.src}
                title={title}
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, display: "block" }}
            />
            {inline && <CloseButton onClose={onClose} color={color} style={{ position: "absolute", top: 12, right: 12, zIndex: 3 }} />}
        </div>
    )
}

function FilePlayer({ full, poster, accent, color, autoHide, skip, fit, inline, title, onClose, onAspect }: PlayerProps) {
    const wrapRef = useRef<HTMLDivElement>(null)
    const videoRef = useRef<HTMLVideoElement>(null)
    const barRef = useRef<HTMLDivElement>(null)
    const fillRef = useRef<HTMLDivElement>(null)
    const knobRef = useRef<HTMLDivElement>(null)
    const volRef = useRef<HTMLDivElement>(null)
    const lastVolume = useRef(1)
    const volDragging = useRef(false)
    const reduce = !!useReducedMotion()
    const idleTimer = useRef(0)
    const fullTimer = useRef(0)
    const dragging = useRef(false)
    const lastPointer = useRef("mouse")
    const [playing, setPlaying] = useState(false)
    const [started, setStarted] = useState(false)
    const [muted, setMuted] = useState(false)
    const [volume, setVolume] = useState(1)
    const [volHover, setVolHover] = useState(false)
    const [volFocus, setVolFocus] = useState(false)
    const [volDrag, setVolDrag] = useState(false)
    const [compact, setCompact] = useState(false)
    const [skips, setSkips] = useState({ back: 0, forward: 0 })
    const [waiting, setWaiting] = useState(true)
    const [time, setTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [idle, setIdle] = useState(false)
    const [drag, setDrag] = useState(false)
    const [isFull, setIsFull] = useState(false)
    const [fill, setFill] = useState(false)

    const paint = (t: number, d: number) => {
        const r = d > 0 ? clamp(t / d) : 0
        if (fillRef.current) fillRef.current.style.transform = "scaleX(" + r + ")"
        if (knobRef.current) knobRef.current.style.left = r * 100 + "%"
    }

    const wake = useCallback(() => {
        setIdle(false)
        window.clearTimeout(idleTimer.current)
        idleTimer.current = window.setTimeout(() => setIdle(true), Math.max(1, autoHide) * 1000)
    }, [autoHide])

    const toggle = () => {
        const v = videoRef.current
        if (!v) return
        if (v.paused || v.ended) v.play().catch(() => {})
        else v.pause()
        wake()
    }
    const seekBy = (s: number) => {
        const v = videoRef.current
        if (!v || !v.duration) return
        v.currentTime = clamp(v.currentTime + s, 0, v.duration)
        paint(v.currentTime, v.duration)
        setTime(v.currentTime)
        wake()
    }
    const skipBack = () => {
        setSkips((s) => ({ ...s, back: s.back + 1 }))
        seekBy(-skip)
    }
    const skipForward = () => {
        setSkips((s) => ({ ...s, forward: s.forward + 1 }))
        seekBy(skip)
    }
    const changeVolume = (value: number) => {
        const v = videoRef.current
        if (!v) return
        const next = Math.round(clamp(value) * 100) / 100
        v.volume = next
        v.muted = next === 0
        setVolume(next)
        setMuted(next === 0)
        wake()
    }
    const volumeAt = (clientX: number) => {
        const b = volRef.current
        if (!b) return
        const r = b.getBoundingClientRect()
        if (r.width) changeVolume((clientX - r.left) / r.width)
    }
    const endVolume = () => {
        volDragging.current = false
        setVolDrag(false)
        const v = videoRef.current
        if (v && v.volume > 0) lastVolume.current = v.volume
    }
    // A mouse click keeps the focus on the player, so Space still plays / pauses afterwards.
    const keepFocus = (e: React.MouseEvent) => {
        e.preventDefault()
        wrapRef.current?.focus({ preventScroll: true })
    }
    const toggleMute = () => {
        const v = videoRef.current
        if (!v) return
        v.muted = !v.muted
        if (!v.muted && v.volume === 0) v.volume = lastVolume.current
        setMuted(v.muted)
        wake()
    }
    // Where real full screen is blocked (Framer's preview, some embeds), fill the whole window instead.
    const setFilled = (on: boolean) => {
        const w = wrapRef.current
        if (!w) return
        if (typeof w.showPopover === "function") {
            if (on) {
                w.setAttribute("popover", "manual")
                w.showPopover()
            } else if (w.hasAttribute("popover")) {
                w.hidePopover()
                w.removeAttribute("popover")
            }
        }
        setFill(on)
        w.focus({ preventScroll: true })
    }
    const toggleFull = () => {
        const w = wrapRef.current
        const v = videoRef.current as WebkitVideo | null
        if (!w || !v) return
        if (fill) setFilled(false)
        else if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
        else if (window.self !== window.top) setFilled(true) // previews and embeds: instant
        else if (w.requestFullscreen && document.fullscreenEnabled) {
            // Some browsers say yes and then never answer: if nothing changed shortly after, fill the window.
            const size = window.innerWidth + "x" + window.innerHeight
            const fallback = () => {
                window.clearTimeout(fullTimer.current)
                if (!document.fullscreenElement) setFilled(true)
            }
            window.clearTimeout(fullTimer.current)
            fullTimer.current = window.setTimeout(() => {
                if (size === window.innerWidth + "x" + window.innerHeight) fallback()
            }, 700)
            w.requestFullscreen().catch(fallback)
        } else if (!w.requestFullscreen && v.webkitEnterFullscreen) v.webkitEnterFullscreen()
        else setFilled(true)
        wake()
    }
    const seekTo = (clientX: number) => {
        const b = barRef.current
        const v = videoRef.current
        if (!b || !v || !v.duration) return
        const r = b.getBoundingClientRect()
        const t = clamp((clientX - r.left) / r.width) * v.duration
        v.currentTime = t
        paint(t, v.duration)
        setTime(t)
    }

    // Latest actions for the keyboard listener.
    const actions = useRef({ toggle, skipBack, skipForward, toggleMute, toggleFull, wake, onClose, fill })
    actions.current = { toggle, skipBack, skipForward, toggleMute, toggleFull, wake, onClose, fill }

    // Start with sound (the visitor just clicked). If the browser refuses, start muted.
    useEffect(() => {
        const v = videoRef.current
        if (!v) return
        wrapRef.current?.focus({ preventScroll: true })
        v.muted = false
        v.play().catch(() => {
            v.muted = true
            setMuted(true)
            v.play().catch(() => {})
        })
    }, [full.src])

    // Smooth progress bar while playing.
    useEffect(() => {
        if (!playing) return
        let raf = 0
        let last = -1
        const loop = () => {
            const v = videoRef.current
            if (v && !dragging.current) {
                paint(v.currentTime, v.duration)
                const s = Math.floor(v.currentTime)
                if (s !== last) {
                    last = s
                    setTime(v.currentTime)
                }
            }
            raf = requestAnimationFrame(loop)
        }
        raf = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(raf)
    }, [playing])

    useEffect(() => {
        const onFs = () => {
            window.clearTimeout(fullTimer.current)
            setIsFull(!!document.fullscreenElement && document.fullscreenElement === wrapRef.current)
        }
        document.addEventListener("fullscreenchange", onFs)
        return () => {
            document.removeEventListener("fullscreenchange", onFs)
            window.clearTimeout(idleTimer.current)
            window.clearTimeout(fullTimer.current)
            if (document.fullscreenElement && document.fullscreenElement === wrapRef.current) document.exitFullscreen().catch(() => {})
        }
    }, [])

    useEffect(() => {
        const w = wrapRef.current
        if (!w || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(() => setCompact(w.clientWidth < 520))
        ro.observe(w)
        return () => ro.disconnect()
    }, [])

    // Keyboard: Space/K play, arrows skip, M sound, F full screen, Esc close.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null
            const w = wrapRef.current
            if (inline && (!w || !t || !w.contains(t))) return
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
            const onButton = !!t && t.tagName === "BUTTON"
            const onSlider = !!t && t.getAttribute("role") === "slider"
            const a = actions.current
            switch (e.key) {
                case " ":
                case "k":
                case "K":
                    if (onButton && e.key === " ") return
                    e.preventDefault()
                    a.toggle()
                    break
                case "ArrowLeft":
                    if (onSlider) return
                    e.preventDefault()
                    a.skipBack()
                    break
                case "ArrowRight":
                    if (onSlider) return
                    e.preventDefault()
                    a.skipForward()
                    break
                case "m":
                case "M":
                    a.toggleMute()
                    break
                case "f":
                case "F":
                    a.toggleFull()
                    break
                case "Escape":
                    if (a.fill) {
                        e.preventDefault()
                        a.toggleFull()
                    } else if (!document.fullscreenElement) {
                        e.preventDefault()
                        a.onClose()
                    }
                    break
                default:
                    return
            }
            a.wake()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [inline])

    const hidden = idle && playing && !drag && !volDrag
    const big = isFull || fill
    const busy = waiting && !(started && !playing)
    const level = muted ? 0 : volume
    const volOpen = volHover || volFocus || volDrag
    const volWidth = compact ? 56 : 72
    const ratio = duration > 0 ? clamp(time / duration) : 0

    return (
        <div
            ref={wrapRef}
            tabIndex={-1}
            onFocus={wake}
            onPointerMove={(e) => {
                lastPointer.current = e.pointerType
                if (e.pointerType !== "touch") wake()
            }}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                background: "#000",
                outline: "none",
                overflow: "hidden",
                cursor: hidden ? "none" : "default",
                color,
                ...(fill ? { position: "fixed", inset: 0, width: "100vw", height: "100dvh", maxWidth: "none", maxHeight: "none", margin: 0, padding: 0, border: 0, zIndex: 2147483001 } : null),
            }}
        >
            <video
                ref={videoRef}
                src={full.src}
                poster={poster}
                playsInline
                preload="auto"
                onPlay={() => {
                    setPlaying(true)
                    setStarted(true)
                    wake()
                }}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onWaiting={() => setWaiting(true)}
                onPlaying={() => setWaiting(false)}
                onCanPlay={() => setWaiting(false)}
                onVolumeChange={(e) => {
                    setMuted(e.currentTarget.muted)
                    setVolume(e.currentTarget.volume)
                }}
                onTimeUpdate={(e) => {
                    const v = e.currentTarget
                    if (v.paused && !dragging.current) {
                        paint(v.currentTime, v.duration)
                        setTime(v.currentTime)
                    }
                }}
                onLoadedMetadata={(e) => {
                    const v = e.currentTarget
                    setDuration(v.duration)
                    if (v.videoWidth && v.videoHeight && onAspect) onAspect(v.videoWidth / v.videoHeight)
                }}
                onDurationChange={(e) => setDuration(e.currentTarget.duration)}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: big ? "contain" : fit, display: "block" }}
            />

            {/* Click or tap the picture to play / pause. On touch, the first tap only shows the controls. */}
            <div
                aria-hidden="true"
                onPointerDown={(e) => {
                    lastPointer.current = e.pointerType
                }}
                onClick={() => {
                    if (lastPointer.current === "touch" && hidden) {
                        wake()
                        return
                    }
                    toggle()
                }}
                onDoubleClick={() => {
                    if (lastPointer.current !== "touch") toggleFull()
                }}
                style={{ position: "absolute", inset: 0, zIndex: 1 }}
            />

            {/* Loading spinner */}
            {busy && (
                <div aria-hidden="true" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", zIndex: 4 }}>
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                        style={{ boxSizing: "border-box", width: compact ? 30 : 40, height: compact ? 30 : 40, borderRadius: 999, border: "3px solid rgba(255,255,255,0.2)", borderTopColor: color }}
                    />
                </div>
            )}

            {/* Back, play / pause, forward in the middle */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 3,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: compact ? 20 : 36,
                    pointerEvents: "none",
                    opacity: hidden ? 0 : 1,
                    transition: "opacity 0.3s ease",
                    color,
                }}
            >
                <div style={{ display: "contents", pointerEvents: hidden ? "none" : "auto" }}>
                    <SkipButton dir={-1} seconds={skip} count={skips.back} size={compact ? 42 : 56} reduce={reduce} onSkip={skipBack} onMouseDown={keepFocus} />
                    <button
                        type="button"
                        aria-label={playing ? "Pause" : "Play"}
                        onMouseDown={keepFocus}
                        onClick={toggle}
                        style={{ ...centerButton, width: compact ? 54 : 76, height: compact ? 54 : 76 }}
                    >
                        {busy ? null : <Icon d={playing ? ICON.pause : ICON.play} size={compact ? 26 : 36} />}
                    </button>
                    <SkipButton dir={1} seconds={skip} count={skips.forward} size={compact ? 42 : 56} reduce={reduce} onSkip={skipForward} onMouseDown={keepFocus} />
                </div>
            </div>

            {/* Controls */}
            <div
                style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 2,
                    padding: "32px 12px 10px",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    background: "linear-gradient(to top, rgba(0,0,0,0.65), rgba(0,0,0,0))",
                    opacity: hidden ? 0 : 1,
                    transform: hidden ? "translateY(8px)" : "none",
                    transition: "opacity 0.3s ease, transform 0.3s ease",
                    pointerEvents: hidden ? "none" : "auto",
                    fontFamily: "Inter, system-ui, sans-serif",
                    fontSize: 12,
                    fontVariantNumeric: "tabular-nums",
                    color,
                }}
            >
                <button type="button" aria-label={playing ? "Pause" : "Play"} onMouseDown={keepFocus} onClick={toggle} style={iconButton}>
                    <Icon d={playing ? ICON.pause : ICON.play} />
                </button>
                <span style={{ padding: "0 6px", whiteSpace: "nowrap", opacity: 0.9, display: compact && volOpen ? "none" : undefined }}>
                    {formatTime(time)} / {formatTime(duration)}
                </span>
                <div
                    ref={barRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Seek"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration || 0)}
                    aria-valuenow={Math.round(time)}
                    aria-valuetext={formatTime(time) + " of " + formatTime(duration)}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                            e.preventDefault()
                            seekBy(-skip)
                        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                            e.preventDefault()
                            seekBy(skip)
                        } else if (e.key === "Home") {
                            e.preventDefault()
                            seekBy(-1e9)
                        } else if (e.key === "End") {
                            e.preventDefault()
                            seekBy(1e9)
                        }
                    }}
                    onPointerDown={(e) => {
                        e.preventDefault()
                        e.currentTarget.setPointerCapture(e.pointerId)
                        dragging.current = true
                        setDrag(true)
                        seekTo(e.clientX)
                        wake()
                    }}
                    onPointerMove={(e) => {
                        if (dragging.current) seekTo(e.clientX)
                    }}
                    onPointerUp={() => {
                        dragging.current = false
                        setDrag(false)
                    }}
                    onPointerCancel={() => {
                        dragging.current = false
                        setDrag(false)
                    }}
                    onLostPointerCapture={() => {
                        dragging.current = false
                        setDrag(false)
                    }}
                    style={{ position: "relative", flex: "1 1 auto", minWidth: 40, height: 28, margin: "0 8px", cursor: "pointer", touchAction: "none" }}
                >
                    <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: drag ? 6 : 4, marginTop: drag ? -3 : -2, borderRadius: 999, background: "rgba(255,255,255,0.25)", overflow: "hidden", transition: "height 0.15s, margin 0.15s" }}>
                        <div ref={fillRef} style={{ position: "absolute", inset: 0, background: accent, transformOrigin: "0 50%", transform: "scaleX(" + ratio + ")" }} />
                    </div>
                    <div
                        ref={knobRef}
                        style={{
                            position: "absolute",
                            top: "50%",
                            left: ratio * 100 + "%",
                            width: 14,
                            height: 14,
                            marginLeft: -7,
                            marginTop: -7,
                            borderRadius: 999,
                            background: accent,
                            transform: drag ? "scale(1.15)" : "scale(1)",
                            transition: "transform 0.15s",
                            pointerEvents: "none",
                        }}
                    />
                </div>
                {/* Sound: hover the speaker and a line slides out. It opens to the left so the speaker stays under the mouse. */}
                <div
                    onPointerEnter={(e) => {
                        if (e.pointerType !== "touch") setVolHover(true)
                    }}
                    onPointerLeave={() => setVolHover(false)}
                    onFocus={(e) => setVolFocus(e.target.matches(":focus-visible"))}
                    onBlur={() => setVolFocus(false)}
                    style={{ display: "flex", alignItems: "center", flex: "0 0 auto" }}
                >
                    <div style={{ width: volOpen ? volWidth + 20 : 0, opacity: volOpen ? 1 : 0, overflow: "hidden", transition: "width 0.2s ease, opacity 0.2s ease" }}>
                        <div
                            ref={volRef}
                            role="slider"
                            tabIndex={0}
                            aria-label="Volume"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(level * 100)}
                            aria-valuetext={Math.round(level * 100) + "%"}
                            onKeyDown={(e) => {
                                const up = e.key === "ArrowRight" || e.key === "ArrowUp"
                                const down = e.key === "ArrowLeft" || e.key === "ArrowDown"
                                if (!up && !down && e.key !== "Home" && e.key !== "End") return
                                e.preventDefault()
                                if (level > 0) lastVolume.current = level
                                changeVolume(e.key === "Home" ? 0 : e.key === "End" ? 1 : level + (up ? 0.05 : -0.05))
                            }}
                            onMouseDown={keepFocus}
                            onPointerDown={(e) => {
                                e.currentTarget.setPointerCapture(e.pointerId)
                                if (level > 0) lastVolume.current = level
                                volDragging.current = true
                                setVolDrag(true)
                                volumeAt(e.clientX)
                            }}
                            onPointerMove={(e) => {
                                if (volDragging.current) volumeAt(e.clientX)
                            }}
                            onPointerUp={endVolume}
                            onPointerCancel={endVolume}
                            onLostPointerCapture={endVolume}
                            style={{ position: "relative", width: volWidth, height: 28, margin: "0 10px", cursor: "pointer", touchAction: "none" }}
                        >
                            <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 4, marginTop: -2, borderRadius: 999, background: "rgba(255,255,255,0.25)", overflow: "hidden" }}>
                                <div style={{ position: "absolute", inset: 0, background: accent, transformOrigin: "0 50%", transform: "scaleX(" + level + ")" }} />
                            </div>
                            <div style={{ position: "absolute", top: "50%", left: level * 100 + "%", width: 12, height: 12, marginLeft: -6, marginTop: -6, borderRadius: 999, background: accent, pointerEvents: "none" }} />
                        </div>
                    </div>
                    <button type="button" aria-label={level === 0 ? "Turn sound on" : "Mute"} onMouseDown={keepFocus} onClick={toggleMute} style={iconButton}>
                        <Icon d={level === 0 ? ICON.muted : level < 0.5 ? ICON.low : ICON.sound} />
                    </button>
                </div>
                <button type="button" aria-label={big ? "Exit full screen" : "Full screen"} onMouseDown={keepFocus} onClick={toggleFull} style={iconButton}>
                    <Icon d={big ? ICON.shrink : ICON.expand} />
                </button>
            </div>

            {inline && (
                <CloseButton
                    onClose={onClose}
                    color={color}
                    style={{ position: "absolute", top: 12, right: 12, zIndex: 3, opacity: hidden ? 0 : 1, transition: "opacity 0.3s ease", pointerEvents: hidden ? "none" : "auto" }}
                />
            )}
            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{title}</span>
        </div>
    )
}

function Player(props: PlayerProps) {
    return props.full.kind === "embed" ? <EmbedPlayer {...props} /> : <FilePlayer {...props} />
}

/**
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 960
 * @framerIntrinsicHeight 540
 */
export default function ShowreelPlayer(props: Props) {
    const {
        preview,
        previewUrl = "",
        poster,
        fit = "cover",
        radius = 20,
        source = "same",
        fullFile,
        fullLink = "",
        openIn = "lightbox",
        label = "Play reel",
        labelMove = "follow",
        hideCursor = true,
        shape = "pill",
        circleSize = 112,
        showIcon = true,
        labelFill = "#FFFFFF",
        labelColor = "#000000",
        font,
        accent = "#FFFFFF",
        controlsColor = "#FFFFFF",
        backdrop = "rgba(0, 0, 0, 0.92)",
        playerRadius = 16,
        skip = "5",
        skipCustom = 15,
        autoHide = 2.5,
        onOpen,
        onClose,
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduce = !!useReducedMotion()
    const rootRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const previewRef = useRef<HTMLVideoElement>(null)
    const labelRef = useRef<HTMLDivElement>(null)
    const wasOpen = useRef(false)
    const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0, w: 0, h: 0, lw: 0, lh: 0, raf: 0, hovering: false, ready: false })

    const [visible, setVisible] = useState(false)
    const [loaded, setLoaded] = useState(false)
    const [open, setOpen] = useState(false)
    const [fine, setFine] = useState(false)
    const [hover, setHover] = useState(false)
    const [focusRing, setFocusRing] = useState(false)
    const [aspect, setAspect] = useState(16 / 9)

    const previewSrc = (preview || previewUrl.trim() || DEMO_VIDEO) as string
    const full: Full =
        (source === "file" && fullFile ? { kind: "file", src: fullFile } : null) ||
        (source === "link" ? resolveFull(fullLink) : null) || { kind: "file", src: previewSrc }
    const follow = labelMove === "follow" && fine && !reduce && !isStatic
    const lightbox = openIn === "lightbox"
    const skipBy = Math.max(1, Math.round(skip === "custom" ? skipCustom : Number(skip)) || 5)
    const inlineOpen = open && !lightbox

    // Is there a real mouse?
    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
        const set = () => setFine(mq.matches)
        set()
        mq.addEventListener?.("change", set)
        return () => mq.removeEventListener?.("change", set)
    }, [])

    // Load the preview only near the screen; play only while visible.
    useEffect(() => {
        if (isStatic) return
        const el = rootRef.current
        if (!el || typeof IntersectionObserver === "undefined") {
            setVisible(true)
            setLoaded(true)
            return
        }
        const io = new IntersectionObserver(
            (en) => {
                const on = en[0].isIntersecting
                setVisible(on)
                if (on) setLoaded(true)
            },
            { rootMargin: "200px" }
        )
        io.observe(el)
        return () => io.disconnect()
    }, [isStatic])

    useEffect(() => {
        const v = previewRef.current
        if (!v) return
        v.defaultMuted = true
        v.muted = true
        if (visible && loaded && !open && !reduce && !isStatic) v.play().catch(() => {})
        else v.pause()
    }, [visible, loaded, open, reduce, isStatic, previewSrc])

    // The label that follows the mouse.
    const place = () => {
        const l = labelRef.current
        const p = pos.current
        if (!l || !p.ready) return
        l.style.left = "0px"
        l.style.top = "0px"
        l.style.transform = "translate3d(" + (p.x - p.lw / 2) + "px, " + (p.y - p.lh / 2) + "px, 0)"
    }
    const tick = () => {
        const p = pos.current
        p.x += (p.tx - p.x) * 0.16
        p.y += (p.ty - p.y) * 0.16
        if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) < 0.3) {
            p.x = p.tx
            p.y = p.ty
            p.raf = 0
            place()
            return
        }
        place()
        p.raf = requestAnimationFrame(tick)
    }
    const aim = (x: number, y: number, instant = false) => {
        const p = pos.current
        const m = 12
        p.tx = p.w > p.lw + m * 2 ? clamp(x, p.lw / 2 + m, p.w - p.lw / 2 - m) : p.w / 2
        p.ty = p.h > p.lh + m * 2 ? clamp(y, p.lh / 2 + m, p.h - p.lh / 2 - m) : p.h / 2
        if (instant) {
            p.x = p.tx
            p.y = p.ty
            place()
        } else if (!p.raf) p.raf = requestAnimationFrame(tick)
    }

    useEffect(() => {
        if (!follow) return
        const el = rootRef.current
        const l = labelRef.current
        if (!el || !l || typeof ResizeObserver === "undefined") return
        const p = pos.current
        const measure = () => {
            p.w = el.clientWidth
            p.h = el.clientHeight
            p.lw = l.offsetWidth
            p.lh = l.offsetHeight
            const first = !p.ready
            p.ready = true
            if (first || !p.hovering) aim(p.w / 2, p.h / 2, true)
        }
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        ro.observe(l)
        measure()
        return () => {
            ro.disconnect()
            cancelAnimationFrame(p.raf)
            p.raf = 0
            p.ready = false
            l.style.left = ""
            l.style.top = ""
            l.style.transform = ""
        }
    }, [follow, inlineOpen])

    // Open / close
    const openPlayer = () => {
        if (isStatic) return
        wasOpen.current = true
        setOpen(true)
        setHover(false)
        pos.current.hovering = false
        onOpen?.()
    }
    const closePlayer = useCallback(() => {
        setOpen(false)
        onClose?.()
    }, [onClose])

    useEffect(() => {
        if (!open && wasOpen.current) {
            wasOpen.current = false
            triggerRef.current?.focus({ preventScroll: true })
        }
    }, [open])

    // Lock the page scroll while the lightbox is open.
    useEffect(() => {
        if (!open || !lightbox) return
        const html = document.documentElement
        const prev = html.style.overflow
        html.style.overflow = "hidden"
        return () => {
            html.style.overflow = prev
        }
    }, [open, lightbox])

    // Keep Tab inside the lightbox.
    const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== "Tab") return
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button, [tabindex='0'], iframe"))
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        const a = document.activeElement
        if (e.shiftKey && (a === first || !e.currentTarget.contains(a))) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && a === last) {
            e.preventDefault()
            first.focus()
        }
    }

    const labelBox: React.CSSProperties =
        shape === "circle"
            ? { width: circleSize, height: circleSize, flexDirection: "column", gap: 6, padding: 12, textAlign: "center" }
            : { padding: "13px 20px 13px 16px", gap: 8 }

    const pad = "clamp(16px, 4vw, 64px)"
    const frameW = "min(100%, calc((100dvh - 2 * " + pad + ") * " + aspect + "))"

    const overlay =
        typeof document !== "undefined" && lightbox
            ? createPortal(
                  <AnimatePresence>
                      {open && (
                          <motion.div
                              key="showreel-lightbox"
                              role="dialog"
                              aria-modal="true"
                              aria-label={label || "Video"}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: reduce ? 0 : 0.3 }}
                              onKeyDown={trapTab}
                              onClick={(e) => {
                                  if (e.target === e.currentTarget) closePlayer()
                              }}
                              style={{
                                  position: "fixed",
                                  inset: 0,
                                  zIndex: 2147483000,
                                  background: backdrop,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: pad,
                                  boxSizing: "border-box",
                              }}
                          >
                              <motion.div
                                  initial={reduce ? false : { scale: 0.9, opacity: 0, y: 24 }}
                                  animate={{ scale: 1, opacity: 1, y: 0 }}
                                  exit={reduce ? undefined : { scale: 0.96, opacity: 0 }}
                                  transition={{ type: "spring", stiffness: 260, damping: 30 }}
                                  style={{ width: frameW, aspectRatio: String(aspect), borderRadius: playerRadius, overflow: "hidden", background: "#000", boxShadow: "0 40px 120px rgba(0,0,0,0.5)" }}
                              >
                                  <Player
                                      full={full}
                                      poster={poster?.src}
                                      accent={accent}
                                      color={controlsColor}
                                      autoHide={autoHide}
                                      skip={skipBy}
                                      fit="contain"
                                      inline={false}
                                      title={label || "Video"}
                                      onClose={closePlayer}
                                      onAspect={setAspect}
                                  />
                              </motion.div>
                              <CloseButton onClose={closePlayer} color={controlsColor} style={{ position: "absolute", top: 16, right: 16 }} />
                          </motion.div>
                      )}
                  </AnimatePresence>,
                  document.body
              )
            : null

    return (
        <div
            ref={rootRef}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                borderRadius: radius,
                background: "#000",
                isolation: "isolate",
            }}
        >
            {inlineOpen ? (
                <Player
                    full={full}
                    poster={poster?.src}
                    accent={accent}
                    color={controlsColor}
                    autoHide={autoHide}
                    skip={skipBy}
                    fit={fit}
                    inline
                    title={label || "Video"}
                    onClose={closePlayer}
                />
            ) : (
                <button
                    ref={triggerRef}
                    type="button"
                    aria-label={label || "Play video"}
                    aria-haspopup={lightbox ? "dialog" : undefined}
                    onClick={openPlayer}
                    onPointerMove={(e) => {
                        if (!follow || e.pointerType === "touch") return
                        const r = e.currentTarget.getBoundingClientRect()
                        pos.current.hovering = true
                        if (!hover) setHover(true)
                        aim(e.clientX - r.left, e.clientY - r.top)
                    }}
                    onPointerLeave={() => {
                        pos.current.hovering = false
                        setHover(false)
                        if (follow) aim(pos.current.w / 2, pos.current.h / 2)
                    }}
                    onFocus={(e) => {
                        if (e.currentTarget.matches(":focus-visible")) {
                            setFocusRing(true)
                            if (follow) aim(pos.current.w / 2, pos.current.h / 2)
                        }
                    }}
                    onBlur={() => setFocusRing(false)}
                    style={{
                        appearance: "none",
                        border: 0,
                        margin: 0,
                        padding: 0,
                        background: "none",
                        font: "inherit",
                        color: "inherit",
                        display: "block",
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        cursor: follow && hideCursor ? "none" : "pointer",
                        outline: "none",
                        boxShadow: focusRing ? "inset 0 0 0 2px rgba(255,255,255,0.7)" : "none",
                        borderRadius: radius,
                    }}
                >
                    <video
                        ref={previewRef}
                        src={isStatic || reduce ? previewSrc + "#t=0.1" : loaded ? previewSrc : undefined}
                        poster={poster?.src}
                        muted
                        loop
                        playsInline
                        preload={isStatic || reduce ? "metadata" : loaded ? "auto" : "none"}
                        aria-hidden="true"
                        tabIndex={-1}
                        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: fit, display: "block", pointerEvents: "none" }}
                    />
                    {label || showIcon ? (
                        <div
                            ref={labelRef}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: "50%",
                                top: "50%",
                                transform: "translate(-50%, -50%)",
                                zIndex: 2,
                                pointerEvents: "none",
                                willChange: follow ? "transform" : undefined,
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    boxSizing: "border-box",
                                    borderRadius: 999,
                                    background: labelFill,
                                    color: labelColor,
                                    whiteSpace: shape === "circle" ? "normal" : "nowrap",
                                    lineHeight: 1,
                                    boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
                                    transform: hover ? "scale(1.06)" : "scale(1)",
                                    transition: "transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)",
                                    ...font,
                                    ...labelBox,
                                }}
                            >
                                {showIcon && <Icon d={ICON.play} size={shape === "circle" ? 20 : 14} />}
                                {label ? <span>{label}</span> : null}
                            </div>
                        </div>
                    ) : null}
                </button>
            )}
            {overlay}
        </div>
    )
}

ShowreelPlayer.displayName = "Showreel Player"

addPropertyControls(ShowreelPlayer, {
    preview: {
        type: ControlType.File,
        title: "Preview",
        allowedFileTypes: ["mp4", "webm", "mov", "m4v"],
        description: "A short silent loop. Empty = demo clip.",
    },
    previewUrl: {
        type: ControlType.String,
        title: "Preview URL",
        placeholder: "https://…/preview.mp4",
        defaultValue: "",
        hidden: (p: Props) => !!p.preview,
    },
    poster: {
        type: ControlType.ResponsiveImage,
        title: "Poster",
        description: "Shown while the video loads and when motion is reduced.",
    },
    fit: {
        type: ControlType.Enum,
        title: "Fit",
        options: ["cover", "contain"],
        optionTitles: ["Fill", "Fit"],
        displaySegmentedControl: true,
        defaultValue: "cover",
    },
    radius: { type: ControlType.Number, title: "Radius", defaultValue: 20, min: 0, max: 80, unit: "px" },
    source: {
        type: ControlType.Enum,
        title: "Full Video",
        options: ["same", "file", "link"],
        optionTitles: ["Same", "Upload", "Link"],
        displaySegmentedControl: true,
        defaultValue: "same",
        description: "What plays with sound after the click.",
    },
    fullFile: {
        type: ControlType.File,
        title: "File",
        allowedFileTypes: ["mp4", "webm", "mov", "m4v"],
        hidden: (p: Props) => p.source !== "file",
    },
    fullLink: {
        type: ControlType.String,
        title: "Link",
        placeholder: "YouTube, Vimeo or .mp4 link",
        defaultValue: "",
        hidden: (p: Props) => p.source !== "link",
    },
    openIn: {
        type: ControlType.Enum,
        title: "Open In",
        options: ["lightbox", "inline"],
        optionTitles: ["Lightbox", "Place"],
        displaySegmentedControl: true,
        defaultValue: "lightbox",
    },
    label: { type: ControlType.String, title: "Label", defaultValue: "Play reel" },
    labelMove: {
        type: ControlType.Enum,
        title: "Label",
        options: ["follow", "center"],
        optionTitles: ["Follow", "Center"],
        displaySegmentedControl: true,
        defaultValue: "follow",
        description: "Follows the mouse. Phones always show it in the centre.",
    },
    hideCursor: {
        type: ControlType.Boolean,
        title: "Hide Cursor",
        defaultValue: true,
        hidden: (p: Props) => p.labelMove !== "follow",
    },
    shape: {
        type: ControlType.Enum,
        title: "Shape",
        options: ["pill", "circle"],
        optionTitles: ["Pill", "Circle"],
        displaySegmentedControl: true,
        defaultValue: "pill",
    },
    circleSize: {
        type: ControlType.Number,
        title: "Size",
        defaultValue: 112,
        min: 64,
        max: 220,
        unit: "px",
        hidden: (p: Props) => p.shape !== "circle",
    },
    showIcon: { type: ControlType.Boolean, title: "Play Icon", defaultValue: true },
    labelFill: { type: ControlType.Color, title: "Label Fill", defaultValue: "#FFFFFF" },
    labelColor: { type: ControlType.Color, title: "Label Text", defaultValue: "#000000" },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, letterSpacing: "-0.01em" },
    },
    accent: { type: ControlType.Color, title: "Progress", defaultValue: "#FFFFFF" },
    controlsColor: { type: ControlType.Color, title: "Controls", defaultValue: "#FFFFFF" },
    backdrop: {
        type: ControlType.Color,
        title: "Backdrop",
        defaultValue: "rgba(0, 0, 0, 0.92)",
        hidden: (p: Props) => p.openIn !== "lightbox",
    },
    playerRadius: {
        type: ControlType.Number,
        title: "Player Radius",
        defaultValue: 16,
        min: 0,
        max: 60,
        unit: "px",
        hidden: (p: Props) => p.openIn !== "lightbox",
    },
    skip: {
        type: ControlType.Enum,
        title: "Skip By",
        options: ["5", "10", "20", "custom"],
        optionTitles: ["5s", "10s", "20s", "Custom"],
        defaultValue: "5",
        description: "Back and forward buttons. YouTube and Vimeo links use their own controls.",
    },
    skipCustom: {
        type: ControlType.Number,
        title: "Seconds",
        defaultValue: 15,
        min: 1,
        max: 300,
        step: 1,
        unit: "s",
        hidden: (p: Props) => p.skip !== "custom",
    },
    autoHide: {
        type: ControlType.Number,
        title: "Hide Controls",
        defaultValue: 2.5,
        min: 1,
        max: 10,
        step: 0.5,
        unit: "s",
        description: "After the mouse stops moving. Created by [Cycloto](https://cycloto.com)",
    },
    onOpen: { type: ControlType.EventHandler },
    onClose: { type: ControlType.EventHandler },
})
