import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

const DEFAULT_IMAGES: string[] = ["https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1517649763962-0c623066013b?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1494905998402-395d579af36f?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=500&h=600&fit=crop&q=80&auto=format","https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=500&h=600&fit=crop&q=80&auto=format"]

type ImageItem = { src?: string; srcSet?: string; alt?: string } | string | null | undefined
type TouchMode = "auto" | "finger" | "off"

interface Props {
    images?: ImageItem[]
    imageWidth: number
    imageHeight: number
    sizeVariation: number
    spacing: number
    maxImages: number
    lifetime: number
    appearDuration: number
    exitDuration: number
    exitBlur: number
    exitScale: number
    radius: number
    touchMode: TouchMode
    autoSpeed: number
    mobileScale: number
    showPreview: boolean
    followPointer: boolean
    style?: React.CSSProperties
}

// Screens narrower than this use the "Small Screens" size
const SMALL_SCREEN = 810

function normalize(images?: ImageItem[]): string[] {
    const out: string[] = []
    if (Array.isArray(images)) {
        for (const item of images) {
            if (!item) continue
            if (typeof item === "string") out.push(item)
            else if (item.src) out.push(item.src)
        }
    }
    return out.length > 0 ? out : DEFAULT_IMAGES
}

function prefersReducedMotion(): boolean {
    if (typeof window === "undefined" || !window.matchMedia) return false
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

// True on devices with a real mouse or trackpad (desktop, laptop)
function detectHover(): boolean {
    if (typeof window === "undefined" || !window.matchMedia) return true
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches
}

/**
 * Image Mouse Trail: a purely decorative effect. Photo cards pop in along the cursor
 * path, then blur and fade away. On phones and tablets (no hover) it auto-plays and
 * follows the finger, or turns off.
 *
 * Accessibility: the whole effect is hidden from assistive technology (aria-hidden,
 * empty alt text, no pointer events) and conveys no content. It turns off when the
 * visitor has "Reduce Motion" enabled. Set "Follow Pointer" to Off to stop listening
 * to page-wide mouse/touch movement; the trail then plays on its own instead.
 * In static renders (canvas, thumbnails, exports) a still preview is shown instead.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerDisableUnlink
 */
export default function ImageMouseTrail(props: Props) {
    const {
        images,
        imageWidth = 110,
        imageHeight = 130,
        sizeVariation = 12,
        spacing = 90,
        maxImages = 12,
        lifetime = 650,
        appearDuration = 450,
        exitDuration = 700,
        exitBlur = 12,
        exitScale = 0.85,
        radius = 2,
        touchMode = "auto",
        autoSpeed = 260,
        mobileScale = 70,
        showPreview = true,
        followPointer = true,
        style,
    } = props
    const rootRef = useRef<HTMLDivElement>(null)
    const list = normalize(images)
    const listKey = list.join("|")
    const isStatic = useIsStaticRenderer()
    const [canHover, setCanHover] = useState(true)
    const [reduceMotion, setReduceMotion] = useState(false)

    // Follow device changes (e.g. a tablet with a mouse plugged in)
    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
        const update = () => setCanHover(detectHover())
        update()
        if (mq.addEventListener) mq.addEventListener("change", update)
        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", update)
        }
    }, [])

    // Respect the visitor's Reduce Motion setting, live
    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        const update = () => setReduceMotion(prefersReducedMotion())
        update()
        if (mq.addEventListener) mq.addEventListener("change", update)
        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", update)
        }
    }, [])

    useEffect(() => {
        if (isStatic || reduceMotion) return
        const root = rootRef.current
        if (!root || typeof window === "undefined") return
        // followPointer off: never attach page-wide listeners, only auto-play
        const mode: "mouse" | "autoOnly" | TouchMode = !followPointer
            ? canHover || touchMode !== "off"
                ? "autoOnly"
                : "off"
            : canHover
              ? "mouse"
              : touchMode
        if (mode === "off") return

        list.forEach((src) => {
            const pre = new Image()
            pre.src = src
        })

        let last: { x: number; y: number } | null = null
        let index = 0
        let z = 1
        let lastFinger = -Infinity
        const live: HTMLElement[] = []
        const exiting = new Set<HTMLElement>()
        const timers = new Set<number>()

        // Smaller cards and tighter spacing on small screens
        const sizeFactor = () => (root.clientWidth < SMALL_SCREEN ? mobileScale / 100 : 1)

        const removeEl = (el: HTMLElement) => {
            exiting.delete(el)
            const i = live.indexOf(el)
            if (i >= 0) live.splice(i, 1)
            if (el.parentNode) el.parentNode.removeChild(el)
        }

        const exit = (el: HTMLElement, duration: number) => {
            if (exiting.has(el)) return
            exiting.add(el)
            const cs = window.getComputedStyle(el)
            const anim = el.animate(
                [
                    { transform: cs.transform === "none" ? "scale(1)" : cs.transform, opacity: cs.opacity, filter: "blur(0px) brightness(1)" },
                    { transform: "scale(" + exitScale + ")", opacity: 0, filter: "blur(" + exitBlur + "px) brightness(0.55)" },
                ],
                { duration, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" }
            )
            anim.onfinish = () => removeEl(el)
        }

        const spawn = (x: number, y: number) => {
            const src = list[index % list.length]
            index++
            const v = (1 + ((Math.random() * 2 - 1) * sizeVariation) / 100) * sizeFactor()
            const w = Math.round(imageWidth * v)
            const h = Math.round(imageHeight * v)
            const el = document.createElement("div")
            const s = el.style
            s.position = "absolute"
            s.left = x - w / 2 + "px"
            s.top = y - h / 2 + "px"
            s.width = w + "px"
            s.height = h + "px"
            s.zIndex = String(z++)
            s.borderRadius = radius + "px"
            s.overflow = "hidden"
            s.pointerEvents = "none"
            s.background = "#111"
            s.willChange = "transform, opacity, filter"
            s.transform = "scale(0.2)"
            const img = document.createElement("img")
            img.src = src
            img.alt = ""
            img.draggable = false
            img.style.width = "100%"
            img.style.height = "100%"
            img.style.objectFit = "cover"
            img.style.display = "block"
            el.appendChild(img)
            root.appendChild(el)
            live.push(el)

            el.animate(
                [
                    { transform: "scale(0.2)", opacity: 0.4 },
                    { transform: "scale(1)", opacity: 1 },
                ],
                { duration: appearDuration, easing: "cubic-bezier(0.22, 1.35, 0.36, 1)", fill: "forwards" }
            )

            const t = window.setTimeout(() => {
                timers.delete(t)
                exit(el, exitDuration)
            }, appearDuration * 0.5 + lifetime)
            timers.add(t)

            const active = live.filter((n) => !exiting.has(n))
            for (let i = 0; i < active.length - maxImages; i++) exit(active[i], Math.min(300, exitDuration))
        }

        // Shared by mouse, finger and auto-play: drop a card every "spacing" px
        const track = (clientX: number, clientY: number) => {
            const r = root.getBoundingClientRect()
            const x = clientX - r.left
            const y = clientY - r.top
            if (x < 0 || y < 0 || x > r.width || y > r.height) {
                last = null
                return
            }
            if (!last) {
                last = { x, y }
                return
            }
            const dx = x - last.x
            const dy = y - last.y
            if (Math.sqrt(dx * dx + dy * dy) >= spacing * sizeFactor()) {
                spawn(x, y)
                last = { x, y }
            }
        }

        const cleanups: (() => void)[] = []

        if (mode === "mouse") {
            const onMove = (e: PointerEvent) => {
                if (e.pointerType === "touch") return
                track(e.clientX, e.clientY)
            }
            window.addEventListener("pointermove", onMove, { passive: true })
            cleanups.push(() => window.removeEventListener("pointermove", onMove))
        } else if (mode !== "autoOnly") {
            // Finger: touchmove keeps firing while the page scrolls, so scrolling is never blocked
            const onTouchStart = (e: TouchEvent) => {
                last = null
                lastFinger = performance.now()
                const t = e.touches[0]
                if (t) track(t.clientX, t.clientY)
            }
            const onTouchMove = (e: TouchEvent) => {
                lastFinger = performance.now()
                const t = e.touches[0]
                if (t) track(t.clientX, t.clientY)
            }
            window.addEventListener("touchstart", onTouchStart, { passive: true })
            window.addEventListener("touchmove", onTouchMove, { passive: true })
            cleanups.push(() => {
                window.removeEventListener("touchstart", onTouchStart)
                window.removeEventListener("touchmove", onTouchMove)
            })
        }

        if (mode === "auto" || mode === "autoOnly") {
            // Auto-play: an invisible point wanders a looping path; pauses off-screen and while a finger is active
            let visible = true
            let raf = 0
            let prev = performance.now()
            let theta = 0
            let wasAuto = false
            const io =
                typeof IntersectionObserver !== "undefined"
                    ? new IntersectionObserver((entries) => {
                          visible = entries[0] ? entries[0].isIntersecting : true
                      })
                    : null
            if (io) io.observe(root)
            const loop = (now: number) => {
                raf = requestAnimationFrame(loop)
                const dt = Math.min(64, now - prev) / 1000
                prev = now
                const fingerActive = now - lastFinger < 1800
                if (!visible || document.hidden || fingerActive) {
                    wasAuto = false
                    return
                }
                const r = root.getBoundingClientRect()
                if (r.width < 10 || r.height < 10) return
                const rx = r.width * 0.34
                const ry = r.height * 0.3
                theta += (dt * autoSpeed * sizeFactor()) / Math.max(rx, ry)
                const x = r.left + r.width / 2 + rx * Math.sin(theta)
                const y = r.top + r.height / 2 + ry * Math.sin(theta * 1.5 + 0.6)
                if (!wasAuto) last = null
                wasAuto = true
                track(x, y)
            }
            raf = requestAnimationFrame(loop)
            cleanups.push(() => {
                cancelAnimationFrame(raf)
                if (io) io.disconnect()
            })
        }

        return () => {
            cleanups.forEach((fn) => fn())
            timers.forEach((t) => window.clearTimeout(t))
            timers.clear()
            live.slice().forEach(removeEl)
            exiting.clear()
        }
    }, [isStatic, reduceMotion, followPointer, canHover, touchMode, autoSpeed, mobileScale, listKey, imageWidth, imageHeight, sizeVariation, spacing, maxImages, lifetime, appearDuration, exitDuration, exitBlur, exitScale, radius])

    const preview: React.ReactNode[] = []
    if (isStatic && showPreview) {
        const count = Math.min(8, list.length)
        for (let i = 0; i < count; i++) {
            const a = Math.PI * (1.05 + (i / Math.max(1, count - 1)) * 0.9)
            const fade = 0.35 + (0.65 * i) / Math.max(1, count - 1)
            preview.push(
                <img
                    key={i}
                    src={list[i]}
                    alt=""
                    style={{
                        position: "absolute",
                        left: "calc(50% + " + Math.round(Math.cos(a) * 240 - imageWidth / 2) + "px)",
                        top: "calc(50% + " + Math.round(Math.sin(a) * 170 - imageHeight / 2) + "px)",
                        width: imageWidth,
                        height: imageHeight,
                        objectFit: "cover",
                        borderRadius: radius,
                        opacity: fade,
                        filter: "blur(" + Math.round((1 - fade) * exitBlur * 0.6) + "px)",
                    }}
                />
            )
        }
    }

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
                minWidth: 40,
                minHeight: 40,
                overflow: "hidden",
                pointerEvents: "none",
            }}
        >
            {preview}
        </div>
    )
}

