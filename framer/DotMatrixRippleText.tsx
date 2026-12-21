/**
 * Dot Matrix Ripple Text by Cycloto (https://cycloto.com)
 *
 * Big headline text drawn as a grid of tiny dots. Move the mouse over it
 * and the dots are pushed out of the way, opening a hole that follows the
 * cursor. The pushed dots light up in shifting colours and stretch into
 * short streaks, then spring back into place when the cursor moves on.
 *
 * - Any font from the Framer font picker (Font control).
 * - Fully responsive: "Fit Width" scales the text to fill the frame, and
 *   the dot grid is worked out from the font size, so it looks the same
 *   on desktop, tablet and phone. Height follows the text (auto height).
 * - Touch screens: auto-play path and/or finger drag (Touch Devices).
 * - Pauses when off-screen, respects reduced motion, and the real text is
 *   kept for screen readers.
 */
import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

type FontValue = {
    fontFamily?: string
    fontWeight?: number | string
    fontStyle?: string
    fontSize?: number | string
    letterSpacing?: number | string
    lineHeight?: number | string
}

interface Props {
    text: string
    font: FontValue
    uppercase: boolean
    align: "left" | "center" | "right"
    sizing: "fit" | "fixed"
    lineBreaks: boolean
    dotColor: string
    background: string
    density: number
    dotSize: number
    dotShape: "square" | "round"
    radius: number
    holeSize: number
    streaks: number
    smoothness: number
    bounce: number
    colorMode: "rainbow" | "custom"
    colors: string[]
    colorSpeed: number
    touch: "auto" | "finger" | "off"
    phoneScale: number
    style?: React.CSSProperties
}

type RGBA = [number, number, number, number]

type Layout = {
    w: number // text block width (CSS px)
    h: number // text block height (CSS px)
    m: number // margin around the block where pushed dots may travel
    step: number // dot grid spacing
    dot: number // dot size
    radius: number // effect radius in px
    n: number // number of dots
    rest: Float32Array // x, y per dot
}

const DEFAULT_TEXT = "MOTION IS\nTHE MESSAGE.\nEVERY DOT\nREACTS."
const DEFAULT_COLORS = ["#7CFF6B", "#2FD4FF", "#8A5CFF", "#FF4FD8"]
const FALLBACK_FAMILY = "Inter, system-ui, -apple-system, Helvetica, Arial, sans-serif"

/* ---------- small helpers ---------- */

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)

function num(v: unknown, fallback: number): number {
    const n = typeof v === "number" ? v : parseFloat(String(v))
    return Number.isFinite(n) ? n : fallback
}

// Framer colour tokens look like var(--token-id, rgb(1, 2, 3)); canvas
// cannot read CSS variables, so use the fallback colour inside.
function stripVar(c: string): string {
    const s = String(c || "").trim()
    if (s.startsWith("var(")) {
        const i = s.indexOf(",")
        if (i > -1) return s.slice(i + 1, s.lastIndexOf(")")).trim()
    }
    return s
}

let colorCtx: CanvasRenderingContext2D | null = null
const colorCache = new Map<string, RGBA>()
function parseColor(c: string, fallback: RGBA): RGBA {
    const key = stripVar(c)
    if (!key) return fallback
    const hit = colorCache.get(key)
    if (hit) return hit
    if (typeof document === "undefined") return fallback
    if (!colorCtx) {
        const cv = document.createElement("canvas")
        cv.width = cv.height = 1
        colorCtx = cv.getContext("2d", { willReadFrequently: true })
    }
    if (!colorCtx) return fallback
    colorCtx.clearRect(0, 0, 1, 1)
    colorCtx.fillStyle = "#000"
    colorCtx.fillStyle = key
    colorCtx.fillRect(0, 0, 1, 1)
    const d = colorCtx.getImageData(0, 0, 1, 1).data
    const out: RGBA = [d[0], d[1], d[2], d[3] / 255]
    colorCache.set(key, out)
    return out
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    h = ((h % 360) + 360) % 360
    const c = (1 - Math.abs(2 * l - 1)) * s
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = l - c / 2
    let r = 0, g = 0, b = 0
    if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c } else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c } else if (h < 300) { r = x; b = c } else { r = c; b = x }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

