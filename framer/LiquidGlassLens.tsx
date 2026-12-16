import * as React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Liquid Glass Lens by Cycloto · https://cycloto.com
// A decorative custom cursor: a round glass bubble that follows the pointer and
// bends whatever is underneath it. The middle magnifies a little; near the rim
// the glass pulls in content from further out so it wraps round the edge, with
// rainbow fringes. It stretches when moved fast and dips slightly on click.
// Chrome and Edge render real refraction (an SVG displacement filter used as a
// backdrop-filter). Safari and Firefox get a frosted-glass bubble instead.
// Place it once on the page (fixed, small, top-left, top layer). Everything it draws
// stays inside its own root, it changes nothing outside it, and it never catches clicks.
// License: MIT · https://github.com/khanmohammadimran/cycloto-components

interface Props {
    size: number
    density: number
    edge: number
    magnify: number
    rainbow: number
    frost: number
    tint: string
    shine: number
    smoothing: number
    stretch: number
    centerDot: boolean
    dotColor: string
    touchDevices: "off" | "finger"
    style?: React.CSSProperties
}

const PAD = 0.3 // the filtered box reaches this share of the diameter past the bubble, so the rim can pull content in from outside
const MAP = 256 // displacement map resolution (largest)

let instanceCount = 0

// Chromium renders SVG filters in backdrop-filter; Safari and Firefox do not.
function supportsGlassFilter() {
    if (typeof navigator === "undefined") return false
    const ua = navigator.userAgent
    return /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox\//.test(ua)
}

// How far the glass shifts content at each distance from the centre (0 = centre, 1 = rim), in px.
function makeShift(R: number, edge: number, magnify: number, density: number) {
    const flat = 1 - edge // share of the radius that only magnifies
    return (r: number) => {
        // Middle: sample toward the centre (magnify). Rim: sample from further out (wrap round the edge).
        const mag = -r * R * (1 - 1 / magnify)
        const t = Math.max(0, (r - flat) / Math.max(edge, 0.01))
        const warp = (density * 0.11 * t * t * Math.max(edge, 0.01)) / Math.max(1.015 - r, 0.02)
        return mag + Math.min(warp, PAD * 2 * 0.95) * R
    }
}

// Size of the filtered box and the filter scale (px) that turns the map's 0–1 into real pixel shifts. Cheap: no canvas.
function mapGeometry(sizePx: number, edge: number, magnify: number, density: number) {
    const box = sizePx * (1 + 2 * PAD)
    const shift = makeShift(sizePx / 2, edge, magnify, density)
    let maxShift = 1
    for (let i = 0; i <= 200; i++) maxShift = Math.max(maxShift, Math.abs(shift(i / 200)))
    return { box, scale: maxShift * 2 }
}

// Finished maps, kept by their settings so the same lens is never drawn twice (small, oldest dropped first).
const mapCache = new Map<string, string>()
const MAP_CACHE_LIMIT = 12