addPropertyControls(ImageMouseTrail, {
    images: {
        type: ControlType.Array,
        title: "Images",
        control: { type: ControlType.ResponsiveImage },
    },
    imageWidth: { type: ControlType.Number, title: "Width", defaultValue: 110, min: 20, max: 600, step: 1, unit: "px" },
    imageHeight: { type: ControlType.Number, title: "Height", defaultValue: 130, min: 20, max: 600, step: 1, unit: "px" },
    sizeVariation: { type: ControlType.Number, title: "Size Mix", defaultValue: 12, min: 0, max: 50, step: 1, unit: "%" },
    spacing: { type: ControlType.Number, title: "Spacing", defaultValue: 90, min: 10, max: 400, step: 1, unit: "px", description: "Cursor distance between images." },
    maxImages: { type: ControlType.Number, title: "Max Images", defaultValue: 12, min: 1, max: 60, step: 1 },
    lifetime: { type: ControlType.Number, title: "Stay", defaultValue: 650, min: 0, max: 4000, step: 50, unit: "ms" },
    appearDuration: { type: ControlType.Number, title: "Pop In", defaultValue: 450, min: 50, max: 2000, step: 25, unit: "ms" },
    exitDuration: { type: ControlType.Number, title: "Fade Out", defaultValue: 700, min: 50, max: 3000, step: 25, unit: "ms" },
    exitBlur: { type: ControlType.Number, title: "Blur", defaultValue: 12, min: 0, max: 40, step: 1, unit: "px" },
    exitScale: { type: ControlType.Number, title: "Exit Scale", defaultValue: 0.85, min: 0.3, max: 1.2, step: 0.05 },
    radius: { type: ControlType.Number, title: "Radius", defaultValue: 2, min: 0, max: 60, step: 1, unit: "px" },
    touchMode: {
        type: ControlType.Enum,
        title: "Touch Devices",
        options: ["auto", "finger", "off"],
        optionTitles: ["Auto-play + Finger", "Finger Only", "Off"],
        defaultValue: "auto",
        description: "Phones and tablets have no hover.",
    },
    autoSpeed: {
        type: ControlType.Number,
        title: "Auto Speed",
        defaultValue: 260,
        min: 40,
        max: 1200,
        step: 10,
        unit: "px/s",
        hidden: (p: Props) => p.touchMode !== "auto",
    },
    mobileScale: { type: ControlType.Number, title: "Small Screens", defaultValue: 70, min: 30, max: 100, step: 5, unit: "%", description: "Card size below 810px wide." },
    followPointer: {
        type: ControlType.Boolean,
        title: "Follow Pointer",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
        description: "Off: no page-wide mouse/touch tracking; the trail auto-plays instead.",
    },
    showPreview: {
        type: ControlType.Boolean,
        title: "Canvas Preview",
        defaultValue: true,
        description: "Decorative only: hidden from screen readers and off with Reduce Motion. Created by [Cycloto](https://cycloto.com)",
    },
})
