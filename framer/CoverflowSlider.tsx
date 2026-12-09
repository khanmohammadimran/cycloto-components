import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { addPropertyControls, ControlType, RenderTarget, useIsStaticRenderer } from "framer"

// useLayoutEffect in the browser, useEffect while rendering on the server.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

// 3D Coverflow Slider by Cycloto (https://cycloto.com)
// A row of image cards you scroll through like flipping records. The card in
// the middle faces you; the cards on each side turn away in 3D, go grey and
// sink into the dark. It scrolls natively (touch swipe, trackpad, mouse drag)
// and snaps each card into the middle. Optional reflection, captions,
// arrows, dots and autoplay.
//
// CMS: put a Collection List on the page, add an Image inside its item and
// connect it to your image field (optionally a Text for the caption and a
// Link on the item). Then connect that Collection List in the slider's
// "CMS" setting. Each CMS item becomes one card.

interface ImageValue {
    src?: string
    srcSet?: string
    alt?: string
}

interface Item {
    image?: ImageValue
    title?: string
    link?: string
}

interface Props {
    items: Item[]
    cms?: React.ReactNode[]
    cardWidth: number
    ratio: number
    maxHeight: number
    radius: number
    tilt: number
    depth: number
    spacing: number
    centerGap: number
    shade: number
    grey: number
    fade: number
    reflection: boolean
    startImage: number
    captions: boolean
    captionFont: React.CSSProperties
    arrows: boolean
    dots: boolean
    autoplay: boolean
    interval: number
    duration: number
    pauseOnHover: boolean
    draggable: boolean
    uiColor: string
    background: string
    style?: React.CSSProperties
}

const IMG = "https://images.unsplash.com/photo-"
const Q = "?w=900&q=80&auto=format&fit=crop"

