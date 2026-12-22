/**
 * Spotlight Overlay by Cycloto (https://cycloto.com)
 *
 * A layer you drop on top of ANY section (hero, services, pricing...).
 * It covers the section in shade and opens a soft spotlight that follows
 * the cursor, so visitors "discover" the content underneath.
 *
 * How to use in Framer:
 * 1. Select your section and make sure it clips its content (Overflow: Clip).
 * 2. Drop Spotlight Overlay inside it, set Position to Absolute and pin all
 *    four sides to 0 (it then always matches the section's size).
 * 3. Put it on top of the other layers (last in the layer list / higher z-index).
 * Buttons and links underneath stay clickable: the overlay never catches clicks.
 *
 * - Spotlight: Size, Spread (fully clear core), Fade (soft edge), Intensity,
 *   Smoothness, and what happens when the cursor leaves the section.
 * - Shade colour + optional blur outside the light.
 * - Light: Boost brightens the content's OWN colours (no added colour, so it
 *   never clashes with your brand), plus an optional colour Tint.
 * - Custom cursor: crosshair, ring, dot, your own image, or off.
 * - Responsive: sizes scale on narrow sections; touch screens get an
 *   auto-play path + finger, finger only, or no shade.
 * - Decorative only (hidden from screen readers), pauses off-screen and
 *   respects reduced motion.
 */
