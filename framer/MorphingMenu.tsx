import * as React from "react"
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { motion, AnimatePresence } from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Morphing Menu by Cycloto · https://cycloto.com

// Morphing Menu: logo left, hamburger right. The button morphs into a
// side panel; hovering a link slides its image up in a preview card.

const EASE_MORPH: [number, number, number, number] = [0.76, 0, 0.24, 1]
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]
const PHONE = 810

type ImageValue = { src?: string; srcSet?: string; alt?: string } | undefined
type Item = { title?: string; link?: string; newTab?: boolean; image?: ImageValue; caption?: string }
type Rect = { top: number; left: number; right: number; bottom: number; height: number }

const DEF = {
    button: { size: 44, radius: 100, fill: "#FFFFFF", closeFill: "#FF8A1F", labelGap: 12 },
    links: { color: "#111111", gap: 2, sizePhone: 36, hoverFill: "rgba(0, 0, 0, 0.05)", dimOpacity: 0.35, closeOnClick: true },
    panel: { fill: "#FFFFFF", labelColor: "#111111", width: 560, inset: 10, radius: 20, padding: 24 },
    preview: { show: true, fill: "#EAEAEA", captionColor: "#FFFFFF", keepLast: false },
    card: { show: true, title: "Contact", link: "", image: undefined as ImageValue, minHeight: 200, radius: 14, padding: 16, textColor: "#FFFFFF", arrowFill: "#FFFFFF", arrowColor: "#111111" },
    backdrop: { color: "rgba(0, 0, 0, 0.35)", blur: 4 },
    animation: { duration: 0.8, stagger: 0.05, imageDuration: 0.7 },
}

interface Props {
    style?: React.CSSProperties
    logoImage?: ImageValue
    logoText: string
    logoShowText: boolean
    logoGap: number
    logoHeight: number
    logoColor: string
    logoFont?: React.CSSProperties
    logoLink?: string
    barPadding: number
    barPaddingPhone: number
    showLabel: boolean
    labelText: string
    closeText: string
    labelColor: string
    labelFont?: React.CSSProperties
    button?: Partial<typeof DEF.button>
    lineCount: string
    line1: number
    line2: number
    line3: number
    lineAlign: string
    lineLength: number
    lineThickness: number
    lineGap: number
    lineColor: string
    closeLineColor: string
    items: Item[]
    linkFont?: React.CSSProperties
    links?: Partial<typeof DEF.links>
    panel?: Partial<typeof DEF.panel>
    preview?: Partial<typeof DEF.preview>
    card?: Partial<typeof DEF.card>
    backdrop?: Partial<typeof DEF.backdrop>
    animation?: Partial<typeof DEF.animation>
    zIndex: number
    canvasOpen: boolean
    canvasHover: number
    canvasHeight: number
}

function clamp(v: number, min: number, max: number) {
    return Math.min(Math.max(v, min), Math.max(min, max))
}
function px(n: number) {
    return Math.round(n * 10) / 10 + "px"
}

type Motion = {
    opacity?: number
    x?: number
    y?: number | string
    scale?: number
    rotate?: number
    top?: number
    left?: string
    width?: string
    zIndex?: number
    clipPath?: string
    backgroundColor?: string
    transition?: Transition
}
type Transition = { duration?: number; delay?: number; ease?: [number, number, number, number] }
type BoxProps = Omit<React.AllHTMLAttributes<HTMLElement>, "style"> & {
    tag: keyof typeof MOTION_TAGS
    still: boolean
    boxRef?: React.Ref<HTMLElement>
    style?: React.CSSProperties
    initial?: false | Motion
    animate?: Motion
    exit?: Motion
    transition?: Transition
}

const MOTION_TAGS = { div: motion.div, span: motion.span, li: motion.li, a: motion.a, img: motion.img }

// The finished look of an animation, written as plain CSS.
function stillStyle(style: React.CSSProperties | undefined, to: Motion = {}): React.CSSProperties {
    const { x, y, scale, rotate, transition, ...css } = to
    const parts: string[] = []
    if (x) parts.push("translateX(" + x + "px)")
    if (y && parseFloat(String(y)) !== 0) parts.push("translateY(" + (typeof y === "number" ? y + "px" : y) + ")")
    if (scale !== undefined && scale !== 1) parts.push("scale(" + scale + ")")
    if (rotate) parts.push("rotate(" + rotate + "deg)")
    return { ...style, ...css, ...(parts.length ? { transform: parts.join(" ") } : {}) }
}