// Demo cards, used only when the Cards list is empty.
const DEFAULT_ITEMS: Item[] = [
    { image: { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Pink and teal liquid paint swirl" }, title: "Liquid Colour" },
    { image: { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall" }, title: "Vintage Road Bike" },
    { image: { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk" }, title: "Night Drive" },
    { image: { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave" }, title: "Violet Wave" },
    { image: { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing" }, title: "The Peloton" },
    { image: { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light" }, title: "Golden Hour" },
]

function clamp(v: number, lo: number, hi: number) {
    return Math.min(hi, Math.max(lo, v))
}

// Smooth in-out curve for each slide: cubic-bezier(0.65, 0, 0.35, 1)
function bezier(x1: number, y1: number, x2: number, y2: number) {
    const f = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t
    const df = (a: number, b: number, t: number) => 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t
    return (x: number) => {
        if (x <= 0) return 0
        if (x >= 1) return 1
        let t = x
        for (let k = 0; k < 8; k++) {
            const e = f(x1, x2, t) - x
            const d = df(x1, x2, t)
            if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break
            t -= e / d
        }
        return f(y1, y2, t)
    }
}
const EASE = bezier(0.65, 0, 0.35, 1)

// Show the focus ring only for keyboard users. Older browsers without
// :focus-visible get a plain :focus ring instead (checked, not guessed).
const FOCUS_SELECTOR =
    typeof CSS !== "undefined" && CSS.supports && CSS.supports("selector(:focus-visible)")
        ? ":focus-visible"
        : ":focus"

interface Layout {
    w: number
    h: number
    small: boolean
    cardW: number
    cardH: number
    step: number
    push: number
    tilt: number
    persp: number
    depth: number
    yOff: number
}

// Where one card sits: d = how far it is from the middle, in cards
// (0 = middle, 1 = next one, -1 = previous one...).
function cardLook(i: number, pos: number, L: Layout, shadeMax: number, grey: number) {
    const d = i - pos
    const ad = Math.abs(d)
    const sgn = d < 0 ? -1 : 1
    const a = Math.min(ad, 1)
    const xv = sgn * (ad * L.step + a * L.push)
    const hidden = Math.abs(xv) - L.cardW > L.w / 2 + L.step
    const rot = -sgn * L.tilt * a
    const z = -L.depth * a - Math.max(0, ad - 1) * 30
    // translateX(-d*step) moves the card to the middle so the 3D perspective
    // is seen from the centre of the slider, then it moves out to its place.
    const transform =
        "translateX(" + (-d * L.step).toFixed(2) + "px) perspective(" + L.persp.toFixed(0) + "px) translateX(" +
        xv.toFixed(2) + "px) translateZ(" + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg)"
    const shade = Math.min(0.92, shadeMax * (a + Math.max(0, ad - 1) * 0.15))
    const filter = grey > 0 ? "grayscale(" + (grey * a).toFixed(0) + "%)" : "none"
    return { transform, zIndex: 1000 - Math.round(ad * 10), shade, filter, hidden, side: ad > 0.5 }
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
            d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
)

/**
 * 3D Coverflow Slider
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 640
 */
export default function CoverflowSlider(props: Props) {
    const {
        items = [],
        cms = [],
        cardWidth = 420,
        ratio = 0.8,
        maxHeight = 74,
        radius = 16,
        tilt = 58,
        depth = 240,
        spacing = 34,
        centerGap = 36,
        shade = 55,
        grey = 80,
        fade = 10,
        reflection = true,
        startImage = 0,
        captions = true,
        captionFont = {},
        arrows = true,
        dots = true,
        autoplay = false,
        interval = 3,
        duration = 0.75,
        pauseOnHover = true,
        draggable = true,
        uiColor = "#FFFFFF",
        background = "#0F1013",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = !!useReducedMotion()
    const uid = "cfs" + React.useId().replace(/[^a-zA-Z0-9]/g, "")

    // Cards come from a connected CMS Collection List, else from the Cards
    // list in the panel, else from the demo set.
    const cmsSlot = (Array.isArray(cms) ? cms : [cms]).filter(Boolean)
    const fromCms = cmsSlot.length > 0
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const slotRef = useRef<HTMLDivElement>(null)
    const [cmsItems, setCmsItems] = useState<Item[]>([])
    const picked = (items || []).filter((it) => it && it.image && it.image.src)
    const list = fromCms ? cmsItems : picked.length ? picked : DEFAULT_ITEMS
    const n = list.length
    const startIdx =
        n === 0 ? 0 : startImage >= 1 && startImage <= n ? Math.round(startImage) - 1 : Math.floor((n - 1) / 2)

    const rootRef = useRef<HTMLDivElement>(null)
    const trackRef = useRef<HTMLDivElement>(null)
    const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
    const inView = useInView(rootRef, { amount: 0.1 })

    // Before the first measure, and on the Framer canvas, the row is placed
    // with a plain shift; once live, real scrolling takes over.
    const [live, setLive] = useState(false)
    const [size, setSize] = useState({ w: 1200, h: 560 })
    const [active, setActive] = useState(startIdx)
    const activeRef = useRef(startIdx)
    const posRef = useRef(startIdx)
    const tweenRef = useRef<null | { from: number; to: number; idx: number; start: number; dur: number }>(null)
    const rafRef = useRef(0)
    const draggingRef = useRef(false)
    const suppressClickRef = useRef(false)
    const holdUntilRef = useRef(0)
    const [hovered, setHovered] = useState(false)
    const [interacted, setInteracted] = useState(0) // bumps the autoplay timer

    // CMS cards arrive just after the first render: when the slider goes
    // from no cards to some, start on the right card.
    const [prevN, setPrevN] = useState(n)
    if (prevN !== n) {
        setPrevN(n)
        if (prevN === 0 && n > 0) {
            activeRef.current = startIdx
            posRef.current = startIdx
            setActive(startIdx)
        }
    }

    // ---------- CMS: read the cards from the connected Collection List ----------
    useEffect(() => {
        const root = slotRef.current
        if (!fromCms || !root) return
        let raf = 0
        const read = () => {
            raf = 0
            const next = readCmsItems(root)
            setCmsItems((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
        }
        read()
        if (typeof MutationObserver === "undefined") return
        const observer = new MutationObserver(() => {
            if (!raf) raf = requestAnimationFrame(read)
        })
        observer.observe(root, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["src", "srcset", "href", "alt"],
        })
        return () => {
            observer.disconnect()
            cancelAnimationFrame(raf)
        }
    }, [fromCms])

    // ---------- Sizes ----------
    useEffect(() => {
        const el = trackRef.current
        if (!el) return
        // offsetWidth/Height are the real layout size. getBoundingClientRect
        // would be shrunk when the Framer canvas is zoomed out.
        const read = () => {
            const w = el.offsetWidth
            const h = el.offsetHeight
            if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
        }
        read()
        if (typeof ResizeObserver === "undefined") return
        const observer = new ResizeObserver(read)
        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    const small = size.w < 810
    const safeRatio = clamp(ratio || 0.8, 0.2, 5)
    let cardW = Math.min(Math.max(60, cardWidth), size.w * (small ? 0.58 : 0.4))
    let cardH = cardW / safeRatio
    const maxH = size.h * (clamp(maxHeight, 10, 100) / 100) * (reflection ? 0.88 : 1)
    if (cardH > maxH) {
        cardH = maxH
        cardW = cardH * safeRatio
    }
    cardW = Math.max(40, cardW)
    cardH = Math.max(40, cardH)
    const tiltDeg = clamp(tilt, 0, 85)
    const tiltRad = (tiltDeg * Math.PI) / 180
    const step = Math.max(8, cardW * (clamp(spacing, 5, 150) / 100) * (small ? 0.8 : 1))
    const gap = small ? centerGap * 0.3 : centerGap
    const persp = Math.max(700, cardW * 3.2)
    const dep = Math.max(0, depth) * (small ? 0.7 : 1)
    // Extra push so the first side card clears the middle card. Cards further
    // back look closer to the middle, so that is made up for. On phones the
    // side cards tuck in closer so they still peek in.
    const clear = small
        ? cardW / 2 + gap + (cardW / 2) * Math.cos(tiltRad) * 0.6
        : (cardW / 2 + gap + (cardW / 2) * Math.cos(tiltRad)) * ((persp + dep) / persp)
    const L: Layout = {
        w: size.w,
        h: size.h,
        small,
        cardW,
        cardH,
        step,
        push: Math.max(0, clear - step),
        tilt: tiltDeg,
        persp,
        depth: dep,
        yOff: reflection ? -cardH * 0.08 : 0,
    }
    const LRef = useRef(L)
    LRef.current = L
    const shadeMax = clamp(shade, 0, 100) / 100
    const greyPct = clamp(grey, 0, 100)
    const lookRef = useRef({ shadeMax, greyPct })
    lookRef.current = { shadeMax, greyPct }

    // ---------- Drawing (straight to the DOM while scrolling) ----------
    const paint = () => {
        const track = trackRef.current
        const Lc = LRef.current
        if (!track) return
        const pos = track.scrollLeft / Lc.step
        posRef.current = pos
        const lk = lookRef.current
        cardRefs.current.forEach((el, i) => {
            if (!el) return
            const c = cardLook(i, pos, Lc, lk.shadeMax, lk.greyPct)
            el.style.visibility = c.hidden ? "hidden" : ""
            if (c.hidden) return
            el.style.transform = c.transform
            el.style.zIndex = String(c.zIndex)
            el.classList.toggle("side", c.side)
            el.querySelectorAll<HTMLElement>(".cf-shade").forEach((s) => (s.style.opacity = c.shade.toFixed(3)))
            el.querySelectorAll<HTMLElement>("img").forEach((im) => (im.style.filter = c.filter))
        })
        const a = Math.round(clamp(pos, 0, n - 1))
        if (a !== activeRef.current) {
            activeRef.current = a
            setActive(a)
        }
    }
    const paintRef = useRef(paint)
    paintRef.current = paint

    const frame = () => {
        rafRef.current = 0
        const t = tweenRef.current
        const track = trackRef.current
        if (t && track) {
            const k = Math.min(1, (performance.now() - t.start) / Math.max(1, t.dur))
            track.scrollLeft = t.from + (t.to - t.from) * EASE(k)
            if (k >= 1) {
                tweenRef.current = null
                track.style.scrollSnapType = "x mandatory"
                setInteracted((v) => v + 1)
            } else schedule()
        }
        paintRef.current()
    }
    const frameRef = useRef(frame)
    frameRef.current = frame
    const schedule = () => {
        if (!rafRef.current) rafRef.current = requestAnimationFrame(() => frameRef.current())
    }

    // ---------- Moving ----------
    const goTo = (target: number) => {
        const track = trackRef.current
        const Lc = LRef.current
        if (!track || isStatic || n === 0) return
        const i = clamp(Math.round(target), 0, n - 1)
        const to = i * Lc.step
        const from = track.scrollLeft
        if (reduceMotion || Math.abs(to - from) < 1) {
            tweenRef.current = null
            track.style.scrollSnapType = "x mandatory"
            track.scrollLeft = to
            paintRef.current()
            return
        }
        const dist = Math.abs(to - from) / Lc.step
        // Snap points are switched off while we glide, then back on.
        track.style.scrollSnapType = "none"
        tweenRef.current = {
            from,
            to,
            idx: i,
            start: performance.now(),
            dur: Math.max(0.05, duration) * 1000 * Math.min(2.2, 0.75 + dist * 0.25),
        }
        schedule()
    }
    const currentTarget = () => (tweenRef.current ? tweenRef.current.idx : activeRef.current)
    const hold = () => {
        holdUntilRef.current = performance.now() + 4000
        setInteracted((v) => v + 1)
    }

    // Go live after the first measure: switch to real scrolling and put the
    // same card in the middle. Re-run whenever the sizes change.
    useIsoLayoutEffect(() => {
        if (isStatic) return
        const track = trackRef.current
        if (!track) return
        tweenRef.current = null
        track.style.scrollSnapType = "x mandatory"
        const want = activeRef.current * L.step
        let tries = 0
        let raf = 0
        const place = () => {
            track.scrollLeft = want
            // The scroller may not accept the position on the very first frame.
            if (Math.abs(track.scrollLeft - want) > 1 && tries++ < 30) {
                raf = requestAnimationFrame(place)
                return
            }
            paintRef.current()
        }
        if (!live) setLive(true)
        place()
        return () => cancelAnimationFrame(raf)
    }, [isStatic, live, L.step, L.cardW, L.w, n])

    // Repaint after any setting changes.
    useEffect(() => {
        if (live && !isStatic) paintRef.current()
    })

    // A different number of cards: keep the active one in range.
    useEffect(() => {
        if (activeRef.current > n - 1) {
            activeRef.current = n - 1
            setActive(n - 1)
        }
    }, [n])

    useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

    // ---------- Autoplay (only on screen, never while being used) ----------
    useEffect(() => {
        if (isStatic || !autoplay || reduceMotion || !inView || !live) return
        if (pauseOnHover && hovered) return
        if (typeof document !== "undefined" && document.hidden) return
        const wait = Math.max(Math.max(0.3, interval) * 1000, holdUntilRef.current - performance.now())
        const id = setTimeout(() => {
            if (draggingRef.current || tweenRef.current) return setInteracted((v) => v + 1)
            goTo(activeRef.current >= n - 1 ? 0 : activeRef.current + 1)
        }, wait)
        return () => clearTimeout(id)
    }, [isStatic, autoplay, reduceMotion, inView, live, pauseOnHover, hovered, interval, active, interacted, n])

    useEffect(() => {
        if (isStatic) return
        const onVis = () => setInteracted((v) => v + 1)
        document.addEventListener("visibilitychange", onVis)
        return () => document.removeEventListener("visibilitychange", onVis)
    }, [isStatic])

    // ---------- Input ----------
    const drag = useRef({ x: 0, start: 0, lastX: 0, lastT: 0, v: 0, moved: false, id: -1 })

    const onPointerDown = (e: React.PointerEvent) => {
        if (!draggable || isStatic || e.pointerType !== "mouse" || e.button !== 0) return
        const track = trackRef.current
        if (!track) return
        tweenRef.current = null
        const d = drag.current
        d.x = e.clientX
        d.start = track.scrollLeft
        d.lastX = e.clientX
        d.lastT = performance.now()
        d.v = 0
        d.moved = false
        d.id = e.pointerId
        draggingRef.current = true
    }
    const onPointerMove = (e: React.PointerEvent) => {
        const d = drag.current
        const track = trackRef.current
        if (!draggingRef.current || e.pointerId !== d.id || !track) return
        const dx = e.clientX - d.x
        if (!d.moved && Math.abs(dx) > 4) {
            d.moved = true
            track.style.scrollSnapType = "none"
            track.style.cursor = "grabbing"
            track.setPointerCapture(e.pointerId)
        }
        if (!d.moved) return
        const now = performance.now()
        d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT)
        d.lastX = e.clientX
        d.lastT = now
        // Cards travel further on screen than the scroll distance, so the
        // drag is scaled to make the cards follow the mouse.
        const Lc = LRef.current
        track.scrollLeft = d.start - dx * (Lc.step / (Lc.step + Lc.push))
    }
    const onPointerUp = (e: React.PointerEvent) => {
        const d = drag.current
        const track = trackRef.current
        if (!draggingRef.current || e.pointerId !== d.id || !track) return
        draggingRef.current = false
        track.style.cursor = ""
        if (!d.moved) return
        // A drag ends in a click on the card under the mouse: ignore that one.
        suppressClickRef.current = true
        setTimeout(() => (suppressClickRef.current = false), 0)
        hold()
        const Lc = LRef.current
        const fling = clamp((-d.v * 160) / (Lc.step + Lc.push), -2, 2)
        goTo(track.scrollLeft / Lc.step + fling)
    }

    const stopGlide = () => {
        const track = trackRef.current
        if (tweenRef.current && track) {
            tweenRef.current = null
            track.style.scrollSnapType = "x mandatory"
        }
        hold()
    }

    const onKeyDown = (e: React.KeyboardEvent) => {
        let to = -1
        if (e.key === "ArrowRight") to = currentTarget() + 1
        else if (e.key === "ArrowLeft") to = currentTarget() - 1
        else if (e.key === "Home") to = 0
        else if (e.key === "End") to = n - 1
        else return
        e.preventDefault()
        hold()
        goTo(to)
    }

    const onCardClick = (i: number) => {
        if (suppressClickRef.current) return
        const it = list[i]
        if (i === activeRef.current && it && it.link) {
            // The middle card opens its link (if it has one).
            if (typeof window !== "undefined") window.location.href = it.link
            return
        }
        hold()
        goTo(i)
    }

    // Keep keyboard focus on the middle card while moving with the keys.
    useEffect(() => {
        const root = rootRef.current
        if (!root || isStatic) return
        const focused = document.activeElement as HTMLElement | null
        if (focused && root.contains(focused) && focused.classList.contains("cf-card")) {
            const el = cardRefs.current[active]
            if (el && el !== focused) el.focus({ preventScroll: true })
        }
    }, [active, isStatic])

    // ---------- Render ----------
    const padW = Math.max(0, (L.w - L.step) / 2)
    const renderPos = live && !isStatic ? posRef.current : startIdx
    const shifted = !live || isStatic
    const fadeP = clamp(fade, 0, 45)
    const mask =
        fadeP > 0
            ? "linear-gradient(90deg, transparent 0%, #000 " + fadeP + "%, #000 " + (100 - fadeP) + "%, transparent 100%)"
            : undefined
    const current = list[clamp(active, 0, n - 1)]
    const showBar = captions || arrows || dots

    const css =
        "." + uid + " .cf-track::-webkit-scrollbar{display:none}" +
        "." + uid + " .cf-card.side:hover .cf-shade{opacity:" + (shadeMax * 0.45).toFixed(3) + " !important}" +
        "." + uid + " button" + FOCUS_SELECTOR + "{outline:2px solid " + uiColor + ";outline-offset:4px}" +
        "." + uid + " .cf-arrow:not([disabled]):hover{opacity:1 !important;transform:scale(1.06)}" +
        "." + uid + " .cf-dot:not([aria-current]):hover{opacity:0.7 !important}"

    return (
        <div
            ref={rootRef}
            className={uid}
            role="region"
            aria-roledescription="carousel"
            aria-label="Image cover flow"
            onKeyDown={onKeyDown}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                position: "relative",
                width: 1200,
                height: 640,
                ...style,
                background,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
            }}
        >
            <style>{css}</style>
            {fromCms && (
                // The connected Collection List renders here, hidden. Its
                // images, texts and links are read into the cards.
                <div
                    ref={slotRef}
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: "100%",
                        height: 0,
                        overflow: "hidden",
                        visibility: "hidden",
                        pointerEvents: "none",
                    }}
                >
                    {cmsSlot}
                </div>
            )}
            {fromCms && n === 0 && onCanvas && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 24,
                        textAlign: "center",
                        color: uiColor,
                        opacity: 0.7,
                        fontSize: 14,
                        lineHeight: 1.5,
                    }}
                >
                    Collection List connected, but no images found yet. Add an Image inside its item and
                    connect it to your CMS image field.
                </div>
            )}
            <div
                ref={trackRef}
                className="cf-track"
                onScroll={() => {
                    if (live && !isStatic) schedule()
                }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onTouchStart={stopGlide}
                onWheel={stopGlide}
                style={{
                    position: "relative",
                    flex: "1 1 auto",
                    minHeight: 0,
                    overflowX: shifted ? "hidden" : "auto",
                    overflowY: "hidden",
                    scrollSnapType: shifted ? "none" : "x mandatory",
                    scrollbarWidth: "none",
                    overscrollBehaviorX: "contain",
                    cursor: draggable && !isStatic ? "grab" : undefined,
                    WebkitMaskImage: mask,
                    maskImage: mask,
                }}
            >
                <div
                    style={{
                        display: "flex",
                        height: "100%",
                        width: "max-content",
                        transform: shifted ? "translateX(" + (-startIdx * L.step).toFixed(2) + "px)" : undefined,
                    }}
                >
                    <div style={{ flex: "0 0 auto", width: padW }} />
                    {list.map((it, i) => {
                        const c = cardLook(i, renderPos, L, shadeMax, greyPct)
                        const img = it.image || {}
                        const label = it.title || img.alt || "Image " + (i + 1)
                        const isActive = i === active
                        return (
                            <div
                                key={i}
                                style={{
                                    position: "relative",
                                    flex: "0 0 auto",
                                    width: L.step,
                                    height: "100%",
                                    scrollSnapAlign: "center",
                                    scrollSnapStop: "always",
                                }}
                            >
                                <button
                                    type="button"
                                    ref={(el) => {
                                        cardRefs.current[i] = el
                                    }}
                                    className={"cf-card" + (c.side ? " side" : "")}
                                    tabIndex={isActive ? 0 : -1}
                                    aria-label={
                                        isActive
                                            ? it.link
                                                ? "Open " + label
                                                : label + ", image " + (i + 1) + " of " + n
                                            : "Show " + label
                                    }
                                    aria-current={isActive ? "true" : undefined}
                                    onClick={() => onCardClick(i)}
                                    style={{
                                        position: "absolute",
                                        left: "50%",
                                        top: "50%",
                                        width: L.cardW,
                                        height: L.cardH,
                                        marginLeft: -L.cardW / 2,
                                        marginTop: -L.cardH / 2 + L.yOff,
                                        padding: 0,
                                        border: 0,
                                        borderRadius: radius,
                                        background: "transparent",
                                        cursor: "pointer",
                                        transformOrigin: "50% 50%",
                                        transform: c.transform,
                                        zIndex: c.zIndex,
                                        visibility: c.hidden ? "hidden" : undefined,
                                        WebkitTapHighlightColor: "transparent",
                                    }}
                                >
                                    <span
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            overflow: "hidden",
                                            borderRadius: radius,
                                            background: "#1b1d22",
                                        }}
                                    >
                                        <CardImage img={img} alt={img.alt || ""} filter={c.filter} isStatic={isStatic} flip={false} h={L.cardH} />
                                        <span
                                            className="cf-shade"
                                            style={{
                                                position: "absolute",
                                                inset: 0,
                                                background: "#000",
                                                opacity: c.shade,
                                                pointerEvents: "none",
                                                transition: "opacity 0.25s",
                                            }}
                                        />
                                    </span>
                                    {reflection && (
                                        <span
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                left: 0,
                                                right: 0,
                                                top: "100%",
                                                marginTop: 8,
                                                height: L.cardH * 0.42,
                                                overflow: "hidden",
                                                borderRadius: radius,
                                                pointerEvents: "none",
                                                WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.32), transparent 88%)",
                                                maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.32), transparent 88%)",
                                            }}
                                        >
                                            <CardImage img={img} alt="" filter={c.filter} isStatic={isStatic} flip={true} h={L.cardH} />
                                            <span
                                                className="cf-shade"
                                                style={{
                                                    position: "absolute",
                                                    inset: 0,
                                                    background: "#000",
                                                    opacity: c.shade,
                                                    pointerEvents: "none",
                                                }}
                                            />
                                        </span>
                                    )}
                                </button>
                            </div>
                        )
                    })}
                    <div style={{ flex: "0 0 auto", width: padW }} />
                </div>
            </div>

            {showBar && (
                <div
                    style={{
                        flex: "0 0 auto",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 14,
                        padding: "0 16px 26px",
                    }}
                >
                    {captions && (
                        <div style={{ minHeight: "1.4em", textAlign: "center" }} aria-hidden="true">
                            <motion.div
                                key={active + "|" + (current && current.title)}
                                initial={isStatic || reduceMotion ? false : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={isStatic ? { duration: 0 } : { duration: 0.3 }}
                                style={{
                                    fontSize: 15,
                                    fontWeight: 500,
                                    lineHeight: "1.4em",
                                    letterSpacing: "0.01em",
                                    ...captionFont,
                                    color: uiColor,
                                }}
                            >
                                {(current && current.title) || ""}
                            </motion.div>
                        </div>
                    )}
                    {(arrows || dots) && (
                        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                            {arrows && (
                                <ArrowButton
                                    dir="left"
                                    color={uiColor}
                                    disabled={active <= 0}
                                    onClick={() => {
                                        hold()
                                        goTo(currentTarget() - 1)
                                    }}
                                />
                            )}
                            {dots && (
                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                    {list.map((_, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            className="cf-dot"
                                            aria-label={"Go to image " + (i + 1)}
                                            aria-current={i === active ? "true" : undefined}
                                            onClick={() => {
                                                hold()
                                                goTo(i)
                                            }}
                                            style={{
                                                height: 6,
                                                width: i === active ? 20 : 6,
                                                borderRadius: 999,
                                                border: "none",
                                                padding: 0,
                                                cursor: "pointer",
                                                background: uiColor,
                                                opacity: i === active ? 0.95 : 0.35,
                                                transition: isStatic ? "none" : "width 0.3s, opacity 0.3s",
                                            }}
                                        />
                                    ))}
                                </div>
                            )}
                            {arrows && (
                                <ArrowButton
                                    dir="right"
                                    color={uiColor}
                                    disabled={active >= n - 1}
                                    onClick={() => {
                                        hold()
                                        goTo(currentTarget() + 1)
                                    }}
                                />
                            )}
                        </div>
                    )}
                </div>
            )}

            <div
                aria-live="polite"
                style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                    whiteSpace: "nowrap",
                }}
            >
                {current ? "Image " + (active + 1) + " of " + n + (current.title ? ": " + current.title : "") : ""}
            </div>
        </div>
    )
}