import * as React from "react"
import { useEffect, useLayoutEffect, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

type Spot = {
    size: number
    spread: number
    fade: number
    intensity: number
    smoothness: number
    leave: "center" | "stay" | "open" | "close"
    phoneSize: number
}

type Shade = {
    color: string
    blur: number
}

type Light = {
    boost: number
    tint: string
    tintAmount: number
    glowSize: number
}

type CursorSet = {
    type: "crosshair" | "ring" | "dot" | "image" | "off"
    size: number
    color: string
    outline: boolean
    image?: { src?: string; alt?: string }
    hoverScale: number
}

interface Props {
    spotlight: Partial<Spot>
    shade: Partial<Shade>
    light: Partial<Light>
    cursor: Partial<CursorSet>
    canvas: "light" | "hide"
    touch: "auto" | "finger" | "off"
    style?: React.CSSProperties
}

const SPOT: Spot = {
    size: 220,
    spread: 30,
    fade: 90,
    intensity: 100,
    smoothness: 60,
    leave: "center",
    phoneSize: 70,
}

const SHADE: Shade = {
    color: "rgba(6, 6, 6, 0.86)",
    blur: 0,
}

const LIGHT: Light = {
    boost: 15,
    tint: "#FFE6C7",
    tintAmount: 0,
    glowSize: 110,
}

const CURSOR: CursorSet = {
    type: "crosshair",
    size: 28,
    color: "#FFFFFF",
    outline: true,
    hoverScale: 150,
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// One shared stylesheet that hides the system cursor while a custom cursor is shown.
const HIDE_CLASS = "cyc-spot-nocursor"
function ensureCursorStyle() {
    if (typeof document === "undefined" || document.getElementById("cyc-spot-style")) return
    const el = document.createElement("style")
    el.id = "cyc-spot-style"
    el.textContent = "html." + HIDE_CLASS + ", html." + HIDE_CLASS + " * { cursor: none !important; }"
    document.head.appendChild(el)
}

/**
 * Spotlight Overlay by Cycloto (https://cycloto.com)
 *
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 700
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 *
 * @framerDisableUnlink
 */
export default function SpotlightOverlay(props: Props) {
    const { canvas = "light", touch = "auto", style } = props
    const S: Spot = { ...SPOT, ...(props.spotlight || {}) }
    const H: Shade = { ...SHADE, ...(props.shade || {}) }
    const G: Light = { ...LIGHT, ...(props.light || {}) }
    const C: CursorSet = { ...CURSOR, ...(props.cursor || {}) }

    const isStatic = useIsStaticRenderer()
    const rootRef = useRef<HTMLDivElement>(null)
    const shadeRef = useRef<HTMLDivElement>(null)
    const boostRef = useRef<HTMLDivElement>(null)
    const tintRef = useRef<HTMLDivElement>(null)
    const cursorRef = useRef<HTMLDivElement>(null)
    const cursorInnerRef = useRef<HTMLDivElement>(null)

    const live = useRef({ S, C, touch })
    live.current = { S, C, touch }

    const st = useRef({
        x: -1,
        y: -1,
        tx: -1,
        ty: -1,
        cx: 0,
        cy: 0,
        presence: 1, // how open the light is (0 = closed)
        cover: 1, // how strong the shade is (0 = section fully visible)
        active: false,
        hover: false,
        overLink: false,
        wake: null as null | (() => void),
    })

    const paint = () => {
        const s = st.current
        const sp = live.current.S
        const root = rootRef.current
        const shade = shadeRef.current
        if (!root || !shade) return
        const w = root.clientWidth
        const h = root.clientHeight
        if (s.x < 0) {
            s.x = s.tx = w / 2
            s.y = s.ty = h / 2
        }
        // Narrow sections (phones) get a smaller light.
        const k = w < 560 ? sp.phoneSize / 100 : w < 900 ? 0.5 + sp.phoneSize / 200 : 1
        const R = Math.max(10, sp.size * k)
        const inner = R * clamp01(sp.spread / 100)
        const outer = Math.max(inner + 1, R * (1 + Math.max(0, sp.fade) / 100))
        const I = clamp01(sp.intensity / 100) * s.presence
        const at = "circle at " + s.x.toFixed(1) + "px " + s.y.toFixed(1) + "px"

        // Shade: see-through in the middle of the light, solid outside it.
        let g = "radial-gradient(" + at + ", rgba(0,0,0," + (1 - I).toFixed(3) + ") " + inner.toFixed(1) + "px"
        for (let i = 1; i <= 6; i++) {
            const t = i / 6
            g += ", rgba(0,0,0," + (1 - I * (1 - smooth(t))).toFixed(3) + ") " + (inner + (outer - inner) * t).toFixed(1) + "px"
        }
        g += ")"
        shade.style.maskImage = g
        shade.style.webkitMaskImage = g
        shade.style.opacity = String(clamp01(s.cover))

        // Light layers (boost + tint): strongest in the middle, fading out.
        const gR = outer * Math.max(0.2, G.glowSize / 100)
        let l = "radial-gradient(" + at + ", rgba(0,0,0,1) 0px"
        for (let i = 1; i <= 6; i++) {
            const t = i / 6
            l += ", rgba(0,0,0," + (1 - smooth(t)).toFixed(3) + ") " + (gR * t).toFixed(1) + "px"
        }
        l += ")"
        const lightAmt = s.presence * clamp01(s.cover)
        for (const el of [boostRef.current, tintRef.current]) {
            if (!el) continue
            el.style.maskImage = l
            el.style.webkitMaskImage = l
        }
        if (boostRef.current) boostRef.current.style.opacity = String(lightAmt)
        if (tintRef.current) tintRef.current.style.opacity = String(lightAmt * clamp01(G.tintAmount / 100))
    }

    const paintCursor = () => {
        const s = st.current
        const el = cursorRef.current
        if (!el) return
        el.style.transform = "translate3d(" + s.cx.toFixed(1) + "px, " + s.cy.toFixed(1) + "px, 0)"
        el.style.opacity = s.hover ? "1" : "0"
        const inner = cursorInnerRef.current
        if (inner) inner.style.transform = "translate(-50%, -50%) scale(" + (s.overLink ? live.current.C.hoverScale / 100 : 1) + ")"
    }

    // The overlay must never catch clicks, including Framer's wrapper around it.
    useLayoutEffect(() => {
        const parent = rootRef.current?.parentElement
        if (parent && !isStatic) parent.style.pointerEvents = "none"
    }, [isStatic])

    // Static (Framer canvas): one still frame with the light in the middle.
    useLayoutEffect(() => {
        if (!isStatic) return
        const root = rootRef.current
        if (!root) return
        const s = st.current
        s.x = root.clientWidth / 2
        s.y = root.clientHeight / 2
        s.presence = 1
        s.cover = 1
        paint()
    })

    useEffect(() => {
        if (isStatic) return
        const root = rootRef.current
        if (!root) return
        const s = st.current
        const mm = (q: string) => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q) : null)
        const reduce = mm("(prefers-reduced-motion: reduce)")
        const hoverQ = mm("(hover: hover) and (pointer: fine)")
        const canHover = () => !!hoverQ?.matches
        ensureCursorStyle()

        let raf = 0
        let last = 0
        let visible = true
        let touchUntil = 0
        let lastX = -1
        let lastY = -1
        const t0 = performance.now()

        const autoOn = () => !reduce?.matches && !canHover() && live.current.touch === "auto"
        const noShade = () => !canHover() && live.current.touch === "off"

        const setNativeCursor = (hide: boolean) => {
            document.documentElement.classList.toggle(HIDE_CLASS, hide)
        }

        const step = (now: number) => {
            raf = 0
            const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
            last = now
            const sp = live.current.S
            const rm = !!reduce?.matches
            const w = root.clientWidth
            const h = root.clientHeight
            const auto = autoOn()
            if (auto && now > touchUntil) {
                const tt = (now - t0) / 1000
                s.tx = w * (0.5 + 0.34 * Math.sin(tt * 0.42))
                s.ty = h * (0.5 + 0.3 * Math.sin(tt * 0.29 + 1.3))
                s.active = true
            }
            if (!s.active && sp.leave === "center") {
                s.tx = w / 2
                s.ty = h / 2
            }
            const speed = 2 + (1 - clamp01(sp.smoothness / 100)) * 30
            const a = rm ? 1 : 1 - Math.exp(-dt * speed)
            s.x += (s.tx - s.x) * a
            s.y += (s.ty - s.y) * a
            const presT = s.active || sp.leave !== "close" ? 1 : 0
            const covT = noShade() ? 0 : s.active || sp.leave !== "open" ? 1 : 0
            const b = rm ? 1 : 1 - Math.exp(-dt * 5)
            s.presence += (presT - s.presence) * b
            s.cover += (covT - s.cover) * b
            const moving =
                Math.abs(s.tx - s.x) > 0.2 ||
                Math.abs(s.ty - s.y) > 0.2 ||
                Math.abs(presT - s.presence) > 0.002 ||
                Math.abs(covT - s.cover) > 0.002
            if (!moving) {
                s.x = s.tx
                s.y = s.ty
                s.presence = presT
                s.cover = covT
            }
            paint()
            paintCursor()
            if (visible && (moving || auto)) raf = requestAnimationFrame(step)
            else last = 0
        }
        const wake = () => {
            if (!raf && visible) raf = requestAnimationFrame(step)
        }
        s.wake = wake

        // Map a viewport point into the overlay's own pixels; null when outside.
        const local = (clientX: number, clientY: number) => {
            const r = root.getBoundingClientRect()
            if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null
            const kx = r.width ? root.clientWidth / r.width : 1
            const ky = r.height ? root.clientHeight / r.height : 1
            return [(clientX - r.left) * kx, (clientY - r.top) * ky]
        }

        const track = (clientX: number, clientY: number, target: EventTarget | null) => {
            const p = local(clientX, clientY)
            const showCursor = live.current.C.type !== "off" && canHover()
            if (p) {
                if (s.presence < 0.05 && live.current.S.leave === "close") {
                    s.x = p[0]
                    s.y = p[1]
                }
                s.tx = s.cx = p[0]
                s.ty = s.cy = p[1]
                s.active = true
                s.hover = showCursor
                const t = target as Element | null
                s.overLink = !!(t && t.closest && t.closest("a, button, [role='button'], input, select, textarea, label"))
                setNativeCursor(showCursor)
            } else if (s.active || s.hover) {
                s.active = false
                s.hover = false
                s.overLink = false
                setNativeCursor(false)
            }
            paintCursor()
            wake()
        }

        const onMove = (e: PointerEvent) => {
            if (e.pointerType === "touch") return
            lastX = e.clientX
            lastY = e.clientY
            track(lastX, lastY, e.target)
        }
        // Scrolling moves the section under a still mouse: follow it.
        const onScroll = () => {
            if (lastX >= 0 && canHover()) track(lastX, lastY, document.elementFromPoint(lastX, lastY))
        }
        const onLeaveWindow = () => {
            lastX = lastY = -1
            s.active = false
            s.hover = false
            setNativeCursor(false)
            paintCursor()
            wake()
        }
        const onTouch = (e: TouchEvent) => {
            const mode = live.current.touch
            if (mode === "off" || reduce?.matches) return
            const t = e.touches[0]
            if (!t) return
            const p = local(t.clientX, t.clientY)
            if (!p) return
            s.tx = p[0]
            s.ty = p[1]
            s.active = true
            touchUntil = performance.now() + 1800
            wake()
        }
        const onTouchEnd = () => {
            if (live.current.touch === "finger") s.active = false
            touchUntil = performance.now() + 1800
            wake()
        }

        window.addEventListener("pointermove", onMove, { passive: true })
        window.addEventListener("scroll", onScroll, { passive: true })
        document.documentElement.addEventListener("pointerleave", onLeaveWindow)
        window.addEventListener("touchstart", onTouch, { passive: true })
        window.addEventListener("touchmove", onTouch, { passive: true })
        window.addEventListener("touchend", onTouchEnd, { passive: true })

        let io: IntersectionObserver | null = null
        if (typeof IntersectionObserver !== "undefined") {
            io = new IntersectionObserver((entries) => {
                visible = !!entries[0]?.isIntersecting
                if (visible) wake()
                else if (raf) {
                    cancelAnimationFrame(raf)
                    raf = 0
                    last = 0
                }
            })
            io.observe(root)
        }

        const onMedia = () => wake()
        reduce?.addEventListener?.("change", onMedia)
        hoverQ?.addEventListener?.("change", onMedia)
        wake()

        return () => {
            if (raf) cancelAnimationFrame(raf)
            s.wake = null
            io?.disconnect()
            if (s.hover) setNativeCursor(false)
            window.removeEventListener("pointermove", onMove)
            window.removeEventListener("scroll", onScroll)
            document.documentElement.removeEventListener("pointerleave", onLeaveWindow)
            window.removeEventListener("touchstart", onTouch)
            window.removeEventListener("touchmove", onTouch)
            window.removeEventListener("touchend", onTouchEnd)
            reduce?.removeEventListener?.("change", onMedia)
            hoverQ?.removeEventListener?.("change", onMedia)
        }
    }, [isStatic])

    // Repaint after every render so panel changes show straight away.
    useEffect(() => {
        st.current.wake?.()
    })

    const hidden = isStatic && canvas === "hide"

    const curSize = Math.max(4, C.size)
    const outline = C.outline ? "drop-shadow(0 0 1px rgba(0,0,0,0.85)) drop-shadow(0 0 3px rgba(0,0,0,0.35))" : "none"
    let cursorBody: React.ReactNode = null
    if (C.type === "image" && C.image?.src) {
        cursorBody = <img src={C.image.src} alt="" draggable={false} style={{ width: curSize, height: curSize, objectFit: "contain", display: "block" }} />
    } else if (C.type === "crosshair") {
        const h = curSize / 2
        const gp = curSize * 0.3
        cursorBody = (
            <svg width={curSize} height={curSize} viewBox={"0 0 " + curSize + " " + curSize} style={{ display: "block", overflow: "visible" }}>
                <path
                    d={"M" + h + " 0V" + (h - gp / 2) + "M" + h + " " + (h + gp / 2) + "V" + curSize + "M0 " + h + "H" + (h - gp / 2) + "M" + (h + gp / 2) + " " + h + "H" + curSize}
                    stroke={C.color}
                    strokeWidth={1.5}
                    fill="none"
                />
                <circle cx={h} cy={h} r={1.6} fill={C.color} />
            </svg>
        )
    } else if (C.type === "ring") {
        cursorBody = <div style={{ width: curSize, height: curSize, borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px " + C.color }} />
    } else if (C.type === "dot") {
        cursorBody = <div style={{ width: curSize, height: curSize, borderRadius: "50%", background: C.color }} />
    }

    const blur = Math.max(0, H.blur)
    const layer: React.CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none" }
    // Brightness only: raising saturation would push bright brand colours (like yellow) to neon.
    const boostFilter = "brightness(" + (1 + G.boost / 100).toFixed(2) + ")"

    return (
        <div
            ref={rootRef}
            aria-hidden="true"
            role="presentation"
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                pointerEvents: "none",
            }}
        >
            {!hidden && (
                <>
                    {G.boost > 0 && (
                        <div ref={boostRef} style={{ ...layer, backdropFilter: boostFilter, WebkitBackdropFilter: boostFilter, opacity: 0 }} />
                    )}
                    {G.tintAmount > 0 && <div ref={tintRef} style={{ ...layer, background: G.tint, opacity: 0 }} />}
                    <div
                        ref={shadeRef}
                        style={{
                            ...layer,
                            background: H.color,
                            backdropFilter: blur ? "blur(" + blur + "px)" : undefined,
                            WebkitBackdropFilter: blur ? "blur(" + blur + "px)" : undefined,
                        }}
                    />
                </>
            )}
            {!isStatic && cursorBody && (
                <div
                    ref={cursorRef}
                    style={{ position: "absolute", left: 0, top: 0, zIndex: 2, opacity: 0, transition: "opacity 0.2s ease", filter: outline }}
                >
                    <div ref={cursorInnerRef} style={{ transform: "translate(-50%, -50%)", transition: "transform 0.25s cubic-bezier(0.3, 0.7, 0.2, 1)" }}>
                        {cursorBody}
                    </div>
                </div>
            )}
        </div>
    )
}