// Displacement map image for the bubble: red = sideways shift, green = up/down shift (0.5 = none).
// Returns "" if the browser can't make it; the lens then falls back to frosted glass.
function mapImage(sizePx: number, edge: number, magnify: number, density: number): string {
    const key = [sizePx, edge, magnify, density].map((n) => n.toFixed(3)).join("|")
    const hit = mapCache.get(key)
    if (hit !== undefined) return hit
    let url = ""
    try {
        if (typeof document === "undefined") return ""
        const { box, scale } = mapGeometry(sizePx, edge, magnify, density)
        const R = sizePx / 2
        const shift = makeShift(R, edge, magnify, density)
        // The map is stretched over the box, so small lenses need fewer pixels.
        const res = sizePx <= 120 ? 128 : MAP
        const c = document.createElement("canvas")
        c.width = c.height = res
        const ctx = c.getContext("2d")
        if (ctx) {
            const img = ctx.createImageData(res, res)
            const d = img.data
            for (let y = 0; y < res; y++) {
                for (let x = 0; x < res; x++) {
                    // pixel centre in px from the bubble centre
                    const px = ((x + 0.5) / res - 0.5) * box
                    const py = ((y + 0.5) / res - 0.5) * box
                    const len = Math.hypot(px, py)
                    const r = len / R
                    let dx = 0
                    let dy = 0
                    if (r < 1 && len > 0) {
                        const s = shift(r)
                        dx = (px / len) * s
                        dy = (py / len) * s
                    }
                    const i = (y * res + x) * 4
                    d[i] = Math.round(Math.max(0, Math.min(1, 0.5 + dx / scale)) * 255)
                    d[i + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + dy / scale)) * 255)
                    d[i + 2] = 128
                    d[i + 3] = 255
                }
            }
            ctx.putImageData(img, 0, 0)
            url = c.toDataURL("image/png")
            if (!url.startsWith("data:image/png")) url = ""
        }
    } catch {
        url = ""
    }
    mapCache.set(key, url)
    if (mapCache.size > MAP_CACHE_LIMIT) mapCache.delete(mapCache.keys().next().value as string)
    return url
}

/**
 * Liquid Glass Lens (decorative)
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight fixed
 * @framerIntrinsicWidth 20
 * @framerIntrinsicHeight 20
 */