// Reads the cards out of the rendered Collection List: one card per item.
// Image = the first image in the item, Caption = its text, Link = its link.
function readCmsItems(root: HTMLElement): Item[] {
    const imgs = Array.from(root.querySelectorAll("img"))
    if (!imgs.length) return []
    let groups: Element[]
    if (imgs.length === 1) groups = [root]
    else {
        // The smallest box holding every image is the list; its children are the items.
        let box: Element = imgs[0].parentElement || root
        while (box !== root && !imgs.every((im) => box.contains(im))) box = box.parentElement || root
        groups = Array.from(box.children).filter((c) => c.tagName === "IMG" || c.querySelector("img"))
        if (groups.length < 2) groups = imgs
    }
    const out: Item[] = []
    groups.forEach((g) => {
        const im = (g.tagName === "IMG" ? g : g.querySelector("img")) as HTMLImageElement | null
        if (!im || !im.getAttribute("src")) return
        const up = g.closest("a")
        const a = (up && root.contains(up) ? up : g.querySelector("a")) as HTMLAnchorElement | null
        const title = g.tagName === "IMG" ? "" : (g.textContent || "").replace(/\s+/g, " ").trim()
        out.push({
            image: { src: im.src, srcSet: im.getAttribute("srcset") || undefined, alt: im.getAttribute("alt") || "" },
            title,
            link: a && a.getAttribute("href") ? a.href : undefined,
        })
    })
    return out
}