SpotlightOverlay.displayName = "Spotlight Overlay"

addPropertyControls(SpotlightOverlay, {
    spotlight: {
        type: ControlType.Object,
        title: "Spotlight",
        controls: {
            size: { type: ControlType.Number, title: "Size", min: 40, max: 900, step: 10, unit: "px", defaultValue: SPOT.size, description: "Radius of the light." },
            spread: { type: ControlType.Number, title: "Spread", min: 0, max: 100, step: 5, unit: "%", defaultValue: SPOT.spread, description: "How much of the light is fully clear." },
            fade: { type: ControlType.Number, title: "Fade", min: 0, max: 300, step: 10, unit: "%", defaultValue: SPOT.fade, description: "Length of the soft edge. 0 = hard edge." },
            intensity: { type: ControlType.Number, title: "Intensity", min: 10, max: 100, step: 5, unit: "%", defaultValue: SPOT.intensity, description: "How clear the centre of the light is." },
            smoothness: { type: ControlType.Number, title: "Smoothness", min: 0, max: 100, step: 5, unit: "%", defaultValue: SPOT.smoothness, description: "0 = sticks to the cursor, higher = lazier follow." },
            leave: {
                type: ControlType.Enum,
                title: "On Leave",
                options: ["center", "stay", "open", "close"],
                optionTitles: ["Back to Center", "Stay", "Show Section", "All Dark"],
                defaultValue: SPOT.leave,
                description: "What the section looks like when the cursor is not over it.",
            },
            phoneSize: { type: ControlType.Number, title: "Phone Size", min: 30, max: 150, step: 5, unit: "%", defaultValue: SPOT.phoneSize, description: "Light size when the section is narrow." },
        },
    },
    shade: {
        type: ControlType.Object,
        title: "Shade",
        controls: {
            color: { type: ControlType.Color, title: "Color", defaultValue: SHADE.color, description: "Use transparency to let some content show in the dark." },
            blur: { type: ControlType.Number, title: "Blur", min: 0, max: 30, step: 1, unit: "px", defaultValue: SHADE.blur, description: "Blurs the content outside the light." },
        },
    },
    light: {
        type: ControlType.Object,
        title: "Light",
        controls: {
            boost: { type: ControlType.Number, title: "Boost", min: 0, max: 80, step: 5, unit: "%", defaultValue: LIGHT.boost, description: "Brightens the content's own colours. Adds no colour." },
            tint: { type: ControlType.Color, title: "Tint", defaultValue: LIGHT.tint },
            tintAmount: { type: ControlType.Number, title: "Tint Amount", min: 0, max: 100, step: 5, unit: "%", defaultValue: LIGHT.tintAmount, description: "0 = no colour added (safest with any brand colour)." },
            glowSize: { type: ControlType.Number, title: "Glow Size", min: 30, max: 300, step: 10, unit: "%", defaultValue: LIGHT.glowSize },
        },
    },
    cursor: {
        type: ControlType.Object,
        title: "Cursor",
        controls: {
            type: {
                type: ControlType.Enum,
                title: "Style",
                options: ["crosshair", "ring", "dot", "image", "off"],
                optionTitles: ["Crosshair", "Ring", "Dot", "Image", "Off (System)"],
                defaultValue: CURSOR.type,
            },
            image: { type: ControlType.ResponsiveImage, title: "Image", hidden: (p: CursorSet) => p.type !== "image" },
            size: { type: ControlType.Number, title: "Size", min: 6, max: 120, step: 1, unit: "px", defaultValue: CURSOR.size, hidden: (p: CursorSet) => p.type === "off" },
            color: { type: ControlType.Color, title: "Color", defaultValue: CURSOR.color, hidden: (p: CursorSet) => p.type === "off" || p.type === "image" },
            outline: { type: ControlType.Boolean, title: "Outline", defaultValue: CURSOR.outline, hidden: (p: CursorSet) => p.type === "off", description: "Thin dark edge so the cursor shows on light and dark areas." },
            hoverScale: { type: ControlType.Number, title: "On Links", min: 50, max: 300, step: 10, unit: "%", defaultValue: CURSOR.hoverScale, hidden: (p: CursorSet) => p.type === "off" },
        },
    },
    canvas: {
        type: ControlType.Enum,
        title: "On Canvas",
        options: ["light", "hide"],
        optionTitles: ["Show", "Hide"],
        displaySegmentedControl: true,
        defaultValue: "light",
        description: "Hide the shade while you edit the section. The live site is not affected.",
    },
    touch: {
        type: ControlType.Enum,
        title: "Touch Devices",
        options: ["auto", "finger", "off"],
        optionTitles: ["Auto + Finger", "Finger Only", "No Shade"],
        defaultValue: "auto",
        description: "Decorative layer. Created by [Cycloto](https://cycloto.com)",
    },
})