export default function LiquidGlassLens(props: Props) {
    const {
        size = 140,
        density = 100,
        edge = 40,
        magnify = 125,
        rainbow = 100,
        frost = 0,
        tint = "rgba(255, 255, 255, 0.04)",
        shine = 100,
        smoothing = 35,
        stretch = 100,
        centerDot = false,
        dotColor = "#FFFFFF",
        touchDevices = "off",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const rootRef = useRef<HTMLDivElement>(null)
    const lensRef = useRef<HTMLDivElement>(null)
    const [ids] = useState(() => {
        instanceCount += 1
        return { filter: `cy-lgl-${instanceCount}` }
    })
    const [glass, setGlass] = useState(false)
    const [enabled, setEnabled] = useState(false)
    const [reduced, setReduced] = useState(false)

    useEffect(() => setGlass(supportsGlassFilter()), [])

    // Which devices get the cursor: mouse/trackpad always, touch screens only when asked.
    useEffect(() => {
        if (isStatic || typeof window === "undefined" || !window.matchMedia) return
        const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
        const update = () => {
            setEnabled(fine.matches || touchDevices === "finger")
            setReduced(motion.matches)
        }
        update()
        fine.addEventListener("change", update)
        motion.addEventListener("change", update)
        return () => {
            fine.removeEventListener("change", update)
            motion.removeEventListener("change", update)
        }
    }, [isStatic, touchDevices])

    const k = Math.max(0, density) / 100
    const edgeN = Math.min(0.9, Math.max(0.05, edge / 100))
    const magN = Math.max(1, magnify / 100)
    const map = useMemo(() => mapGeometry(size, edgeN, magN, k), [size, edgeN, magN, k])
    const box = map.box

    // The glass map is drawn after render (and only in Chrome/Edge), cached, and skipped on failure.
    const [mapUrl, setMapUrl] = useState("")
    useEffect(() => {
        if (!glass) return
        const id = window.setTimeout(() => setMapUrl(mapImage(size, edgeN, magN, k)), isStatic ? 0 : 60)
        return () => window.clearTimeout(id)
    }, [glass, size, edgeN, magN, k, isStatic])
    const useGlass = glass && mapUrl !== ""
    const disp = (Math.max(0, rainbow) / 100) * 0.08 // colour split between red and blue
    const sh = Math.max(0, shine) / 100

    // Only run while the lens is on screen and the browser tab is showing.
    const [visible, setVisible] = useState(true)
    useEffect(() => {
        if (isStatic || typeof window === "undefined" || typeof document === "undefined") return
        const root = rootRef.current
        let inView = true
        let tabShown = document.visibilityState !== "hidden"
        const update = () => setVisible(inView && tabShown)
        let io: IntersectionObserver | null = null
        if (root && typeof IntersectionObserver !== "undefined") {
            io = new IntersectionObserver((entries) => {
                inView = entries[entries.length - 1].isIntersecting
                update()
            })
            io.observe(root)
        }
        const onTab = () => {
            tabShown = document.visibilityState !== "hidden"
            update()
        }
        document.addEventListener("visibilitychange", onTab)
        update()
        return () => {
            if (io) io.disconnect()
            document.removeEventListener("visibilitychange", onTab)
        }
    }, [isStatic])

    // Follow the pointer.
    const live = useRef({ smoothing, stretch, reduced })
    live.current = { smoothing, stretch, reduced }
    useEffect(() => {
        if (isStatic || !enabled || !visible || typeof window === "undefined") return
        const root = rootRef.current
        const lens = lensRef.current
        if (!root || !lens) return
        const st = { x: -9999, y: -9999, tx: -9999, ty: -9999, vx: 0, vy: 0, scale: 0, tScale: 0, sx: 1, angle: 0, down: false, seen: false, raf: 0, last: 0, touchTimer: 0 }

        const place = () => {
            const s = st.scale
            lens.style.transform = `translate3d(${st.x - box / 2}px, ${st.y - box / 2}px, 0) rotate(${st.angle}rad) scale(${s * st.sx}, ${s / Math.sqrt(st.sx)}) rotate(${-st.angle}rad)`
            lens.style.opacity = s > 0.01 ? "1" : "0"
        }

        const tick = (now: number) => {
            st.raf = 0
            const L = live.current
            const dt = Math.min(0.05, Math.max(0.001, (now - (st.last || now)) / 1000))
            st.last = now
            const follow = L.reduced ? 1 : 1 - Math.exp(-dt * (60 - 0.55 * Math.max(0, Math.min(100, L.smoothing))))
            const px = st.x
            const py = st.y
            st.x += (st.tx - st.x) * follow
            st.y += (st.ty - st.y) * follow
            const vx = (st.x - px) / dt
            const vy = (st.y - py) / dt
            st.vx += (vx - st.vx) * 0.3
            st.vy += (vy - st.vy) * 0.3
            const speed = Math.hypot(st.vx, st.vy)
            const stretchK = L.reduced ? 0 : (Math.max(0, L.stretch) / 100) * Math.min(speed / 2500, 0.35)
            st.sx += (1 + stretchK - st.sx) * 0.35
            if (speed > 30) st.angle = Math.atan2(st.vy, st.vx)
            st.tScale = !st.seen ? 0 : st.down ? 0.88 : 1
            st.scale += (st.tScale - st.scale) * (L.reduced ? 1 : 1 - Math.exp(-dt * 14))
            place()
            const moving = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) > 0.3 || Math.abs(st.tScale - st.scale) > 0.002 || Math.abs(st.sx - 1) > 0.002
            if (moving) st.raf = requestAnimationFrame(tick)
        }
        const kick = () => {
            if (st.raf) return
            st.last = performance.now()
            st.raf = requestAnimationFrame(tick)
        }

        const onMove = (e: PointerEvent) => {
            if (e.pointerType === "touch" && touchDevices !== "finger") return
            const r = root.getBoundingClientRect()
            st.tx = e.clientX - r.left
            st.ty = e.clientY - r.top
            if (!st.seen) {
                st.x = st.tx
                st.y = st.ty
                st.seen = true
            }
            if (e.pointerType === "touch") {
                window.clearTimeout(st.touchTimer)
                st.touchTimer = window.setTimeout(() => {
                    st.seen = false
                    kick()
                }, 900)
            }
            kick()
        }
        const onDown = () => {
            st.down = true
            kick()
        }
        const onUp = () => {
            st.down = false
            kick()
        }
        // Pointer left the browser window (no element to move to).
        const onOut = (e: PointerEvent) => {
            if (e.relatedTarget) return
            st.seen = false
            kick()
        }
        window.addEventListener("pointermove", onMove, { passive: true })
        window.addEventListener("pointerdown", onDown, { passive: true })
        window.addEventListener("pointerup", onUp, { passive: true })
        window.addEventListener("pointerout", onOut, { passive: true })
        place()
        return () => {
            if (st.raf) cancelAnimationFrame(st.raf)
            lens.style.opacity = "0"
            window.clearTimeout(st.touchTimer)
            window.removeEventListener("pointermove", onMove)
            window.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointerout", onOut)
        }
    }, [isStatic, enabled, visible, box, touchDevices])

    // On the Framer canvas, show the bubble in the middle so it can be styled.
    const staticPos: React.CSSProperties = isStatic ? { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: 1 } : { left: 0, top: 0, opacity: 0 }
    const show = isStatic || enabled

    const ring = `radial-gradient(circle closest-side, transparent ${(1 / (1 + 2 * PAD)) * 100 - 0.6}%, black ${(1 / (1 + 2 * PAD)) * 100}%)`
    const lensMask = `radial-gradient(circle closest-side, black ${(1 / (1 + 2 * PAD)) * 100 - 0.4}%, transparent ${(1 / (1 + 2 * PAD)) * 100}%)`
    const backdrop = useGlass
        ? `url(#${ids.filter})${frost > 0 ? ` blur(${frost}px)` : ""} saturate(1.15)`
        : `blur(${Math.max(4, frost)}px) saturate(1.5) brightness(1.08)`
    const inset = PAD * size // where the bubble starts inside the filtered box

    return (
        <div
            ref={rootRef}
            aria-hidden="true"
            role="presentation"
            style={{ ...style, position: "relative", width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}
        >
            {useGlass && (
                <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
                    <filter id={ids.filter} x="0" y="0" width={box} height={box} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                        <feImage href={mapUrl} x="0" y="0" width={box} height={box} preserveAspectRatio="none" result="map" />
                        {/* One shift per colour: red bends least, blue most, which splits light into a rainbow at the rim. */}
                        <feDisplacementMap in="SourceGraphic" in2="map" scale={map.scale * (1 - disp)} xChannelSelector="R" yChannelSelector="G" result="dr" />
                        <feDisplacementMap in="SourceGraphic" in2="map" scale={map.scale} xChannelSelector="R" yChannelSelector="G" result="dg" />
                        <feDisplacementMap in="SourceGraphic" in2="map" scale={map.scale * (1 + disp)} xChannelSelector="R" yChannelSelector="G" result="db" />
                        <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
                        <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
                        <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
                        <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
                        <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
                    </filter>
                </svg>
            )}
            {show && (
                <div
                    ref={lensRef}
                    style={{
                        position: "absolute",
                        width: box,
                        height: box,
                        willChange: isStatic ? undefined : "transform",
                        transition: "opacity 0.25s ease",
                        ...staticPos,
                    }}
                >
                    {/* The glass: everything behind it, bent by the filter, cut to a circle. */}
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            backdropFilter: backdrop,
                            WebkitBackdropFilter: backdrop,
                            background: tint,
                            maskImage: lensMask,
                            WebkitMaskImage: lensMask,
                        }}
                    />
                    {/* Rim light, shadow and highlight (plain layers above the glass) */}
                    <div
                        style={{
                            position: "absolute",
                            inset,
                            borderRadius: "50%",
                            boxShadow: [
                                `inset 0 0 0 1px rgba(255,255,255,${0.35 * sh})`,
                                `inset ${size * 0.02}px ${size * 0.03}px ${size * 0.05}px rgba(255,255,255,${0.28 * sh})`,
                                `inset ${-size * 0.03}px ${-size * 0.04}px ${size * 0.08}px rgba(0,0,0,${0.22 * sh})`,
                                `0 ${size * 0.06}px ${size * 0.18}px rgba(0,0,0,${0.18 * sh})`,
                            ].join(", "),
                            background: `radial-gradient(ellipse 45% 30% at 32% 18%, rgba(255,255,255,${0.32 * sh}), transparent 70%)`,
                        }}
                    />
                    {rainbow > 0 && (
                        <div
                            style={{
                                position: "absolute",
                                inset: inset - 1,
                                borderRadius: "50%",
                                opacity: Math.min(1, 0.45 * (rainbow / 100)) * Math.min(1, sh + 0.3),
                                background: "conic-gradient(from 120deg, rgba(255,90,60,0.9), rgba(255,210,60,0.9), rgba(80,255,160,0.8), rgba(60,170,255,0.9), rgba(160,80,255,0.9), transparent 70%, rgba(255,90,60,0.9))",
                                maskImage: ring.replace(/transparent [\d.]+%, black [\d.]+%/, "transparent 91%, black 97%, transparent 100%"),
                                WebkitMaskImage: ring.replace(/transparent [\d.]+%, black [\d.]+%/, "transparent 91%, black 97%, transparent 100%"),
                            }}
                        />
                    )}
                    {centerDot && (
                        <div
                            style={{
                                position: "absolute",
                                left: "50%",
                                top: "50%",
                                width: Math.max(4, size * 0.05),
                                height: Math.max(4, size * 0.05),
                                marginLeft: -Math.max(4, size * 0.05) / 2,
                                marginTop: -Math.max(4, size * 0.05) / 2,
                                borderRadius: "50%",
                                background: dotColor,
                            }}
                        />
                    )}
                </div>
            )}
        </div>
    )
}