function fontString(f: FontValue, size: number): string {
    const fam = f.fontFamily ? f.fontFamily + ", " + FALLBACK_FAMILY : FALLBACK_FAMILY
    const weight = f.fontWeight || (f.fontFamily ? 400 : 800)
    const style = f.fontStyle || "normal"
    return style + " " + weight + " " + size + "px " + fam
}

// "1em", "120%", 1.1, "96px" -> multiple of the font size
function lineHeightRatio(v: unknown, fs: number): number {
    if (v === undefined || v === null || v === "") return 1
    const s = String(v).trim()
    const n = parseFloat(s)
    if (!Number.isFinite(n)) return 1
    if (s.endsWith("px")) return n / fs
    if (s.endsWith("%")) return n / 100
    return n
}

// "-0.02em", "2px", 2 -> px at a given font size
function letterSpacingPx(v: unknown, fs: number): number {
    if (v === undefined || v === null || v === "") return 0
    const s = String(v).trim()
    const n = parseFloat(s)
    if (!Number.isFinite(n)) return 0
    if (s.endsWith("em")) return n * fs
    return n
}

/* ---------- text -> dots ---------- */

function buildLayout(width: number, p: Props, isPhone: boolean): Layout | null {
    if (typeof document === "undefined" || width < 10) return null
    const f = p.font || {}
    let raw = String(p.text ?? "").replace(/\r/g, "")
    if (p.uppercase) raw = raw.toUpperCase()
    const paragraphs = raw.split("\n")

    const meas = document.createElement("canvas").getContext("2d")
    if (!meas) return null
    const setFont = (size: number) => {
        meas.font = fontString(f, size)
        if ("letterSpacing" in meas) (meas as any).letterSpacing = letterSpacingPx(f.letterSpacing, size) + "px"
    }
    const measure = (s: string) => meas.measureText(s).width

    let fs: number
    let lines: string[]
    if (p.sizing === "fit") {
        // Keep the line breaks as typed; scale so the widest line fills the width.
        lines = paragraphs
        setFont(100)
        let widest = 1
        for (const l of lines) widest = Math.max(widest, measure(l))
        fs = (100 * width) / widest
    } else {
        // Fixed font size; words flow to fill each line like a normal text
        // box. With Line Breaks on, the Enter breaks in the text are kept too.
        if (!p.lineBreaks) paragraphs.splice(0, paragraphs.length, raw.replace(/\s*\n+\s*/g, " ").trim())
        fs = num(f.fontSize, 96) * (isPhone ? clamp(num(p.phoneScale, 60), 10, 200) / 100 : 1)
        setFont(fs)
        // A single word wider than the frame shrinks the font to fit.
        let longest = 1
        for (const para of paragraphs) for (const w of para.split(/\s+/)) longest = Math.max(longest, measure(w))
        if (longest > width) {
            fs *= width / longest
            setFont(fs)
        }
        lines = []
        for (const para of paragraphs) {
            const words = para.split(/\s+/).filter(Boolean)
            if (!words.length) { lines.push(""); continue }
            let cur = words[0]
            for (let i = 1; i < words.length; i++) {
                const t = cur + " " + words[i]
                if (measure(t) <= width) cur = t
                else { lines.push(cur); cur = words[i] }
            }
            lines.push(cur)
        }
    }
    fs = Math.max(4, fs)
    const lh = fs * lineHeightRatio(f.lineHeight, fs)
    const h = Math.max(1, Math.ceil(lines.length * lh))
    const radius = Math.max(8, num(p.radius, 150) * (isPhone ? clamp(num(p.phoneScale, 60), 10, 200) / 100 : 1))
    const m = Math.ceil(radius * 1.1)

    // Dot grid spacing comes from the font size so the look stays the same at any width.
    let step = Math.max(2.5, fs / clamp(num(p.density, 22), 4, 60))
    const pad = Math.ceil(fs * 0.35)
    const ow = Math.ceil(width + pad * 2)
    const oh = Math.ceil(h + pad * 2)
    // Keep the dot count sane on huge frames.
    while ((ow * oh) / (step * step) > 220000) step *= 1.25

    // Draw the text once, then sample its pixels on the grid.
    const off = document.createElement("canvas")
    const sc = Math.min(1, 4000 / Math.max(ow, oh))
    off.width = Math.max(1, Math.ceil(ow * sc))
    off.height = Math.max(1, Math.ceil(oh * sc))
    const octx = off.getContext("2d", { willReadFrequently: true })
    if (!octx) return null
    octx.scale(sc, sc)
    octx.font = fontString(f, fs)
    if ("letterSpacing" in octx) (octx as any).letterSpacing = letterSpacingPx(f.letterSpacing, fs) + "px"
    octx.fillStyle = "#fff"
    octx.textBaseline = "alphabetic"
    const capBox = octx.measureText("H")
    const cap = capBox.actualBoundingBoxAscent || fs * 0.7
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const lw = octx.measureText(line).width
        let x = pad
        if (p.align === "center") x = pad + (width - lw) / 2
        else if (p.align === "right") x = pad + width - lw
        // Centre the capital letters inside each line box.
        const y = pad + i * lh + lh / 2 + cap / 2
        octx.fillText(line, x, y)
    }
    const img = octx.getImageData(0, 0, off.width, off.height).data

    const pts: number[] = []
    const x0 = ((width % step) + step) / 2 - step / 2
    const y0 = ((h % step) + step) / 2 - step / 2
    const startX = x0 - Math.ceil(pad / step) * step
    const startY = y0 - Math.ceil(pad / step) * step
    for (let y = startY; y < h + pad; y += step) {
        const py = Math.floor((y + pad) * sc)
        if (py < 0 || py >= off.height) continue
        for (let x = startX; x < width + pad; x += step) {
            const px = Math.floor((x + pad) * sc)
            if (px < 0 || px >= off.width) continue
            if (img[(py * off.width + px) * 4 + 3] > 110) pts.push(x, y)
        }
    }
    return {
        w: width,
        h,
        m,
        step,
        dot: Math.max(0.6, step * clamp(num(p.dotSize, 55), 5, 100) / 100),
        radius,
        n: pts.length / 2,
        rest: new Float32Array(pts),
    }
}