// An animated element on the live site. On the canvas and in exports
// (still) it is a plain HTML element in its final position: no motion at all.
function Box({ tag, still, boxRef, initial, animate, exit, transition, style, ...rest }: BoxProps) {
    if (still) {
        const Plain = tag as React.ElementType
        return <Plain ref={boxRef} style={stillStyle(style, animate)} {...rest} />
    }
    const Moving = MOTION_TAGS[tag] as React.ElementType
    return <Moving ref={boxRef} initial={initial} animate={animate} exit={exit} transition={transition} style={style} {...rest} />
}

function Lines(p: {
    open: boolean
    morphIn: boolean
    isStatic: boolean
    count: number
    widths: number[]
    thickness: number
    gap: number
    color: string
    fromColor: string
    align: string
    length: number
    duration: number
}) {
    const n = p.count === 2 ? 2 : 3
    const h = n * p.thickness + (n - 1) * p.gap
    const center = h / 2 - p.thickness / 2
    const spans = []
    for (let i = 0; i < n; i++) {
        const w = clamp(Number(p.widths[n === 2 && i === 1 ? 2 : i]) || 100, 5, 100)
        const left = p.align === "left" ? 0 : p.align === "right" ? 100 - w : (100 - w) / 2
        const closed = { top: i * (p.thickness + p.gap), width: w + "%", left: left + "%", rotate: 0, opacity: 1, backgroundColor: p.fromColor }
        const middle = n === 3 && i === 1
        const opened = middle
            ? { top: center, width: "0%", left: "50%", rotate: 0, opacity: 0, backgroundColor: p.color }
            : { top: center, width: "100%", left: "0%", rotate: i === 0 ? 45 : -45, opacity: 1, backgroundColor: p.color }
        spans.push(
            <Box
                tag="span"
                still={p.isStatic}
                key={i}
                initial={!p.morphIn ? false : closed}
                animate={p.open ? opened : closed}
                exit={p.morphIn ? closed : undefined}
                transition={{ duration: p.duration, ease: EASE_MORPH }}
                style={{ position: "absolute", display: "block", height: p.thickness, borderRadius: p.thickness }}
            />
        )
    }
    return (
        <span aria-hidden="true" style={{ position: "relative", display: "block", width: p.length, height: h, flexShrink: 0 }}>
            {spans}
        </span>
    )
}