// A card picture. It fades in once loaded, which also makes every browser
// redraw a tilted card as soon as its picture arrives.
function CardImage(p: { img: ImageValue; alt: string; filter: string; isStatic: boolean; flip: boolean; h: number }) {
    const show = (el: HTMLImageElement | null) => {
        if (el && el.complete) el.style.opacity = "1"
    }
    return (
        <img
            ref={show}
            src={p.img.src}
            srcSet={p.img.srcSet}
            alt={p.alt}
            draggable={false}
            decoding="async"
            onLoad={(e) => (e.currentTarget.style.opacity = "1")}
            onError={(e) => (e.currentTarget.style.opacity = "1")}
            style={{
                position: "absolute",
                left: 0,
                width: "100%",
                height: p.flip ? p.h : "100%",
                top: p.flip ? undefined : 0,
                bottom: p.flip ? 0 : undefined,
                objectFit: "cover",
                display: "block",
                pointerEvents: "none",
                transform: p.flip ? "scaleY(-1)" : undefined,
                filter: p.filter,
                opacity: p.isStatic ? 1 : 0,
                transition: p.isStatic ? "none" : "opacity 0.45s",
            }}
        />
    )
}

function ArrowButton(p: { dir: "left" | "right"; color: string; disabled: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            className="cf-arrow"
            aria-label={p.dir === "left" ? "Previous image" : "Next image"}
            disabled={p.disabled}
            onClick={p.onClick}
            style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                border: "1px solid " + p.color,
                color: p.color,
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
                cursor: p.disabled ? "default" : "pointer",
                opacity: p.disabled ? 0.25 : 0.8,
                transition: "opacity 0.2s, transform 0.2s",
            }}
        >
            <Chevron dir={p.dir} />
        </button>
    )
}