addPropertyControls(LiquidGlassLens, {
    size: { type: ControlType.Number, title: "Size", min: 40, max: 400, step: 1, unit: "px", defaultValue: 140 },
    density: {
        type: ControlType.Number,
        title: "Density",
        min: 0,
        max: 250,
        step: 1,
        unit: "%",
        defaultValue: 100,
        description: "How hard the glass bends what is under it at the rim.",
    },
    edge: {
        type: ControlType.Number,
        title: "Edge Width",
        min: 5,
        max: 90,
        step: 1,
        unit: "%",
        defaultValue: 40,
        description: "Share of the bubble that curves. Small = flat glass with a thin rim.",
    },
    magnify: { type: ControlType.Number, title: "Magnify", min: 100, max: 220, step: 1, unit: "%", defaultValue: 125 },
    rainbow: { type: ControlType.Number, title: "Rainbow", min: 0, max: 250, step: 1, unit: "%", defaultValue: 100 },
    frost: { type: ControlType.Number, title: "Frost", min: 0, max: 20, step: 0.5, unit: "px", defaultValue: 0 },
    tint: { type: ControlType.Color, title: "Tint", defaultValue: "rgba(255, 255, 255, 0.04)" },
    shine: { type: ControlType.Number, title: "Shine", min: 0, max: 200, step: 1, unit: "%", defaultValue: 100 },
    smoothing: {
        type: ControlType.Number,
        title: "Smoothing",
        min: 0,
        max: 100,
        step: 1,
        defaultValue: 35,
        description: "0 = sticks to the pointer, 100 = floats behind it.",
    },
    stretch: { type: ControlType.Number, title: "Stretch", min: 0, max: 200, step: 1, unit: "%", defaultValue: 100 },
    centerDot: { type: ControlType.Boolean, title: "Center Dot", defaultValue: false },
    dotColor: { type: ControlType.Color, title: "Dot Color", defaultValue: "#FFFFFF", hidden: (p: Props) => !p.centerDot },
    touchDevices: {
        type: ControlType.Enum,
        title: "Touch Screens",
        options: ["off", "finger"],
        optionTitles: ["Off", "Follow Finger"],
        displaySegmentedControl: true,
        defaultValue: "off",
        description: "Place once: Position Fixed, top-left, top layer. The lens follows the normal cursor and never blocks clicks. Created by [Cycloto](https://cycloto.com)",
    },
})