function Arrow(p: { color: string; size: number }) {
    return (
        <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 17L17 7M17 7H8M17 7V16" stroke={p.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * Morphing Menu
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function MorphingMenu(props: Props) {
    const btn = { ...DEF.button, ...props.button }
    const links = { ...DEF.links, ...props.links }
    const panel = { ...DEF.panel, ...props.panel }
    const prev = { ...DEF.preview, ...props.preview }
    const card = { ...DEF.card, ...props.card }
    const bd = { ...DEF.backdrop, ...props.backdrop }
    const anim = { ...DEF.animation, ...props.animation }
    const items: Item[] = Array.isArray(props.items) ? props.items : []

    // True on the Framer canvas and in exports: show a still menu there.
    const isStatic = useIsStaticRenderer()
    const staticOpen = isStatic && props.canvasOpen

    const rootRef = useRef<HTMLDivElement>(null)
    const circleRef = useRef<HTMLSpanElement>(null)
    const toggleRef = useRef<HTMLButtonElement>(null)
    const closeRef = useRef<HTMLButtonElement>(null)
    const overlayRef = useRef<HTMLDivElement>(null)
    const dialogRef = useRef<HTMLDivElement>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const [settled, setSettled] = useState(false)

    const [mounted, setMounted] = useState(false)
    const [open, setOpen] = useState(false)
    const [btnHidden, setBtnHidden] = useState(false)
    const [rect, setRect] = useState<Rect | null>(null)
    const [closeW, setCloseW] = useState(0)
    const [vp, setVp] = useState({ w: 1200, h: 800 })
    const [rootW, setRootW] = useState(1200)
    const [active, setActive] = useState<number | null>(null)
    const [cardHover, setCardHover] = useState(false)

    useEffect(() => {
        if (!isStatic) setMounted(true)
    }, [isStatic])

    // Live viewport size (the open panel is sized from it).
    useEffect(() => {
        if (isStatic) return
        const update = () => setVp({ w: document.documentElement.clientWidth, h: window.innerHeight })
        update()
        window.addEventListener("resize", update)
        return () => window.removeEventListener("resize", update)
    }, [isStatic])

    // Canvas: size the open preview from the component's own width.
    useEffect(() => {
        if (!isStatic || !rootRef.current || typeof ResizeObserver === "undefined") return
        const el = rootRef.current
        const ro = new ResizeObserver(() => setRootW(el.offsetWidth))
        ro.observe(el)
        setRootW(el.offsetWidth)
        return () => ro.disconnect()
    }, [isStatic])

    // Load hover images early so they never show an empty box.
    const preloaded = useRef(false)
    const preload = () => {
        if (isStatic || preloaded.current || typeof window === "undefined") return
        preloaded.current = true
        items.forEach((it) => {
            if (it.image && it.image.src) {
                const im = new Image()
                if (it.image.srcSet) im.srcset = it.image.srcSet
                im.src = it.image.src
            }
        })
    }

    const measure = () => {
        const c = circleRef.current
        if (c) {
            const r = c.getBoundingClientRect()
            setRect({ top: r.top, left: r.left, right: r.right, bottom: r.bottom, height: r.height })
        }
        setVp({ w: document.documentElement.clientWidth, h: window.innerHeight })
    }
    const openMenu = () => {
        if (isStatic) return
        preload()
        measure()
        setActive(null)
        setBtnHidden(true)
        setOpen(true)
    }
    const closeMenu = () => {
        if (isStatic) return
        measure()
        // The real button sits under the shrinking panel, so the swap at the end is seamless.
        setBtnHidden(false)
        setOpen(false)
        if (!prev.keepLast) setActive(null)
    }

    // While open: block page scrolling without hiding the scrollbar (no layout jump),
    // close on Escape, focus the close button and keep Tab inside the menu.
    useEffect(() => {
        if (!open || isStatic) return
        const block = (e: Event) => {
            const sc = scrollRef.current
            if (sc && e.target instanceof Node && sc.contains(e.target) && sc.scrollHeight > sc.clientHeight + 1) return
            e.preventDefault()
        }
        const root = overlayRef.current
        if (root) {
            root.addEventListener("wheel", block, { passive: false })
            root.addEventListener("touchmove", block, { passive: false })
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                closeMenu()
                return
            }
            if (e.key !== "Tab" || e.ctrlKey || e.metaKey || !dialogRef.current) return
            // Move focus ourselves, so it goes round the menu and never
            // reaches the page behind it (Safari skips links otherwise).
            const stops = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("a[href], button"))
            if (!stops.length) return
            e.preventDefault()
            const at = stops.findIndex((el) => el === document.activeElement)
            const next = at < 0 ? (e.shiftKey ? stops.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length
            stops[next].focus()
        }
        window.addEventListener("keydown", onKey)
        const t = window.setTimeout(() => closeRef.current && closeRef.current.focus({ preventScroll: true }), 60)
        return () => {
            if (root) {
                root.removeEventListener("wheel", block)
                root.removeEventListener("touchmove", block)
            }
            window.removeEventListener("keydown", onKey)
            window.clearTimeout(t)
        }
    }, [open, isStatic])

    // The panel only becomes scrollable after the opening animation,
    // so no scrollbar flashes while the links slide in.
    useEffect(() => {
        if (!open) {
            setSettled(false)
            return
        }
        const ms = (anim.duration * 0.5 + items.length * anim.stagger + 0.75) * 1000
        const t = window.setTimeout(() => setSettled(true), ms)
        return () => window.clearTimeout(t)
    }, [open])

    // ---- Layout maths ----
    const view = staticOpen ? { w: rootW, h: props.canvasHeight } : vp
    const isPhone = view.w < PHONE
    const inset = panel.inset
    const panelW = isPhone ? view.w - inset * 2 : Math.min(panel.width, view.w - inset * 2)
    const panelH = Math.max(view.h - inset * 2, 240)
    const panelLeft = view.w - inset - panelW
    const R = staticOpen ? null : rect
    const circleR = Math.min(btn.radius, btn.size / 2)

    const clipFrom = R
        ? "inset(" +
          px(clamp(R.top - inset, 0, panelH - R.height)) + " " +
          px(clamp(view.w - inset - R.right, 0, panelW - R.height)) + " " +
          px(clamp(view.h - inset - R.bottom, 0, panelH - R.height)) + " " +
          px(clamp(R.left - panelLeft, 0, panelW - R.height)) +
          " round " + px(Math.min(btn.radius, R.height / 2)) + ")"
        : "inset(" + px(panel.padding) + " " + px(panel.padding) + " " +
          px(panelH - panel.padding - btn.size) + " " + px(panelW - panel.padding - btn.size) +
          " round " + px(circleR) + ")"
    const clipTo = "inset(0px 0px 0px 0px round " + px(panel.radius) + ")"

    const closeTop = R ? clamp(R.top - inset, 8, panelH - btn.size) : panel.padding
    const closeRight = R ? clamp(view.w - inset - R.right, 8, panelW - btn.size) : panel.padding

    // Measure the Close button (label + circle) so the links stop before it.
    const useIsoLayout = typeof window !== "undefined" ? React.useLayoutEffect : useEffect
    useIsoLayout(() => {
        const el = closeRef.current
        if (!el) return
        const measure = () => setCloseW(el.offsetWidth)
        measure()
        if (typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [open, staticOpen, props.showLabel, props.closeText, btn.size, btn.labelGap])
    // Space kept free on the right of the links, so the hover fill never runs under Close.
    // The hover fill reaches 0.25em past the text, so add that too.
    const linkFontPx = parseFloat(String((props.linkFont && props.linkFont.fontSize) || 44)) || 44
    const linksRight = Math.max(0, closeRight - panel.padding) + Math.max(closeW, btn.size) + linkFontPx * 0.25 + 12

    const shown = staticOpen
        ? props.canvasHover > 0 && props.canvasHover <= items.length
            ? props.canvasHover - 1
            : null
        : active
    const shownItem = shown !== null ? items[shown] : undefined
    // Bottom card: shows the hovered link's image, or its own image when nothing is hovered.
    const slideOn = prev.show && !!shownItem
    const layerKey = slideOn ? "item-" + shown : "default"
    const layerImg = slideOn && shownItem ? shownItem.image : card.image
    const layerTitle = slideOn && shownItem ? shownItem.caption || shownItem.title : card.title
    const layerColor = slideOn ? prev.captionColor : card.textColor
    const cardLink = (slideOn && shownItem && shownItem.link) || card.link || undefined

    const lineProps = {
        count: props.lineCount === "2" ? 2 : 3,
        widths: [props.line1, props.line2, props.line3],
        thickness: props.lineThickness,
        gap: props.lineGap,
        align: props.lineAlign,
        length: props.lineLength,
        duration: anim.duration * 0.7,
    }

    const linkSize = isPhone ? { fontSize: links.sizePhone } : {}
    const base = anim.duration * 0.5

    // The picture in the bottom card. On the live site a new one slides over the old one.
    const imageLayer = (
        <Box
            tag="div"
            still={isStatic}
            key={layerKey}
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-25%", zIndex: 0 }}
            transition={{ duration: anim.imageDuration, ease: EASE_MORPH }}
            style={{ position: "absolute", inset: 0, zIndex: 1, overflow: "hidden", background: prev.fill }}
        >
            {layerImg && layerImg.src ? (
                <Box
                    tag="img"
                    still={isStatic}
                    src={layerImg.src}
                    srcSet={layerImg.srcSet}
                    alt={layerImg.alt || ""}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: cardHover ? 1.05 : 1 }}
                    transition={{ duration: anim.imageDuration * 1.5, ease: EASE_OUT }}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
            ) : null}
            {layerTitle ? (
                <span style={{ position: "absolute", top: card.padding, left: card.padding, color: layerColor, ...props.labelFont }}>
                    {layerTitle}
                </span>
            ) : null}
        </Box>
    )

    const renderOverlay = () => (
        <Box
            tag="div"
            still={isStatic}
            key="overlay"
            exit={{ opacity: 1, transition: { duration: anim.duration } }}
            style={{ position: "absolute", inset: 0 }}
        >
            {/* Backdrop */}
            <Box
                tag="div"
                still={isStatic}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: anim.duration * 0.8, delay: 0.1 } }}
                transition={{ duration: anim.duration * 0.6 }}
                onClick={closeMenu}
                style={{
                    position: "absolute",
                    inset: 0,
                    background: bd.color,
                    backdropFilter: bd.blur > 0 ? "blur(" + bd.blur + "px)" : undefined,
                    WebkitBackdropFilter: bd.blur > 0 ? "blur(" + bd.blur + "px)" : undefined,
                }}
            />

            {/* Panel: grows out of the menu button */}
            <Box
                tag="div"
                still={isStatic}
                boxRef={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                initial={{ clipPath: clipFrom, backgroundColor: btn.fill }}
                animate={{ clipPath: clipTo, backgroundColor: panel.fill }}
                exit={{ clipPath: clipFrom, backgroundColor: btn.fill, transition: { duration: anim.duration * 0.85, ease: EASE_MORPH, delay: 0.1 } }}
                transition={{ duration: anim.duration, ease: EASE_MORPH }}
                style={{ position: "absolute", top: inset, right: inset, width: panelW, height: panelH, overflow: "hidden" }}
            >
                <Box
                    tag="div"
                    still={isStatic}
                    boxRef={scrollRef}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                    onMouseLeave={() => {
                        if (!prev.keepLast) setActive(null)
                    }}
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: panel.padding,
                        padding: panel.padding,
                        paddingTop: isPhone ? Math.max(panel.padding, closeTop) + btn.size + 16 : panel.padding,
                        boxSizing: "border-box",
                        overflowX: "hidden",
                        overflowY: settled || isStatic ? "auto" : "hidden",
                        overscrollBehavior: "contain",
                    }}
                >
                    <nav aria-label="Main" style={{ flex: "0 0 auto", paddingRight: isPhone ? 0 : linksRight }}>
                        <ul
                            style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: links.gap }}
                        >
                            {items.map((it, i) => {
                                const isActive = shown === i
                                const dim = shown !== null && !isActive
                                return (
                                    <Box
                                        tag="li"
                                        still={isStatic}
                                        key={i}
                                        initial={{ opacity: 0, y: 40 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                                        transition={{ delay: base + i * anim.stagger, duration: 0.7, ease: EASE_OUT }}
                                        style={{ position: "relative" }}
                                    >
                                        <a
                                            href={it.link || undefined}
                                            target={it.newTab ? "_blank" : undefined}
                                            rel={it.newTab ? "noopener noreferrer" : undefined}
                                            onMouseEnter={() => setActive(i)}
                                            onFocus={() => setActive(i)}
                                            onClick={() => {
                                                if (links.closeOnClick) closeMenu()
                                            }}
                                            style={{
                                                position: "relative",
                                                display: "block",
                                                padding: "0.06em 0.25em",
                                                margin: "0 -0.25em",
                                                borderRadius: "0.25em",
                                                textDecoration: "none",
                                                cursor: "pointer",
                                                color: links.color,
                                                ...props.linkFont,
                                                ...linkSize,
                                            }}
                                        >
                                            <Box
                                                tag="span"
                                                still={isStatic}
                                                aria-hidden="true"
                                                initial={false}
                                                animate={{ opacity: isActive ? 1 : 0 }}
                                                transition={{ duration: 0.3 }}
                                                style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: links.hoverFill }}
                                            />
                                            <Box
                                                tag="span"
                                                still={isStatic}
                                                initial={false}
                                                animate={{ opacity: dim ? links.dimOpacity : 1 }}
                                                transition={{ duration: 0.3 }}
                                                style={{ position: "relative", display: "block" }}
                                            >
                                                {it.title}
                                            </Box>
                                        </a>
                                    </Box>
                                )
                            })}
                        </ul>
                    </nav>

                    {card.show ? (
                        <Box
                            tag="a"
                            still={isStatic}
                            href={cardLink}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, transition: { duration: 0.15 } }}
                            transition={{ delay: base + items.length * anim.stagger, duration: 0.7, ease: EASE_OUT }}
                            onMouseEnter={() => setCardHover(true)}
                            onMouseLeave={() => setCardHover(false)}
                            onClick={() => {
                                if (links.closeOnClick) closeMenu()
                            }}
                            style={{
                                position: "relative",
                                display: "block",
                                flex: "1 1 0px",
                                minHeight: card.minHeight,
                                borderRadius: card.radius,
                                overflow: "hidden",
                                background: prev.fill,
                                textDecoration: "none",
                                color: card.textColor,
                            }}
                        >
                            {isStatic ? imageLayer : <AnimatePresence initial={false}>{imageLayer}</AnimatePresence>}
                            <span
                                style={{
                                    position: "absolute",
                                    zIndex: 2,
                                    right: card.padding * 0.75,
                                    bottom: card.padding * 0.75,
                                    width: btn.size * 0.8,
                                    height: btn.size * 0.8,
                                    borderRadius: 100,
                                    background: card.arrowFill,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transform: cardHover ? "rotate(45deg)" : "rotate(0deg)",
                                    transition: isStatic ? "none" : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
                                }}
                            >
                                <Arrow color={card.arrowColor} size={btn.size * 0.4} />
                            </span>
                        </Box>
                    ) : null}
                </Box>

                {/* Close button sits exactly where the menu button was */}
                <button
                    ref={closeRef}
                    type="button"
                    aria-label="Close menu"
                    onClick={closeMenu}
                    style={{
                        position: "absolute",
                        top: closeTop,
                        right: closeRight,
                        zIndex: 2,
                        display: "flex",
                        alignItems: "center",
                        gap: btn.labelGap,
                        background: "none",
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                    }}
                >
                    {props.showLabel ? (
                        <Box
                            tag="span"
                            still={isStatic}
                            initial={{ opacity: 0, x: 8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, transition: { duration: 0.1 } }}
                            transition={{ delay: base, duration: 0.4, ease: EASE_OUT }}
                            style={{ color: panel.labelColor, whiteSpace: "nowrap", ...props.labelFont }}
                        >
                            {props.closeText}
                        </Box>
                    ) : null}
                    <Box
                        tag="span"
                        still={isStatic}
                        initial={{ backgroundColor: btn.fill }}
                        animate={{ backgroundColor: btn.closeFill }}
                        exit={{ backgroundColor: btn.fill }}
                        transition={{ duration: anim.duration * 0.6, ease: EASE_MORPH }}
                        style={{
                            width: btn.size,
                            height: btn.size,
                            borderRadius: btn.radius,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                        }}
                    >
                        <Lines {...lineProps} open={true} morphIn={true} isStatic={isStatic} color={props.closeLineColor} fromColor={props.lineColor} />
                    </Box>
                </button>
            </Box>
        </Box>
    )

    let overlay: React.ReactNode = null
    if (staticOpen) {
        overlay = (
            <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: props.canvasHeight, zIndex: 10, overflow: "hidden", pointerEvents: "none" }}>
                {renderOverlay()}
            </div>
        )
    } else if (mounted && !isStatic) {
        overlay = createPortal(
            <div ref={overlayRef} style={{ position: "fixed", inset: 0, zIndex: props.zIndex, pointerEvents: open ? "auto" : "none" }}>
                <AnimatePresence
                    onExitComplete={() => {
                        setBtnHidden(false)
                        if (toggleRef.current) toggleRef.current.focus({ preventScroll: true })
                    }}
                >
                    {open ? renderOverlay() : null}
                </AnimatePresence>
            </div>,
            document.body
        )
    }

    const barPad = isPhone ? props.barPaddingPhone : props.barPadding
    const hideToggle = btnHidden || staticOpen

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                padding: barPad,
                boxSizing: "border-box",
                width: "100%",
                ...props.style,
            }}
        >
            <a
                href={props.logoLink || "/"}
                aria-label={props.logoText || "Home"}
                style={{ display: "flex", alignItems: "center", textDecoration: "none", color: props.logoColor, whiteSpace: "nowrap", ...props.logoFont }}
            >
                {props.logoImage && props.logoImage.src ? (
                    <img
                        src={props.logoImage.src}
                        srcSet={props.logoImage.srcSet}
                        alt={props.logoShowText ? "" : props.logoImage.alt || props.logoText || "Logo"}
                        style={{ height: props.logoHeight, width: "auto", display: "block" }}
                    />
                ) : null}
                {!(props.logoImage && props.logoImage.src) || props.logoShowText ? (
                    <span style={{ marginLeft: props.logoImage && props.logoImage.src ? props.logoGap : 0 }}>{props.logoText}</span>
                ) : null}
            </a>

            <button
                ref={toggleRef}
                type="button"
                aria-label="Open menu"
                aria-expanded={open}
                onClick={openMenu}
                onMouseEnter={preload}
                onFocus={preload}
                onTouchStart={preload}
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: btn.labelGap,
                    background: "none",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                }}
            >
                {props.showLabel ? (
                    <span
                        style={{
                            color: props.labelColor,
                            whiteSpace: "nowrap",
                            ...props.labelFont,
                            // Fades out on open; on close it fades back in while the panel is still shrinking.
                            opacity: open || staticOpen ? 0 : 1,
                            transition: isStatic ? "none" : open ? "opacity 0.15s ease" : "opacity 0.35s ease " + anim.duration * 0.55 + "s",
                        }}
                    >
                        {props.labelText}
                    </span>
                ) : null}
                <span
                    ref={circleRef}
                    style={{
                        // Swaps instantly with the panel's circle: no fade, so no flicker.
                        opacity: hideToggle ? 0 : 1,
                        transition: "none",
                        width: btn.size,
                        height: btn.size,
                        borderRadius: btn.radius,
                        background: btn.fill,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                    }}
                >
                    <Lines {...lineProps} open={false} morphIn={false} isStatic={true} color={props.lineColor} fromColor={props.lineColor} />
                </span>
            </button>

            {overlay}
        </div>
    )
}