/**
 * Dot Matrix Ripple Text by Cycloto (https://cycloto.com)
 *
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight auto
 *
 * @framerDisableUnlink
 */
export default function DotMatrixRippleText(props: Props) {
    const {
        text = DEFAULT_TEXT,
        font = {},
        uppercase = true,
        align = "center",
        sizing = "fit",
        dotColor = "rgba(255, 255, 255, 0.22)",
        background = "#0A0A0A",
        density = 22,
        dotSize = 55,
        dotShape = "square",
        radius = 150,
        phoneScale = 60,
        style,
    } = props
    const isStatic = useIsStaticRenderer()

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [box, setBox] = useState({ w: 0, h: 0 })
    const [blockH, setBlockH] = useState(0)
    const [fontTick, setFontTick] = useState(0)

    // Latest props for the animation loop (read every frame).
    const propsRef = useRef<Props>(props)
    propsRef.current = { ...props, text, font, uppercase, align, sizing, dotColor, density, dotSize, dotShape, radius, phoneScale } as Props

    // Shared state between the layout effect and the animation engine.
    const eng = useRef({
        layout: null as Layout | null,
        off: null as Float32Array | null, // offset x, y
        vel: null as Float32Array | null, // velocity x, y
        cache: null as HTMLCanvasElement | null,
        dpr: 1,
        top: 0,
        wake: () => {},
        draw: () => {},
    })

    // Measure the frame.
    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const read = () => {
            const r = el.getBoundingClientRect()
            const w = Math.round(el.clientWidth || r.width)
            const h = Math.round(el.clientHeight || r.height)
            setBox((b) => (b.w === w && b.h === h ? b : { w, h }))
        }
        read()
        if (typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(read)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    // Re-draw when the chosen font finishes loading.
    const fontKey = fontString(font, 100)
    useEffect(() => {
        if (typeof document === "undefined" || !(document as any).fonts) return
        let alive = true
        const bump = () => alive && setFontTick((t) => t + 1)
        const fonts = (document as any).fonts
        fonts.load(fontKey).then(bump, bump)
        fonts.ready.then(bump, bump)
        fonts.addEventListener?.("loadingdone", bump)
        return () => {
            alive = false
            fonts.removeEventListener?.("loadingdone", bump)
        }
    }, [fontKey])

    // Build the dot layout whenever size, text or look changes.
    const isPhone = typeof window !== "undefined" && window.innerWidth < 810
    const layoutKey = [box.w, text, props.lineBreaks, fontKey, font.letterSpacing, font.lineHeight, font.fontSize, uppercase, align, sizing, density, dotSize, radius, phoneScale, isPhone, fontTick].join("|")
    useEffect(() => {
        const L = buildLayout(box.w, propsRef.current, isPhone)
        const e = eng.current
        e.layout = L
        if (!L) return
        setBlockH(L.h)
        e.off = new Float32Array(L.n * 2)
        e.vel = new Float32Array(L.n * 2)
        const cv = canvasRef.current
        if (!cv) return
        const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1)
        e.dpr = dpr
        const cw = L.w + L.m * 2
        const ch = L.h + L.m * 2
        cv.width = Math.ceil(cw * dpr)
        cv.height = Math.ceil(ch * dpr)
        cv.style.width = cw + "px"
        cv.style.height = ch + "px"
        cv.style.left = -L.m + "px"
        // Centre vertically when the frame is taller than the text.
        e.top = Math.max(0, (box.h - L.h) / 2)
        cv.style.top = e.top - L.m + "px"
        // Cache the resting dots once; each frame only redraws moving dots.
        const cache = e.cache || document.createElement("canvas")
        cache.width = cv.width
        cache.height = cv.height
        const c = cache.getContext("2d")
        if (c) {
            c.setTransform(dpr, 0, 0, dpr, L.m * dpr, L.m * dpr)
            c.clearRect(-L.m, -L.m, cw, ch)
            c.fillStyle = stripVar(dotColor) || "rgba(255,255,255,0.22)"
            const s = L.dot
            const r = s / 2
            c.beginPath()
            for (let i = 0; i < L.n; i++) {
                const x = L.rest[i * 2], y = L.rest[i * 2 + 1]
                if (dotShape === "round") { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2) }
                else c.rect(x - r, y - r, s, s)
            }
            c.fill()
        }
        e.cache = cache
        e.draw()
        e.wake()
    }, [layoutKey, box.h, dotColor, dotShape])

    // Animation engine: pointer / touch input, spring physics and drawing.
    useEffect(() => {
        const cv = canvasRef.current
        const root = rootRef.current
        if (!cv || !root) return
        const ctx = cv.getContext("2d")
        if (!ctx) return
        const e = eng.current

        const reduce = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
        const hoverQ = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null

        let raf = 0
        let last = 0
        let visible = true
        let active = false // pointer/finger is over the text
        let presence = 0 // 0..1, eases the hole in and out
        let tx = 0, ty = 0 // raw target (block coords)
        let cx = 0, cy = 0 // smoothed cursor
        let clientX = -1e5, clientY = -1e5, hasPointer = false
        let lastTouch = -1e9
        let settled = true
        const t0 = performance.now()

        const touchMode = () => propsRef.current.touch || "auto"
        const canHover = () => !!hoverQ?.matches
        const autoOn = () => !isStatic && !reduce?.matches && !canHover() && touchMode() === "auto"

        // Convert a client point to block coordinates and decide if it is close enough.
        const aim = (x: number, y: number) => {
            const L = e.layout
            if (!L) return
            const r = root.getBoundingClientRect()
            tx = x - r.left
            ty = y - r.top - e.top
            const pad = L.radius * 0.5
            const inside = tx > -pad && tx < L.w + pad && ty > -pad && ty < L.h + pad
            if (inside && !active && presence < 0.05) { cx = tx; cy = ty }
            active = inside
        }

        const onPointerMove = (ev: PointerEvent) => {
            if (ev.pointerType === "touch") return
            hasPointer = true
            clientX = ev.clientX
            clientY = ev.clientY
            if (reduce?.matches || isStatic) return
            aim(clientX, clientY)
            wake()
        }
        const onLeave = (ev: MouseEvent) => {
            if (!ev.relatedTarget) { hasPointer = false; active = false; wake() }
        }
        const onScroll = () => {
            if (hasPointer && !reduce?.matches) { aim(clientX, clientY); wake() }
        }
        const onTouch = (ev: TouchEvent) => {
            const mode = touchMode()
            if (mode === "off" || reduce?.matches || isStatic) return
            const t = ev.touches[0]
            if (!t) return
            lastTouch = performance.now()
            aim(t.clientX, t.clientY)
            wake()
        }
        const onTouchEnd = () => {
            lastTouch = performance.now()
            active = false
            wake()
        }

        // Colours
        const colourAt = (u: number, out: number[]) => {
            const p = propsRef.current
            if (p.colorMode === "custom") {
                const list = (p.colors && p.colors.length ? p.colors : DEFAULT_COLORS).map((c) => parseColor(c, [255, 255, 255, 1]))
                const n = list.length
                const f = ((u % 1) + 1) % 1 * n
                const i = Math.floor(f)
                const k = f - i
                const a = list[i % n], b = list[(i + 1) % n]
                out[0] = a[0] + (b[0] - a[0]) * k
                out[1] = a[1] + (b[1] - a[1]) * k
                out[2] = a[2] + (b[2] - a[2]) * k
            } else {
                const c = hslToRgb(u * 360, 0.88, 0.6)
                out[0] = c[0]; out[1] = c[1]; out[2] = c[2]
            }
        }
        const tmp = [0, 0, 0]

        const draw = () => {
            const L = e.layout
            const cache = e.cache
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.clearRect(0, 0, cv.width, cv.height)
            if (!L || !cache) return
            ctx.drawImage(cache, 0, 0)
            const off = e.off, vel = e.vel
            if (!off || !vel || settled) return
            const p = propsRef.current
            const dpr = e.dpr
            ctx.setTransform(dpr, 0, 0, dpr, L.m * dpr, L.m * dpr)
            const s = L.dot
            const half = L.step / 2
            const rest = L.rest
            const R0 = L.radius
            // 1) clear the resting copy of every moving dot
            for (let i = 0; i < L.n; i++) {
                const ox = off[i * 2], oy = off[i * 2 + 1]
                if (ox * ox + oy * oy > 0.12) ctx.clearRect(rest[i * 2] - half, rest[i * 2 + 1] - half, L.step, L.step)
            }
            // 2) draw moving dots as coloured streaks
            const base = parseColor(p.dotColor || "rgba(255,255,255,0.22)", [255, 255, 255, 0.22])
            const time = (performance.now() - t0) / 1000
            const speed = num(p.colorSpeed, 1)
            const streak = clamp(num(p.streaks, 60), 0, 100) / 100
            const round = p.dotShape === "round"
            ctx.lineWidth = s
            ctx.lineCap = round ? "round" : "butt"
            const maxLen = L.step * 12
            for (let i = 0; i < L.n; i++) {
                const ox = off[i * 2], oy = off[i * 2 + 1]
                const m2 = ox * ox + oy * oy
                if (m2 <= 0.12) continue
                const m = Math.sqrt(m2)
                const rx = rest[i * 2], ry = rest[i * 2 + 1]
                const x = rx + ox, y = ry + oy
                // colour strength grows with how far the dot was pushed
                const a = clamp(m / (R0 * 0.05), 0, 1)
                const u = time * speed * 0.18 + ((ry - cy) / R0) * 0.28 + ((rx - cx) / R0) * 0.06
                colourAt(u, tmp)
                const r = base[0] + (tmp[0] - base[0]) * a
                const g = base[1] + (tmp[1] - base[1]) * a
                const b = base[2] + (tmp[2] - base[2]) * a
                const al = base[3] + (1 - base[3]) * a
                const col = "rgba(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + "," + al.toFixed(3) + ")"
                // streak points back toward the dot's resting place
                const vx = vel[i * 2], vy = vel[i * 2 + 1]
                const len = Math.min(maxLen, streak * (m * 0.95 + Math.sqrt(vx * vx + vy * vy) * 0.03))
                if (len < 0.6) {
                    ctx.fillStyle = col
                    if (round) { ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2); ctx.fill() }
                    else ctx.fillRect(x - s / 2, y - s / 2, s, s)
                } else {
                    const ux = ox / m, uy = oy / m
                    ctx.strokeStyle = col
                    ctx.beginPath()
                    ctx.moveTo(x + (round ? 0 : ux * s * 0.5), y + (round ? 0 : uy * s * 0.5))
                    ctx.lineTo(x - ux * len, y - uy * len)
                    ctx.stroke()
                }
            }
        }

        const step = (now: number) => {
            raf = 0
            const L = e.layout
            const off = e.off, vel = e.vel
            if (!L || !off || !vel) return
            let dt = last ? (now - last) / 1000 : 1 / 60
            last = now
            dt = clamp(dt, 0.001, 1 / 30)
            const p = propsRef.current

            // Touch devices without a finger on screen: glide along an auto path.
            if (autoOn() && now - lastTouch > 1800) {
                const t = (now - t0) / 1000
                tx = L.w * (0.5 + 0.4 * Math.sin(t * 0.55))
                ty = L.h * (0.5 + 0.38 * Math.sin(t * 0.83 + 1.2))
                if (!active && presence < 0.05) { cx = tx; cy = ty }
                active = true
            }

            // Smooth cursor follow and hole fade in / out.
            const sm = clamp(num(p.smoothness, 50), 0, 100) / 100
            const follow = 1 - Math.exp(-dt * (4 + (1 - sm) * 28))
            cx += (tx - cx) * follow
            cy += (ty - cy) * follow
            presence += ((active ? 1 : 0) - presence) * (1 - Math.exp(-dt * (active ? 7 : 4)))
            if (!active && presence < 0.002) presence = 0

            const R = L.radius * presence
            const R2 = R * R
            const hole = clamp(num(p.holeSize, 70), 0, 100) / 100
            const bounce = clamp(num(p.bounce, 35), 0, 100) / 100
            const K = 190
            const D = 2 * Math.sqrt(K) * (1 - bounce * 0.8)
            const rest = L.rest
            const reach = R * 1.02
            let moving = false
            // two sub-steps keep the springs stable at low frame rates
            const subs = dt > 1 / 50 ? 2 : 1
            const h = dt / subs
            for (let i = 0; i < L.n; i++) {
                const j = i * 2
                let ox = off[j], oy = off[j + 1]
                let vx = vel[j], vy = vel[j + 1]
                const rx = rest[j], ry = rest[j + 1]
                const dx = rx - cx, dy = ry - cy
                if (R <= 0 || dx > reach || dx < -reach || dy > reach || dy < -reach) {
                    if (ox === 0 && oy === 0 && vx === 0 && vy === 0) continue
                }
                let gx = 0, gy = 0
                const d2 = dx * dx + dy * dy
                if (R > 0 && d2 < R2) {
                    const d = Math.sqrt(d2)
                    const f = 1 - d / R
                    const push = R * hole * f * f * f
                    let ux: number, uy: number
                    if (d > 0.001) { ux = dx / d; uy = dy / d } else { const a = i * 2.39996; ux = Math.cos(a); uy = Math.sin(a) }
                    gx = ux * push
                    gy = uy * push
                }
                for (let s = 0; s < subs; s++) {
                    vx += ((gx - ox) * K - vx * D) * h
                    vy += ((gy - oy) * K - vy * D) * h
                    ox += vx * h
                    oy += vy * h
                }
                if (gx === 0 && gy === 0 && ox * ox + oy * oy < 0.0025 && vx * vx + vy * vy < 0.01) {
                    ox = oy = vx = vy = 0
                } else moving = true
                off[j] = ox; off[j + 1] = oy; vel[j] = vx; vel[j + 1] = vy
            }
            settled = !moving
            draw()
            const keepGoing = visible && (moving || presence > 0 || autoOn())
            if (keepGoing) raf = requestAnimationFrame(step)
            else last = 0
        }

        const wake = () => {
            if (raf || !visible || isStatic) return
            last = 0
            settled = false
            raf = requestAnimationFrame(step)
        }
        e.wake = wake
        e.draw = draw

        draw()
        if (isStatic) return () => { e.wake = () => {}; e.draw = () => {} }

        let io: IntersectionObserver | null = null
        if (typeof IntersectionObserver !== "undefined") {
            io = new IntersectionObserver((entries) => {
                visible = entries.some((x) => x.isIntersecting)
                if (visible) wake()
                else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0 }
            })
            io.observe(root)
        }
        const onReduce = () => {
            if (reduce?.matches) { active = false; presence = 0; const o = e.off, v = e.vel; o && o.fill(0); v && v.fill(0); settled = true; draw() }
            else wake()
        }

        window.addEventListener("pointermove", onPointerMove, { passive: true })
        document.addEventListener("mouseout", onLeave)
        window.addEventListener("scroll", onScroll, { passive: true, capture: true })
        window.addEventListener("touchstart", onTouch, { passive: true })
        window.addEventListener("touchmove", onTouch, { passive: true })
        window.addEventListener("touchend", onTouchEnd, { passive: true })
        window.addEventListener("touchcancel", onTouchEnd, { passive: true })
        reduce?.addEventListener?.("change", onReduce)
        hoverQ?.addEventListener?.("change", wake)
        wake()

        return () => {
            if (raf) cancelAnimationFrame(raf)
            io?.disconnect()
            window.removeEventListener("pointermove", onPointerMove)
            document.removeEventListener("mouseout", onLeave)
            window.removeEventListener("scroll", onScroll, { capture: true } as any)
            window.removeEventListener("touchstart", onTouch)
            window.removeEventListener("touchmove", onTouch)
            window.removeEventListener("touchend", onTouchEnd)
            window.removeEventListener("touchcancel", onTouchEnd)
            reduce?.removeEventListener?.("change", onReduce)
            hoverQ?.removeEventListener?.("change", wake)
            e.wake = () => {}
            e.draw = () => {}
        }
    }, [isStatic])

    // Touch-mode changes may need the auto path to start.
    useEffect(() => {
        eng.current.wake()
    }, [props.touch])

    const minH = blockH || Math.max(60, Math.round((box.w || 600) * 0.4))
    return (
        <div
            ref={rootRef}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                minHeight: minH,
                background: background,
                overflow: "visible",
            }}
        >
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                style={{ position: "absolute", left: 0, top: 0, display: "block", pointerEvents: "none" }}
            />
            {/* The real words, for screen readers and search engines. */}
            <p
                style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    margin: -1,
                    padding: 0,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                    whiteSpace: "nowrap",
                    border: 0,
                }}
            >
                {text}
            </p>
        </div>
    )
}