addPropertyControls(CoverflowSlider, {
    cms: {
        type: ControlType.Array,
        title: "CMS",
        maxCount: 1,
        control: { type: ControlType.ComponentInstance },
        description: "Optional. Connect a Collection List to use CMS images (Image + optional Text and Link in its item).",
    },
    items: {
        type: ControlType.Array,
        title: "Cards",
        maxCount: 30,
        hidden: (p: Props) => (Array.isArray(p.cms) ? p.cms.length > 0 : !!p.cms),
        control: {
            type: ControlType.Object,
            controls: {
                image: { type: ControlType.ResponsiveImage, title: "Image" },
                title: { type: ControlType.String, title: "Caption", defaultValue: "" },
                link: { type: ControlType.Link, title: "Link" },
            },
        },
    },
    cardWidth: {
        type: ControlType.Number,
        title: "Card Width",
        description: "Widest a card can be.",
        defaultValue: 420,
        min: 80,
        max: 1200,
        step: 1,
        unit: "px",
    },
    ratio: {
        type: ControlType.Number,
        title: "Card Ratio",
        description: "Width ÷ height. 0.8 = portrait, 1 = square, 1.5 = landscape.",
        defaultValue: 0.8,
        min: 0.4,
        max: 2.5,
        step: 0.01,
    },
    maxHeight: {
        type: ControlType.Number,
        title: "Max Height",
        description: "Tallest a card can be, as % of the slider.",
        defaultValue: 74,
        min: 20,
        max: 100,
        step: 1,
        unit: "%",
    },
    radius: {
        type: ControlType.Number,
        title: "Radius",
        defaultValue: 16,
        min: 0,
        max: 80,
        step: 1,
        unit: "px",
    },
    tilt: {
        type: ControlType.Number,
        title: "Tilt",
        description: "How far the side cards turn away.",
        defaultValue: 58,
        min: 0,
        max: 85,
        step: 1,
        unit: "°",
    },
    depth: {
        type: ControlType.Number,
        title: "Depth",
        description: "How far the side cards sink back.",
        defaultValue: 240,
        min: 0,
        max: 800,
        step: 5,
        unit: "px",
    },
    spacing: {
        type: ControlType.Number,
        title: "Side Spacing",
        description: "How close the side cards stack. Smaller = tighter.",
        defaultValue: 34,
        min: 5,
        max: 150,
        step: 1,
        unit: "%",
    },
    centerGap: {
        type: ControlType.Number,
        title: "Center Gap",
        description: "Space between the middle card and its neighbours.",
        defaultValue: 36,
        min: 0,
        max: 200,
        step: 1,
        unit: "px",
    },
    shade: {
        type: ControlType.Number,
        title: "Side Shade",
        description: "How much darker the side cards get.",
        defaultValue: 55,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
    },
    grey: {
        type: ControlType.Number,
        title: "Side Grey",
        description: "How grey the side cards get. 0 = full colour.",
        defaultValue: 80,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
    },
    fade: {
        type: ControlType.Number,
        title: "Side Fade",
        description: "Fades the far left and right into the background.",
        defaultValue: 10,
        min: 0,
        max: 45,
        step: 1,
        unit: "%",
    },
    reflection: {
        type: ControlType.Boolean,
        title: "Reflection",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    startImage: {
        type: ControlType.Number,
        title: "Start Card",
        description: "Which card starts in the middle. 0 = the middle one.",
        defaultValue: 0,
        min: 0,
        max: 30,
        step: 1,
        displayStepper: true,
    },
    captions: {
        type: ControlType.Boolean,
        title: "Captions",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    captionFont: {
        type: ControlType.Font,
        title: "Caption Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, lineHeight: "1.4em", letterSpacing: "0.01em" },
        hidden: (p: Props) => !p.captions,
    },
    arrows: {
        type: ControlType.Boolean,
        title: "Arrows",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    dots: {
        type: ControlType.Boolean,
        title: "Dots",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    autoplay: {
        type: ControlType.Boolean,
        title: "Autoplay",
        defaultValue: false,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    interval: {
        type: ControlType.Number,
        title: "Pause",
        description: "Seconds each card stays in the middle.",
        defaultValue: 3,
        min: 0.3,
        max: 15,
        step: 0.1,
        unit: "s",
        hidden: (p: Props) => !p.autoplay,
    },
    pauseOnHover: {
        type: ControlType.Boolean,
        title: "Hover Pause",
        defaultValue: true,
        enabledTitle: "Yes",
        disabledTitle: "No",
        hidden: (p: Props) => !p.autoplay,
    },
    duration: {
        type: ControlType.Number,
        title: "Slide Time",
        defaultValue: 0.75,
        min: 0.1,
        max: 3,
        step: 0.05,
        unit: "s",
    },
    draggable: {
        type: ControlType.Boolean,
        title: "Mouse Drag",
        description: "Touch and trackpad scrolling always work.",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    uiColor: {
        type: ControlType.Color,
        title: "UI Color",
        defaultValue: "#FFFFFF",
    },
    background: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#0F1013",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
