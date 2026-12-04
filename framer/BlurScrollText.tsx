import * as React from "react"
import { useEffect, useMemo, useRef } from "react"
import { useReducedMotion } from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Blur Scroll Text by Cycloto (https://cycloto.com)
// A paragraph that comes into focus as you scroll. Each word or letter
// starts blurred and clears in a soft wave, with one of five motion styles:
// Focus Rise, Fold Up, Colour Wash, Zoom Focus and Centre Bloom.
// The wave follows the scroll with a little smoothing (it glides after
// you stop), or can play once when the text comes into view.

type Effect = "rise" | "fold" | "wash" | "zoom" | "bloom"

interface Props {
    text: string
    effect: Effect
    font: React.CSSProperties
    color: string
    accent: string
    align: "left" | "center" | "right"
    blur: number
    mode: "scroll" | "once"
    start: number
    end: number
    wave: number
    smoothing: number
    duration: number
    replay: boolean
    style?: React.CSSProperties
}

const NL = String.fromCharCode(10)

// Which pieces each effect moves: whole words or single letters.
const BY_LETTER: Record<Effect, boolean> = { rise: false, fold: true, wash: true, zoom: true, bloom: false }

function clamp(v: number, lo: number, hi: number) {
    return Math.min(hi, Math.max(lo, v))
}

// Soft start and soft landing for every piece.
function smoother(t: number) {
    return t * t * t * (t * (t * 6 - 15) + 10)
}

interface Word {
    text: string
    letters: string[]
}

function splitText(text: string): Word[][] {
    return String(text || "")
        .split(NL)
        .map((line) =>
            line
                .split(" ")
                .filter((w) => w.length > 0)
                .map((w) => ({ text: w, letters: Array.from(w) }))
        )
}

// The look of one piece at progress t (0 = hidden, 1 = sharp).
function pieceStyle(effect: Effect, t: number, blurPx: number, side: number, color: string, accent: string) {
    const k = 1 - t
    const s: { opacity: string; filter: string; transform: string; color?: string } = {
        opacity: "1",
        filter: "none",
        transform: "none",
    }
    const b = blurPx * k
    s.filter = b > 0.05 ? "blur(" + b.toFixed(2) + "px)" : "none"
    if (effect === "rise") {
        s.opacity = (0.12 + 0.88 * t).toFixed(3)
        s.transform = k > 0.001 ? "translateY(" + (0.45 * k).toFixed(3) + "em)" : "none"
    } else if (effect === "fold") {
        s.opacity = (0.1 + 0.9 * t).toFixed(3)
        s.transform = k > 0.001 ? "perspective(400px) rotateX(" + (78 * k).toFixed(2) + "deg)" : "none"
    } else if (effect === "wash") {
        s.opacity = (0.3 + 0.7 * t).toFixed(3)
        s.filter = b > 0.05 ? "blur(" + (b * 0.8).toFixed(2) + "px)" : "none"
        s.color = k > 0.001 ? "color-mix(in srgb, " + accent + " " + (k * 100).toFixed(1) + "%, " + color + ")" : color
    } else if (effect === "zoom") {
        s.opacity = t.toFixed(3)
        s.transform = k > 0.001 ? "scale(" + (1 + 0.6 * k).toFixed(3) + ")" : "none"
    } else {
        s.opacity = (0.08 + 0.92 * t).toFixed(3)
        s.transform = k > 0.001 ? "translateX(" + (side * 0.6 * k).toFixed(3) + "em)" : "none"
    }
    return s
}

/**
 * Blur Scroll Text
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 900
 */
export default function BlurScrollText(props: Props) {
    const {
        text = "Every great ride starts in a blur. The road is noise, the wind is noise, and then one steady turn of the pedal brings the whole world into focus.",
        effect = "rise",
        font = {},
        color = "#F2F2F2",
        accent = "#4F7CFF",
        align = "left",
        blur = 10,
        mode = "scroll",
        start = 90,
        end = 40,
        wave = 35,
        smoothing = 60,
        duration = 1.6,
        replay = false,
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = !!useReducedMotion()
    const still = isStatic || reduceMotion

    const lines = useMemo(() => splitText(text), [text])
    const byLetter = BY_LETTER[effect] || false

    // Count the pieces and work out the order they clear in.
    const plain = lines.map((ws) => ws.map((w) => w.text).join(" ")).join(" ")
    let count = 0
    lines.forEach((ws) => ws.forEach((w) => (count += byLetter ? w.letters.length : 1)))
    const total = Math.max(1, count)
    const mid = (total - 1) / 2
    const maxDist = Math.max(1, mid)
    // Centre Bloom clears from the middle outwards; the others read left to right.
    const orderOf = (i: number) => (effect === "bloom" ? Math.abs(i - mid) / maxDist : total > 1 ? i / (total - 1) : 0)
    const sideOf = (i: number) => (i < mid ? -1 : i > mid ? 1 : 0)

    const rootRef = useRef<HTMLDivElement>(null)
    const piecesRef = useRef<HTMLElement[]>([])
    const shownRef = useRef(still ? 1 : 0) // progress drawn right now
    const targetRef = useRef(still ? 1 : 0) // progress we are heading to
    const lastRef = useRef<string[]>([])
    const rafRef = useRef(0)
    const lastTimeRef = useRef(0)

    const settings = { effect, blur: Math.max(0, blur), color, accent, wave, total }
    const settingsRef = useRef(settings)
    settingsRef.current = settings

    // Draws every piece for progress p. A wave runs through the pieces:
    // each one clears inside its own slice of the scroll.
    const draw = (p: number) => {
        const st = settingsRef.current
        const W = clamp(st.wave / 100, 0.04, 1)
        const pieces = piecesRef.current
        for (let i = 0; i < pieces.length; i++) {
            const el = pieces[i]
            const o = orderOfRef.current(i)
            const t = smoother(clamp((p - o * (1 - W)) / W, 0, 1))
            const key = t.toFixed(3)
            if (lastRef.current[i] === key) continue
            lastRef.current[i] = key
            const s = pieceStyle(st.effect, t, st.blur, sideOfRef.current(i), st.color, st.accent)
            el.style.opacity = s.opacity
            el.style.filter = s.filter
            el.style.transform = s.transform
            if (st.effect === "wash") el.style.color = s.color || ""
            else if (el.style.color) el.style.color = ""
        }
    }
    const orderOfRef = useRef(orderOf)
    orderOfRef.current = orderOf
    const sideOfRef = useRef(sideOf)
    sideOfRef.current = sideOf

    // Where the scroll says we should be: 0 when the top of the text reaches
    // the Start line, 1 when its bottom reaches the End line.
    const measure = () => {
        const el = rootRef.current
        if (!el || typeof window === "undefined") return 1
        const r = el.getBoundingClientRect()
        const vh = window.innerHeight || 800
        const a = (clamp(start, 0, 100) / 100) * vh
        const b = (clamp(end, 0, 100) / 100) * vh
        const span = Math.max(1, a - b + r.height)
        return clamp((a - r.top) / span, 0, 1)
    }
    const measureRef = useRef(measure)
    measureRef.current = measure

    // One frame loop. In scroll mode the drawn progress eases towards the
    // scroll position (smoothing), so the wave glides instead of jumping.
    const tick = (now: number) => {
        rafRef.current = 0
        const dt = Math.min(64, now - (lastTimeRef.current || now))
        lastTimeRef.current = now
        const target = targetRef.current
        let shown = shownRef.current
        const sm = clamp(smoothing, 0, 95) / 100
        if (sm <= 0.001) shown = target
        else shown += (target - shown) * (1 - Math.pow(0.5 + 0.47 * sm, dt / 16.7))
        if (Math.abs(target - shown) < 0.0005) shown = target
        shownRef.current = shown
        draw(shown)
        if (shown !== target) loop()
        else lastTimeRef.current = 0
    }
    const tickRef = useRef(tick)
    tickRef.current = tick
    const loop = () => {
        if (!rafRef.current) rafRef.current = requestAnimationFrame((t) => tickRef.current(t))
    }

    // Collect the piece elements after each render and redraw them.
    useEffect(() => {
        const root = rootRef.current
        if (!root) return
        piecesRef.current = Array.from(root.querySelectorAll<HTMLElement>("[data-piece]"))
        lastRef.current = []
        draw(still ? 1 : shownRef.current)
    })

    // Scroll mode: follow the page scroll.
    useEffect(() => {
        if (still || mode !== "scroll" || typeof window === "undefined") return
        const onScroll = () => {
            targetRef.current = measureRef.current()
            loop()
        }
        onScroll()
        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("resize", onScroll)
        return () => {
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("resize", onScroll)
            cancelAnimationFrame(rafRef.current)
            rafRef.current = 0
        }
    }, [still, mode, start, end])

    // Play-once mode: run the wave over "Duration" when the text comes into
    // view (again each time with Replay on).
    useEffect(() => {
        if (still || mode !== "once" || typeof window === "undefined") return
        const el = rootRef.current
        if (!el) return
        let raf = 0
        let t0 = 0
        let playing = false
        const run = (now: number) => {
            if (!t0) t0 = now
            const p = clamp((now - t0) / (Math.max(0.2, duration) * 1000), 0, 1)
            shownRef.current = p
            targetRef.current = p
            draw(p)
            if (p < 1) raf = requestAnimationFrame(run)
            else playing = false
        }
        const show = (visible: boolean) => {
            if (visible && !playing && shownRef.current < 1) {
                playing = true
                t0 = 0
                raf = requestAnimationFrame(run)
            } else if (!visible && replay) {
                cancelAnimationFrame(raf)
                playing = false
                shownRef.current = 0
                targetRef.current = 0
                draw(0)
            }
        }
        if (typeof IntersectionObserver === "undefined") {
            show(true)
            return
        }
        const io = new IntersectionObserver((entries) => show(entries[entries.length - 1].isIntersecting), {
            threshold: 0.35,
        })
        io.observe(el)
        return () => {
            io.disconnect()
            cancelAnimationFrame(raf)
        }
    }, [still, mode, duration, replay])

    // Switching modes or settings: start from the right place.
    useEffect(() => {
        if (still) {
            shownRef.current = 1
            targetRef.current = 1
        } else if (mode === "once") {
            shownRef.current = 0
            targetRef.current = 0
        }
        lastRef.current = []
        draw(shownRef.current)
    }, [still, mode, effect])

    // ---------- Render ----------
    // The first render already shows the start state, so nothing flashes
    // sharp before the script runs. On the Framer canvas it shows sharp.
    const p0 = still ? 1 : shownRef.current
    const W0 = clamp(wave / 100, 0.04, 1)
    let idx = 0
    const piece = (content: string, key: string) => {
        const i = idx++
        const t = smoother(clamp((p0 - orderOf(i) * (1 - W0)) / W0, 0, 1))
        const s = pieceStyle(effect, t, Math.max(0, blur), sideOf(i), color, accent)
        return (
            <span
                key={key}
                data-piece=""
                style={{
                    display: "inline-block",
                    opacity: Number(s.opacity),
                    filter: s.filter,
                    transform: s.transform,
                    color: effect === "wash" ? s.color : undefined,
                    transformOrigin: effect === "fold" ? "50% 100%" : "50% 50%",
                    whiteSpace: "pre",
                }}
            >
                {content}
            </span>
        )
    }

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                width: 900,
                ...style,
                height: "auto",
                color,
                fontSize: 48,
                lineHeight: "1.2em",
                letterSpacing: "-0.02em",
                fontWeight: 500,
                ...font,
                textAlign: align,
                margin: 0,
            }}
        >
            {/* Screen readers get the plain sentence once. */}
            <span
                style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                    whiteSpace: "nowrap",
                }}
            >
                {plain}
            </span>
            <span aria-hidden="true" style={{ display: "block" }}>
                {lines.map((ws, li) => (
                    <span key={li} style={{ display: "block" }}>
                        {ws.map((w, wi) => (
                            <React.Fragment key={wi}>
                                {byLetter ? (
                                    <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
                                        {w.letters.map((ch, ci) => piece(ch, li + "-" + wi + "-" + ci))}
                                    </span>
                                ) : (
                                    piece(w.text, li + "-" + wi)
                                )}
                                {wi < ws.length - 1 ? " " : null}
                            </React.Fragment>
                        ))}
                        {ws.length === 0 ? " " : null}
                    </span>
                ))}
            </span>
        </div>
    )
}