DotMatrixRippleText.displayName = "Dot Matrix Ripple Text"

addPropertyControls(DotMatrixRippleText, {
    text: {
        type: ControlType.String,
        title: "Text",
        defaultValue: DEFAULT_TEXT,
        displayTextArea: true,
        description: "Press Enter for a new line.",
    },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: {
            fontSize: 120,
            variant: "Bold",
            letterSpacing: "-0.01em",
            lineHeight: "1em",
        },
    },
    uppercase: { type: ControlType.Boolean, title: "Uppercase", defaultValue: true },
    align: {
        type: ControlType.Enum,
        title: "Align",
        options: ["left", "center", "right"],
        optionTitles: ["Left", "Center", "Right"],
        displaySegmentedControl: true,
        defaultValue: "center",
    },
    sizing: {
        type: ControlType.Enum,
        title: "Size",
        options: ["fit", "fixed"],
        optionTitles: ["Fit Width", "Font Size"],
        displaySegmentedControl: true,
        defaultValue: "fit",
        description: "Fit Width scales the text to fill the frame. Font Size uses the size from Font and wraps long lines.",
    },
    lineBreaks: {
        type: ControlType.Boolean,
        title: "Line Breaks",
        defaultValue: false,
        enabledTitle: "Keep",
        disabledTitle: "Flow",
        hidden: (p: Props) => p.sizing !== "fixed",
        description: "Flow: words fill each line. Keep: also break where you pressed Enter.",
    },
    phoneScale: {
        type: ControlType.Number,
        title: "Phones",
        min: 20,
        max: 150,
        step: 5,
        unit: "%",
        defaultValue: 60,
        description: "Effect size (and font size in Font Size mode) on screens under 810px.",
    },
    dotColor: { type: ControlType.Color, title: "Dots", defaultValue: "rgba(255, 255, 255, 0.22)" },
    background: { type: ControlType.Color, title: "Background", defaultValue: "#0A0A0A" },
    density: {
        type: ControlType.Number,
        title: "Density",
        min: 6,
        max: 50,
        step: 1,
        defaultValue: 22,
        description: "Dots per letter height.",
    },
    dotSize: { type: ControlType.Number, title: "Dot Size", min: 10, max: 100, step: 5, unit: "%", defaultValue: 55 },
    dotShape: {
        type: ControlType.Enum,
        title: "Shape",
        options: ["square", "round"],
        optionTitles: ["Square", "Round"],
        displaySegmentedControl: true,
        defaultValue: "square",
    },
    radius: { type: ControlType.Number, title: "Radius", min: 30, max: 400, step: 5, unit: "px", defaultValue: 150 },
    holeSize: { type: ControlType.Number, title: "Hole", min: 0, max: 100, step: 5, unit: "%", defaultValue: 70 },
    streaks: { type: ControlType.Number, title: "Streaks", min: 0, max: 100, step: 5, unit: "%", defaultValue: 60 },
    smoothness: { type: ControlType.Number, title: "Smoothness", min: 0, max: 100, step: 5, unit: "%", defaultValue: 50 },
    bounce: { type: ControlType.Number, title: "Bounce", min: 0, max: 100, step: 5, unit: "%", defaultValue: 35 },
    colorMode: {
        type: ControlType.Enum,
        title: "Colors",
        options: ["rainbow", "custom"],
        optionTitles: ["Rainbow", "Custom"],
        displaySegmentedControl: true,
        defaultValue: "rainbow",
    },
    colors: {
        type: ControlType.Array,
        title: "Palette",
        control: { type: ControlType.Color },
        defaultValue: DEFAULT_COLORS,
        maxCount: 8,
        hidden: (p: Props) => p.colorMode !== "custom",
    },
    colorSpeed: { type: ControlType.Number, title: "Color Speed", min: 0, max: 5, step: 0.1, defaultValue: 1 },
    touch: {
        type: ControlType.Enum,
        title: "Touch Devices",
        options: ["auto", "finger", "off"],
        optionTitles: ["Auto + Finger", "Finger Only", "Off"],
        defaultValue: "auto",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