MorphingMenu.displayName = "Morphing Menu"

addPropertyControls(MorphingMenu, {
    // Logo
    logoImage: { type: ControlType.ResponsiveImage, title: "Logo" },
    logoText: { type: ControlType.String, title: "Logo Text", defaultValue: "Studio" },
    logoShowText: {
        type: ControlType.Boolean,
        title: "Text + Logo",
        defaultValue: false,
        enabledTitle: "Show",
        disabledTitle: "Hide",
        description: "Show the text next to the logo image. Without an image, the text always shows.",
    },
    logoGap: { type: ControlType.Number, title: "Text Gap", defaultValue: 8, min: 0, max: 60, unit: "px", hidden: (p: Props) => !p.logoShowText },
    logoHeight: { type: ControlType.Number, title: "Logo Height", defaultValue: 28, min: 8, max: 160, unit: "px" },
    logoColor: { type: ControlType.Color, title: "Logo Color", defaultValue: "#FFFFFF" },
    logoFont: {
        type: ControlType.Font,
        title: "Logo Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 20, lineHeight: "1em", letterSpacing: "-0.02em" },
    },
    logoLink: { type: ControlType.Link, title: "Logo Link" },

    // Bar
    barPadding: { type: ControlType.Number, title: "Bar Padding", defaultValue: 24, min: 0, max: 120, unit: "px" },
    barPaddingPhone: { type: ControlType.Number, title: "Phone Padding", defaultValue: 16, min: 0, max: 120, unit: "px" },

    // Label next to the button
    showLabel: { type: ControlType.Boolean, title: "Label", defaultValue: true },
    labelText: { type: ControlType.String, title: "Menu Text", defaultValue: "Menu", hidden: (p: Props) => !p.showLabel },
    closeText: { type: ControlType.String, title: "Close Text", defaultValue: "Close", hidden: (p: Props) => !p.showLabel },
    labelColor: { type: ControlType.Color, title: "Label Color", defaultValue: "#FFFFFF", hidden: (p: Props) => !p.showLabel },
    labelFont: {
        type: ControlType.Font,
        title: "Small Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 14, lineHeight: "1.2em" },
        description: "Menu/Close label, card title and image captions.",
    },

    // Button
    button: {
        type: ControlType.Object,
        title: "Button",
        controls: {
            size: { type: ControlType.Number, title: "Size", defaultValue: DEF.button.size, min: 24, max: 120, unit: "px" },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.button.radius, min: 0, max: 100, unit: "px" },
            fill: { type: ControlType.Color, title: "Fill", defaultValue: DEF.button.fill },
            closeFill: { type: ControlType.Color, title: "Close Fill", defaultValue: DEF.button.closeFill },
            labelGap: { type: ControlType.Number, title: "Label Gap", defaultValue: DEF.button.labelGap, min: 0, max: 60, unit: "px" },
        },
    },

    // Hamburger lines
    lineCount: {
        type: ControlType.Enum,
        title: "Lines",
        options: ["2", "3"],
        optionTitles: ["2", "3"],
        displaySegmentedControl: true,
        defaultValue: "3",
    },
    line1: { type: ControlType.Number, title: "Line 1 Width", defaultValue: 100, min: 5, max: 100, unit: "%" },
    line2: {
        type: ControlType.Number,
        title: "Line 2 Width",
        defaultValue: 75,
        min: 5,
        max: 100,
        unit: "%",
        hidden: (p: Props) => p.lineCount === "2",
    },
    line3: {
        type: ControlType.Number,
        title: "Last Line Width",
        defaultValue: 50,
        min: 5,
        max: 100,
        unit: "%",
    },
    lineAlign: {
        type: ControlType.Enum,
        title: "Line Align",
        options: ["left", "center", "right"],
        optionTitles: ["Left", "Center", "Right"],
        displaySegmentedControl: true,
        defaultValue: "right",
    },
    lineLength: { type: ControlType.Number, title: "Line Length", defaultValue: 18, min: 6, max: 80, unit: "px" },
    lineThickness: { type: ControlType.Number, title: "Thickness", defaultValue: 2, min: 0.5, max: 10, step: 0.5, unit: "px" },
    lineGap: { type: ControlType.Number, title: "Line Gap", defaultValue: 4, min: 0, max: 30, unit: "px" },
    lineColor: { type: ControlType.Color, title: "Line Color", defaultValue: "#111111" },
    closeLineColor: { type: ControlType.Color, title: "Close Icon", defaultValue: "#111111" },

    // Links
    items: {
        type: ControlType.Array,
        title: "Links",
        maxCount: 12,
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "Title", defaultValue: "Link" },
                link: { type: ControlType.Link, title: "Link" },
                newTab: { type: ControlType.Boolean, title: "New Tab", defaultValue: false },
                image: { type: ControlType.ResponsiveImage, title: "Hover Image" },
                caption: { type: ControlType.String, title: "Caption", defaultValue: "" },
            },
        },
        defaultValue: [{ title: "Work" }, { title: "About" }, { title: "Services" }, { title: "Journal" }],
    },
    linkFont: {
        type: ControlType.Font,
        title: "Link Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 44, lineHeight: "1.1em", letterSpacing: "-0.03em" },
    },
    links: {
        type: ControlType.Object,
        title: "Link Style",
        controls: {
            color: { type: ControlType.Color, title: "Color", defaultValue: DEF.links.color },
            gap: { type: ControlType.Number, title: "Gap", defaultValue: DEF.links.gap, min: 0, max: 60, unit: "px" },
            sizePhone: { type: ControlType.Number, title: "Phone Size", defaultValue: DEF.links.sizePhone, min: 12, max: 120, unit: "px" },
            hoverFill: { type: ControlType.Color, title: "Hover Fill", defaultValue: DEF.links.hoverFill },
            dimOpacity: { type: ControlType.Number, title: "Dim Others", defaultValue: DEF.links.dimOpacity, min: 0, max: 1, step: 0.05 },
            closeOnClick: { type: ControlType.Boolean, title: "Close on Click", defaultValue: DEF.links.closeOnClick },
        },
    },

    // Panel
    panel: {
        type: ControlType.Object,
        title: "Panel",
        controls: {
            fill: { type: ControlType.Color, title: "Fill", defaultValue: DEF.panel.fill },
            labelColor: { type: ControlType.Color, title: "Close Label", defaultValue: DEF.panel.labelColor },
            width: { type: ControlType.Number, title: "Width", defaultValue: DEF.panel.width, min: 280, max: 1200, unit: "px" },
            inset: { type: ControlType.Number, title: "Edge Gap", defaultValue: DEF.panel.inset, min: 0, max: 80, unit: "px" },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.panel.radius, min: 0, max: 80, unit: "px" },
            padding: { type: ControlType.Number, title: "Padding", defaultValue: DEF.panel.padding, min: 0, max: 80, unit: "px" },
        },
    },

    // Hover images (shown in the bottom card)
    preview: {
        type: ControlType.Object,
        title: "Hover Images",
        controls: {
            show: { type: ControlType.Boolean, title: "Slide on Hover", defaultValue: DEF.preview.show },
            fill: { type: ControlType.Color, title: "Fill", defaultValue: DEF.preview.fill },
            captionColor: { type: ControlType.Color, title: "Caption", defaultValue: DEF.preview.captionColor },
            keepLast: { type: ControlType.Boolean, title: "Keep Last", defaultValue: DEF.preview.keepLast },
        },
    },

    // Bottom card
    card: {
        type: ControlType.Object,
        title: "Bottom Card",
        controls: {
            show: { type: ControlType.Boolean, title: "Show", defaultValue: DEF.card.show },
            title: { type: ControlType.String, title: "Title", defaultValue: DEF.card.title },
            link: { type: ControlType.Link, title: "Link" },
            image: { type: ControlType.ResponsiveImage, title: "Image" },
            minHeight: { type: ControlType.Number, title: "Min Height", defaultValue: DEF.card.minHeight, min: 80, max: 600, unit: "px", description: "The card fills the space under the links and never gets shorter than this." },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.card.radius, min: 0, max: 60, unit: "px" },
            padding: { type: ControlType.Number, title: "Padding", defaultValue: DEF.card.padding, min: 0, max: 60, unit: "px" },
            textColor: { type: ControlType.Color, title: "Text", defaultValue: DEF.card.textColor },
            arrowFill: { type: ControlType.Color, title: "Arrow Fill", defaultValue: DEF.card.arrowFill },
            arrowColor: { type: ControlType.Color, title: "Arrow", defaultValue: DEF.card.arrowColor },
        },
    },

    // Backdrop
    backdrop: {
        type: ControlType.Object,
        title: "Backdrop",
        controls: {
            color: { type: ControlType.Color, title: "Color", defaultValue: DEF.backdrop.color },
            blur: { type: ControlType.Number, title: "Blur", defaultValue: DEF.backdrop.blur, min: 0, max: 40, unit: "px" },
        },
    },

    // Motion
    animation: {
        type: ControlType.Object,
        title: "Animation",
        controls: {
            duration: { type: ControlType.Number, title: "Open Speed", defaultValue: DEF.animation.duration, min: 0.2, max: 2, step: 0.05, unit: "s" },
            stagger: { type: ControlType.Number, title: "Link Stagger", defaultValue: DEF.animation.stagger, min: 0, max: 0.3, step: 0.01, unit: "s" },
            imageDuration: { type: ControlType.Number, title: "Image Speed", defaultValue: DEF.animation.imageDuration, min: 0.2, max: 2, step: 0.05, unit: "s" },
        },
    },

    // Canvas preview
    canvasOpen: { type: ControlType.Boolean, title: "Show Open", defaultValue: false, description: "Preview the open menu on the canvas only." },
    canvasHover: { type: ControlType.Number, title: "Hovered Link", defaultValue: 1, min: 0, max: 12, step: 1, hidden: (p: Props) => !p.canvasOpen },
    canvasHeight: { type: ControlType.Number, title: "Preview Height", defaultValue: 800, min: 400, max: 1400, unit: "px", hidden: (p: Props) => !p.canvasOpen },

    // Last setting: never hidden, carries the credit
    zIndex: {
        type: ControlType.Number,
        title: "Z Index",
        defaultValue: 100,
        min: 0,
        max: 9999,
        step: 1,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