addPropertyControls(BlurScrollText, {
    text: {
        type: ControlType.String,
        title: "Text",
        displayTextArea: true,
        defaultValue:
            "Every great ride starts in a blur. The road is noise, the wind is noise, and then one steady turn of the pedal brings the whole world into focus.",
    },
    effect: {
        type: ControlType.Enum,
        title: "Effect",
        options: ["rise", "fold", "wash", "zoom", "bloom"],
        optionTitles: ["Focus Rise", "Fold Up", "Colour Wash", "Zoom Focus", "Centre Bloom"],
        defaultValue: "rise",
    },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 48, lineHeight: "1.2em", letterSpacing: "-0.02em" },
    },
    color: {
        type: ControlType.Color,
        title: "Color",
        defaultValue: "#F2F2F2",
    },
    accent: {
        type: ControlType.Color,
        title: "Wash Color",
        description: "The colour letters start from in Colour Wash.",
        defaultValue: "#4F7CFF",
        hidden: (p: Props) => p.effect !== "wash",
    },
    blur: {
        type: ControlType.Number,
        title: "Blur",
        defaultValue: 10,
        min: 0,
        max: 40,
        step: 1,
        unit: "px",
    },
    wave: {
        type: ControlType.Number,
        title: "Wave Width",
        description: "How many pieces clear at the same time. Small = one by one, large = all together.",
        defaultValue: 35,
        min: 4,
        max: 100,
        step: 1,
        unit: "%",
    },
    mode: {
        type: ControlType.Enum,
        title: "Trigger",
        options: ["scroll", "once"],
        optionTitles: ["Follow Scroll", "Play Once"],
        displaySegmentedControl: true,
        defaultValue: "scroll",
    },
    start: {
        type: ControlType.Number,
        title: "Start",
        description: "Starts when the top of the text reaches this point of the screen (100 = bottom).",
        defaultValue: 90,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
        hidden: (p: Props) => p.mode !== "scroll",
    },
    end: {
        type: ControlType.Number,
        title: "End",
        description: "Fully sharp when the bottom of the text reaches this point (0 = top).",
        defaultValue: 40,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
        hidden: (p: Props) => p.mode !== "scroll",
    },
    smoothing: {
        type: ControlType.Number,
        title: "Smoothing",
        description: "How softly the wave glides after the scroll. 0 = locked to the scroll.",
        defaultValue: 60,
        min: 0,
        max: 95,
        step: 1,
        unit: "%",
        hidden: (p: Props) => p.mode !== "scroll",
    },
    duration: {
        type: ControlType.Number,
        title: "Duration",
        defaultValue: 1.6,
        min: 0.2,
        max: 8,
        step: 0.1,
        unit: "s",
        hidden: (p: Props) => p.mode !== "once",
    },
    replay: {
        type: ControlType.Boolean,
        title: "Replay",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
        hidden: (p: Props) => p.mode !== "once",
    },
    align: {
        type: ControlType.Enum,
        title: "Align",
        options: ["left", "center", "right"],
        optionTitles: ["Left", "Center", "Right"],
        displaySegmentedControl: true,
        defaultValue: "left",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
