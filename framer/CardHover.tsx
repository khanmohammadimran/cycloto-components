// Card Hover by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate, useReducedMotion } from "framer-motion"

// One card, six hover effects. Use the built-in card or drop in your own.
// Phones: tilt and parallax follow the finger, Flip turns on tap, Lift shows its text.
// Keyboard: every effect also plays when the card gets focus.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const SPRING = { stiffness: 180, damping: 20, mass: 0.6 }

type Effect = "tilt" | "spotlight" | "lift" | "flip" | "parallax" | "sweep"

const DEF = {
    card: {
        background: "#111113",
        border: "rgba(255, 255, 255, 0.10)",
        radius: 20,
        padding: 16,
        gap: 14,
        imageRadius: 12,
        ratio: 0.78,
        titleColor: "#FFFFFF",
        textColor: "#8F9999",
        tagBackground: "rgba(0, 0, 0, 0.55)",
        tagColor: "#FFFFFF",
        buttonBackground: "#FFFFFF",
        buttonColor: "#000000",
        shadow: "rgba(0, 0, 0, 0.35)",
    },
    tilt: { angle: 12, shine: 0.35, scale: 1.03 },
    spotlight: { color: "#7B5CFF", size: 360, glow: 0.28, border: 2 },
    lift: { distance: 10, zoom: 1.08, shadow: "rgba(0, 0, 0, 0.55)" },
    flip: { direction: "horizontal", trigger: "hover" },
    parallax: { depth: 28, angle: 7 },
    sweep: { color1: "#2440FF", color2: "#7B5CFF", color3: "#00B8FF", width: 2, lap: 2.4, glow: true },
}

const PLACEHOLDER =
    "radial-gradient(120% 90% at 20% 15%, #5B3FD1 0%, rgba(91,63,209,0) 55%), radial-gradient(90% 80% at 85% 90%, #00A6E0 0%, rgba(0,166,224,0) 60%), linear-gradient(160deg, #141A4A 0%, #0B0D1C 100%)"

let uid = 0

/**
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 */
export default function CardHover(props: any) {
    const {
        effect = "tilt",
        image,
        tag = "New",
        title = "Card title",
        text = "A short line that explains what this card is about.",
        buttonText = "Learn more",
        link = "",
        newTab = false,
        customCard,
        backTitle = "The other side",
        backText = "Add more detail here: features, a price or a short story.",
        backButton = "Get started",
        customBack,
        speed = 0.45,
        previewHover = false,
        animate = true,
        style,
    } = props
    const card = { ...DEF.card, ...(props.card || {}) }
    const tiltS = { ...DEF.tilt, ...(props.tilt || {}) }
    const spot = { ...DEF.spotlight, ...(props.spotlight || {}) }
    const liftS = { ...DEF.lift, ...(props.lift || {}) }
    const flipS = { ...DEF.flip, ...(props.flip || {}) }
    const para = { ...DEF.parallax, ...(props.parallax || {}) }
    const sweep = { ...DEF.sweep, ...(props.sweep || {}) }
    const titleFont = props.titleFont || {}
    const bodyFont = props.bodyFont || {}

    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const reduced = useReducedMotion()
    const still = !animate || !!reduced
    const fx: Effect = effect

    const [cls] = useState(() => "cyc-ch-" + (uid++).toString(36))
    const [hovered, setHovered] = useState(false)
    const [flipped, setFlipped] = useState(false)
    const [canHover, setCanHover] = useState(true)
    const pointerType = useRef("mouse")
    const rootRef = useRef<HTMLElement | null>(null)

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(hover: hover)")
        const set = () => setCanHover(mq.matches)
        set()
        mq.addEventListener ? mq.addEventListener("change", set) : mq.addListener(set)
        return () => (mq.removeEventListener ? mq.removeEventListener("change", set) : mq.removeListener(set))
    }, [])

    const preview = isCanvas && previewHover
    const active = preview || hovered
    const showFlip = fx === "flip" && (preview || flipped)

    // Pointer position inside the card, 0 to 1
    const mx = useMotionValue(preview ? 0.72 : 0.5)
    const my = useMotionValue(preview ? 0.28 : 0.5)
    useEffect(() => {
        if (preview) {
            mx.set(0.72)
            my.set(0.28)
        }
    }, [preview])
    const sx = useSpring(mx, SPRING)
    const sy = useSpring(my, SPRING)

    // Tilt (tilt + parallax)
    // The pointer rests at the centre, so every layer is flat at rest.
    // Settings live in a ref so the transforms always read the latest values.
    const maxAngle = (fx === "tilt" ? tiltS.angle : fx === "parallax" ? para.angle : 0) * (still ? 0 : 1)
    const depth = fx === "parallax" && !still ? para.depth : 0
    const cfg = useRef({ maxAngle, depth })
    cfg.current = { maxAngle, depth }
    const rx = useTransform(sy, (v) => (0.5 - v) * 2 * cfg.current.maxAngle)
    const ry = useTransform(sx, (v) => (v - 0.5) * 2 * cfg.current.maxAngle)

    // Parallax layers
    const layer = (k: number) => ({
        x: useTransform(sx, (v) => (v - 0.5) * cfg.current.depth * k),
        y: useTransform(sy, (v) => (v - 0.5) * cfg.current.depth * k),
    })
    const pImg = layer(-1)
    const pTag = layer(0.7)
    const pTitle = layer(0.45)
    const pText = layer(0.25)

    // Light that follows the pointer
    const px = useTransform(mx, (v) => v * 100 + "%")
    const py = useTransform(my, (v) => v * 100 + "%")
    const shine = useMotionTemplate`radial-gradient(circle at ${px} ${py}, rgba(255,255,255,${tiltS.shine}) 0%, rgba(255,255,255,0) 55%)`
    const spotFill = useMotionTemplate`radial-gradient(${spot.size}px circle at ${px} ${py}, ${hexA(spot.color, spot.glow)} 0%, rgba(0,0,0,0) 70%)`
    const spotRing = useMotionTemplate`radial-gradient(${spot.size * 0.8}px circle at ${px} ${py}, #FFFFFF 0%, ${spot.color} 18%, ${hexA(spot.color, 0)} 80%)`

    const setPos = (e: React.PointerEvent) => {
        const el = rootRef.current
        if (!el) return
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) return
        mx.set(clamp((e.clientX - r.left) / r.width))
        my.set(clamp((e.clientY - r.top) / r.height))
    }
    const center = () => {
        mx.set(0.5)
        my.set(0.5)
    }
    const leave = () => {
        setHovered(false)
        if (fx === "flip" && flipS.trigger === "hover" && pointerType.current !== "touch") setFlipped(false)
        center()
    }

    const handlers = isCanvas
        ? {}
        : {
              onPointerEnter: (e: React.PointerEvent) => {
                  pointerType.current = e.pointerType
                  if (e.pointerType === "touch") return
                  setPos(e)
                  setHovered(true)
                  if (fx === "flip" && flipS.trigger === "hover") setFlipped(true)
              },
              onPointerMove: (e: React.PointerEvent) => {
                  if (e.pointerType === "touch" && !hovered) return
                  setPos(e)
              },
              onPointerLeave: (e: React.PointerEvent) => {
                  if (e.pointerType !== "touch") leave()
              },
              onPointerDown: (e: React.PointerEvent) => {
                  pointerType.current = e.pointerType
                  if (e.pointerType !== "touch") return
                  setPos(e)
                  if (fx !== "flip") setHovered(true)
              },
              onPointerUp: (e: React.PointerEvent) => {
                  if (e.pointerType === "touch" && fx !== "flip") window.setTimeout(leave, 250)
              },
              onPointerCancel: (e: React.PointerEvent) => {
                  if (e.pointerType === "touch" && fx !== "flip") leave()
              },
              onFocus: (e: React.FocusEvent) => {
                  if (e.target !== e.currentTarget) return
                  center()
                  setHovered(true)
              },
              onBlur: (e: React.FocusEvent) => {
                  const next = e.relatedTarget as Node | null
                  if (next && e.currentTarget.contains(next)) return
                  setHovered(false)
                  if (fx === "flip") setFlipped(false)
              },
              onClick: (e: React.MouseEvent) => {
                  if (fx !== "flip") return
                  if ((e.target as HTMLElement).closest("a")) return
                  if (flipS.trigger === "click" || pointerType.current === "touch" || e.detail === 0) setFlipped((f) => !f)
              },
              onKeyDown: (e: React.KeyboardEvent) => {
                  if (fx !== "flip" || e.target !== e.currentTarget) return
                  if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      setFlipped((f) => !f)
                  }
              },
          }

    const dur = still ? 0 : speed
    const tr = { duration: dur, ease: EASE }
    const slot = firstChild(customCard)
    const backSlot = firstChild(customBack)
    const builtIn = !slot
    const href = typeof link === "string" ? link : ""
    const wholeLink = !!href && fx !== "flip"
    const liftOn = fx === "lift"
    const revealOpen = !liftOn || active || !canHover || isCanvas

    // Body movement
    const bodyAnim: any = {
        y: liftOn && active && !still ? -liftS.distance : 0,
        scale: fx === "tilt" && active && !still ? tiltS.scale : 1,
    }
    const restShadow = `0 1px 2px ${card.shadow}, 0 8px 24px -12px ${card.shadow}`
    const liftShadow = `0 2px 4px ${card.shadow}, 0 ${18 + liftS.distance}px ${40 + liftS.distance * 2}px -14px ${liftS.shadow}`
    const shadow = liftOn && active ? liftShadow : restShadow

    const flipAxis = flipS.direction === "vertical" ? "rotateX" : "rotateY"
    const flipDeg = showFlip ? 180 : 0

    const faceBase: React.CSSProperties = {
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: card.radius,
        overflow: "hidden",
        background: builtIn ? card.background : "transparent",
        boxShadow: builtIn ? `inset 0 0 0 1px ${card.border}` : undefined,
        WebkitBackfaceVisibility: fx === "flip" ? "hidden" : undefined,
        backfaceVisibility: fx === "flip" ? "hidden" : undefined,
        isolation: "isolate",
    }

    const titleStyle: React.CSSProperties = {
        margin: 0,
        color: card.titleColor,
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: "-0.01em",
        ...titleFont,
    }
    const textStyle: React.CSSProperties = {
        margin: 0,
        color: card.textColor,
        fontSize: 15,
        lineHeight: 1.5,
        ...bodyFont,
    }
    const buttonStyle: React.CSSProperties = {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        alignSelf: "flex-start",
        height: 40,
        padding: "0 16px",
        borderRadius: 999,
        background: card.buttonBackground,
        color: card.buttonColor,
        fontSize: 14,
        fontWeight: 600,
        textDecoration: "none",
        whiteSpace: "nowrap",
        fontFamily: (bodyFont as any).fontFamily,
    }

    const arrow = (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )

    const imgSrc = image && (image.src || (typeof image === "string" ? image : ""))
    const front = builtIn ? (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: card.gap,
                padding: card.padding,
                height: "100%",
            }}
        >
            <div
                style={{
                    position: "relative",
                    flex: "1 1 0",
                    minHeight: 80,
                    borderRadius: card.imageRadius,
                    overflow: "hidden",
                    background: imgSrc ? "#000" : PLACEHOLDER,
                    WebkitMaskImage: "-webkit-radial-gradient(white, black)",
                }}
            >
                {imgSrc ? (
                    <motion.img
                        src={imgSrc}
                        srcSet={image && image.srcSet}
                        alt={(image && image.alt) || ""}
                        draggable={false}
                        initial={false}
                        animate={{ scale: (liftOn && active && !still ? liftS.zoom : 1) * (depth ? 1.12 : 1) }}
                        transition={tr}
                        style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            objectPosition: image && image.positionX ? `${image.positionX} ${image.positionY}` : "center",
                            x: pImg.x,
                            y: pImg.y,
                            display: "block",
                        }}
                    />
                ) : (
                    <motion.div
                        initial={false}
                        animate={{ scale: (liftOn && active && !still ? liftS.zoom : 1) * (depth ? 1.12 : 1) }}
                        transition={tr}
                        style={{ position: "absolute", inset: 0, background: PLACEHOLDER, x: pImg.x, y: pImg.y }}
                    />
                )}
                {tag ? (
                    <motion.span
                        style={{
                            position: "absolute",
                            top: 12,
                            left: 12,
                            padding: "5px 10px",
                            borderRadius: 999,
                            background: card.tagBackground,
                            color: card.tagColor,
                            fontSize: 12,
                            fontWeight: 500,
                            lineHeight: 1.2,
                            backdropFilter: "blur(8px)",
                            WebkitBackdropFilter: "blur(8px)",
                            fontFamily: (bodyFont as any).fontFamily,
                            x: pTag.x,
                            y: pTag.y,
                        }}
                    >
                        {tag}
                    </motion.span>
                ) : null}
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: "0 0 auto" }}>
                <motion.h3 style={{ ...titleStyle, x: pTitle.x, y: pTitle.y }}>{title}</motion.h3>
                <div
                    className={cls + "-reveal"}
                    style={{
                        display: "grid",
                        gridTemplateRows: revealOpen ? "1fr" : "0fr",
                        opacity: revealOpen ? 1 : 0,
                        transition: still ? "none" : `grid-template-rows ${speed}s cubic-bezier(.22,1,.36,1), opacity ${speed}s ease`,
                    }}
                >
                    <div style={{ overflow: "hidden", minHeight: 0 }}>
                        <motion.div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 14,
                                paddingTop: 6,
                                x: pText.x,
                                y: pText.y,
                            }}
                        >
                            {text ? <p style={textStyle}>{text}</p> : null}
                            {buttonText ? (
                                wholeLink || !href || fx === "flip" ? (
                                    <span style={buttonStyle}>
                                        {buttonText}
                                        {arrow}
                                    </span>
                                ) : (
                                    <a href={href} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener" : undefined} style={buttonStyle} className={cls + "-btn"}>
                                        {buttonText}
                                        {arrow}
                                    </a>
                                )
                            ) : null}
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    ) : (
        <div style={{ width: "100%", height: "100%" }}>{fill(slot)}</div>
    )

    const back =
        fx !== "flip" ? null : backSlot ? (
            fill(backSlot)
        ) : (
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    gap: 12,
                    padding: card.padding + 8,
                    height: "100%",
                    background: `radial-gradient(120% 70% at 100% 0%, ${hexA(sweep.color2, 0.35)} 0%, rgba(0,0,0,0) 60%), ${card.background}`,
                }}
            >
                <h3 style={titleStyle}>{backTitle}</h3>
                {backText ? <p style={textStyle}>{backText}</p> : null}
                {backButton ? (
                    href ? (
                        <a
                            href={href}
                            target={newTab ? "_blank" : undefined}
                            rel={newTab ? "noopener" : undefined}
                            style={{ ...buttonStyle, marginTop: 6 }}
                            className={cls + "-btn"}
                            tabIndex={showFlip ? 0 : -1}
                        >
                            {backButton}
                            {arrow}
                        </a>
                    ) : (
                        <span style={{ ...buttonStyle, marginTop: 6 }}>
                            {backButton}
                            {arrow}
                        </span>
                    )
                ) : null}
            </div>
        )

    const ring = (content: React.ReactNode, width: number, visible: boolean) => (
        <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: visible ? 1 : 0 }}
            transition={{ duration: still ? 0 : 0.3 }}
            style={{
                position: "absolute",
                inset: 0,
                borderRadius: card.radius,
                padding: width,
                pointerEvents: "none",
                overflow: "hidden",
                WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                WebkitMaskComposite: "xor",
                mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
                zIndex: 3,
            }}
        >
            {content}
        </motion.div>
    )

    const sweepGradient = `conic-gradient(from 0deg, ${hexA(sweep.color1, 0)} 0deg, ${sweep.color1} 60deg, ${sweep.color2} 130deg, ${sweep.color3} 200deg, #FFFFFF 225deg, ${hexA(sweep.color3, 0)} 250deg, ${hexA(sweep.color1, 0)} 360deg)`
    const spinner = (
        <div
            className={cls + "-spin"}
            style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "250%",
                aspectRatio: "1",
                transform: "translate(-50%, -50%)",
                background: sweepGradient,
                animationPlayState: active && !still ? "running" : "paused",
            }}
        />
    )

    const rootStyle: React.CSSProperties = {
        position: "relative",
        display: "block",
        width: "100%",
        aspectRatio: builtIn ? String(card.ratio) : undefined,
        perspective: 900,
        textDecoration: "none",
        color: "inherit",
        WebkitTapHighlightColor: "transparent",
        touchAction: fx === "tilt" || fx === "parallax" ? "pan-y" : "manipulation",
        userSelect: "none",
        ...style,
    }

    const Root: any = wholeLink ? "a" : "div"
    const rootProps: any = wholeLink
        ? { href, target: newTab ? "_blank" : undefined, rel: newTab ? "noopener" : undefined }
        : {
              tabIndex: isCanvas ? undefined : 0,
              role: fx === "flip" ? "group" : undefined,
              "aria-label": fx === "flip" ? `${builtIn ? title : "Card"}. Press Enter to flip.` : undefined,
          }

    const css = `
.${cls}:focus:not(:focus-visible){outline:none}
.${cls}:focus-visible{outline:2px solid rgba(255,255,255,.7);outline-offset:4px;border-radius:${card.radius + 4}px}
.${cls} .${cls}-btn:focus-visible{outline:2px solid rgba(255,255,255,.7);outline-offset:3px}
.${cls},.${cls} *{box-sizing:border-box}
.${cls} img{-webkit-user-drag:none}
@keyframes ${cls}-spin{to{transform:translate(-50%,-50%) rotate(360deg)}}
.${cls}-spin{animation:${cls}-spin ${Math.max(0.4, sweep.lap)}s linear infinite}
`

    return (
        <Root ref={rootRef} className={cls} style={rootStyle} {...rootProps} {...handlers}>
            <style>{css}</style>
            <motion.div
                initial={false}
                animate={{ ...bodyAnim, boxShadow: shadow }}
                transition={tr}
                style={{
                    position: "relative",
                    width: "100%",
                    height: builtIn ? "100%" : "auto",
                    borderRadius: card.radius,
                    rotateX: rx,
                    rotateY: ry,
                    transformStyle: "preserve-3d",
                }}
            >
                {fx === "sweep" && sweep.glow ? (
                    <motion.div
                        aria-hidden="true"
                        initial={false}
                        animate={{ opacity: active ? 0.8 : 0 }}
                        transition={{ duration: still ? 0 : 0.3 }}
                        style={{
                            position: "absolute",
                            inset: -4,
                            borderRadius: card.radius + 4,
                            overflow: "hidden",
                            filter: "blur(18px)",
                            pointerEvents: "none",
                            zIndex: 0,
                        }}
                    >
                        {spinner}
                    </motion.div>
                ) : null}

                <motion.div
                    initial={false}
                    animate={
                        fx === "flip"
                            ? still
                                ? { opacity: showFlip ? 0 : 1 }
                                : { [flipAxis]: flipDeg }
                            : {}
                    }
                    transition={{ duration: still ? 0 : Math.max(0.3, speed * 1.4), ease: EASE }}
                    style={{
                        position: "relative",
                        width: "100%",
                        height: builtIn ? "100%" : "auto",
                        transformStyle: "preserve-3d",
                        zIndex: 1,
                    }}
                >
                    <div style={faceBase} aria-hidden={showFlip ? true : undefined}>
                        {front}
                        {fx === "tilt" ? (
                            <motion.div
                                aria-hidden="true"
                                initial={false}
                                animate={{ opacity: active ? 1 : 0 }}
                                transition={{ duration: still ? 0 : 0.3 }}
                                style={{ position: "absolute", inset: 0, background: shine, mixBlendMode: "overlay", pointerEvents: "none", zIndex: 2 }}
                            />
                        ) : null}
                        {fx === "spotlight" ? (
                            <motion.div
                                aria-hidden="true"
                                initial={false}
                                animate={{ opacity: active ? 1 : 0 }}
                                transition={{ duration: still ? 0 : 0.3 }}
                                style={{ position: "absolute", inset: 0, background: spotFill, pointerEvents: "none", zIndex: 2 }}
                            />
                        ) : null}
                    </div>
                    {fx === "flip" ? (
                        <motion.div
                            aria-hidden={showFlip ? undefined : true}
                            initial={false}
                            animate={still ? { opacity: showFlip ? 1 : 0 } : {}}
                            transition={{ duration: still ? 0 : speed }}
                            style={{
                                ...faceBase,
                                position: "absolute",
                                inset: 0,
                                transform: still ? undefined : `${flipAxis}(180deg)`,
                                background: backSlot ? "transparent" : card.background,
                                pointerEvents: showFlip ? "auto" : "none",
                            }}
                        >
                            {back}
                        </motion.div>
                    ) : null}
                </motion.div>

                {fx === "spotlight" ? ring(<motion.div style={{ position: "absolute", inset: 0, background: spotRing }} />, spot.border, active) : null}
                {fx === "sweep" ? ring(spinner, sweep.width, active) : null}
            </motion.div>
        </Root>
    )
}

function clamp(v: number) {
    return v < 0 ? 0 : v > 1 ? 1 : v
}

function firstChild(slot: any) {
    const arr = React.Children.toArray(slot)
    return arr.length ? (arr[0] as React.ReactElement) : null
}

function fill(el: React.ReactElement | null) {
    if (!el) return null
    return React.cloneElement(el as any, {
        style: { ...((el.props as any).style || {}), width: "100%", height: "100%" },
    })
}

// Adds transparency to a colour (hex, rgb or rgba)
function hexA(color: string, a: number) {
    const c = (color || "").trim()
    if (c[0] === "#") {
        let h = c.slice(1)
        if (h.length === 3 || h.length === 4) h = h.split("").map((x) => x + x).join("")
        const r = parseInt(h.slice(0, 2), 16)
        const g = parseInt(h.slice(2, 4), 16)
        const b = parseInt(h.slice(4, 6), 16)
        const base = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
        return `rgba(${r}, ${g}, ${b}, ${+(a * base).toFixed(3)})`
    }
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (m) {
        const p = m[1].split(",").map((s) => s.trim())
        const base = p[3] !== undefined ? parseFloat(p[3]) : 1
        return `rgba(${p[0]}, ${p[1]}, ${p[2]}, ${+(a * base).toFixed(3)})`
    }
    return c
}

const onlyFor = (...fxs: Effect[]) => (p: any) => !fxs.includes(p.effect)

addPropertyControls(CardHover, {
    effect: {
        type: ControlType.Enum,
        title: "Effect",
        options: ["tilt", "spotlight", "lift", "flip", "parallax", "sweep"],
        optionTitles: ["3D Tilt + Shine", "Spotlight Border", "Lift + Reveal", "Flip", "Layer Parallax", "Gradient Border Sweep"],
        defaultValue: "tilt",
    },
    customCard: {
        type: ControlType.ComponentInstance,
        title: "Custom Card",
        description: "Optional: connect your own card. It replaces the built-in card below.",
    },
    image: { type: ControlType.ResponsiveImage, title: "Image", hidden: (p: any) => !!firstChild(p.customCard) },
    tag: { type: ControlType.String, title: "Tag", defaultValue: "New", hidden: (p: any) => !!firstChild(p.customCard) },
    title: { type: ControlType.String, title: "Title", defaultValue: "Card title", hidden: (p: any) => !!firstChild(p.customCard) },
    text: {
        type: ControlType.String,
        title: "Text",
        displayTextArea: true,
        defaultValue: "A short line that explains what this card is about.",
        hidden: (p: any) => !!firstChild(p.customCard),
    },
    buttonText: { type: ControlType.String, title: "Button", defaultValue: "Learn more", hidden: (p: any) => !!firstChild(p.customCard) },
    link: {
        type: ControlType.Link,
        title: "Link",
        description: "Whole card is clickable. On Flip, the button on the back uses it.",
    },
    newTab: { type: ControlType.Boolean, title: "New Tab", defaultValue: false, hidden: (p: any) => !p.link },
    customBack: {
        type: ControlType.ComponentInstance,
        title: "Custom Back",
        hidden: onlyFor("flip"),
        description: "Optional: your own design for the back.",
    },
    backTitle: { type: ControlType.String, title: "Back Title", defaultValue: "The other side", hidden: (p: any) => p.effect !== "flip" || !!firstChild(p.customBack) },
    backText: {
        type: ControlType.String,
        title: "Back Text",
        displayTextArea: true,
        defaultValue: "Add more detail here: features, a price or a short story.",
        hidden: (p: any) => p.effect !== "flip" || !!firstChild(p.customBack),
    },
    backButton: { type: ControlType.String, title: "Back Button", defaultValue: "Get started", hidden: (p: any) => p.effect !== "flip" || !!firstChild(p.customBack) },
    tilt: {
        type: ControlType.Object,
        title: "Tilt",
        hidden: onlyFor("tilt"),
        controls: {
            angle: { type: ControlType.Number, title: "Angle", defaultValue: DEF.tilt.angle, min: 0, max: 30, unit: "°" },
            shine: { type: ControlType.Number, title: "Shine", defaultValue: DEF.tilt.shine, min: 0, max: 1, step: 0.05 },
            scale: { type: ControlType.Number, title: "Scale", defaultValue: DEF.tilt.scale, min: 1, max: 1.2, step: 0.01 },
        },
    },
    spotlight: {
        type: ControlType.Object,
        title: "Spotlight",
        hidden: onlyFor("spotlight"),
        controls: {
            color: { type: ControlType.Color, title: "Color", defaultValue: DEF.spotlight.color },
            size: { type: ControlType.Number, title: "Size", defaultValue: DEF.spotlight.size, min: 80, max: 800, unit: "px" },
            glow: { type: ControlType.Number, title: "Inner Glow", defaultValue: DEF.spotlight.glow, min: 0, max: 1, step: 0.02 },
            border: { type: ControlType.Number, title: "Border", defaultValue: DEF.spotlight.border, min: 0.5, max: 6, step: 0.5, unit: "px" },
        },
    },
    lift: {
        type: ControlType.Object,
        title: "Lift",
        hidden: onlyFor("lift"),
        controls: {
            distance: { type: ControlType.Number, title: "Distance", defaultValue: DEF.lift.distance, min: 0, max: 40, unit: "px" },
            zoom: { type: ControlType.Number, title: "Image Zoom", defaultValue: DEF.lift.zoom, min: 1, max: 1.3, step: 0.01 },
            shadow: { type: ControlType.Color, title: "Shadow", defaultValue: DEF.lift.shadow },
        },
    },
    flip: {
        type: ControlType.Object,
        title: "Flip",
        hidden: onlyFor("flip"),
        controls: {
            direction: {
                type: ControlType.Enum,
                title: "Direction",
                options: ["horizontal", "vertical"],
                optionTitles: ["Sideways", "Up / Down"],
                displaySegmentedControl: true,
                defaultValue: "horizontal",
            },
            trigger: {
                type: ControlType.Enum,
                title: "Trigger",
                options: ["hover", "click"],
                optionTitles: ["Hover", "Click"],
                displaySegmentedControl: true,
                defaultValue: "hover",
                description: "Phones always flip on tap.",
            },
        },
    },
    parallax: {
        type: ControlType.Object,
        title: "Parallax",
        hidden: onlyFor("parallax"),
        controls: {
            depth: { type: ControlType.Number, title: "Depth", defaultValue: DEF.parallax.depth, min: 0, max: 60, unit: "px" },
            angle: { type: ControlType.Number, title: "Tilt", defaultValue: DEF.parallax.angle, min: 0, max: 20, unit: "°" },
        },
    },
    sweep: {
        type: ControlType.Object,
        title: "Sweep",
        hidden: onlyFor("sweep"),
        controls: {
            color1: { type: ControlType.Color, title: "Color 1", defaultValue: DEF.sweep.color1 },
            color2: { type: ControlType.Color, title: "Color 2", defaultValue: DEF.sweep.color2 },
            color3: { type: ControlType.Color, title: "Color 3", defaultValue: DEF.sweep.color3 },
            width: { type: ControlType.Number, title: "Width", defaultValue: DEF.sweep.width, min: 0.5, max: 6, step: 0.5, unit: "px" },
            lap: { type: ControlType.Number, title: "Lap Time", defaultValue: DEF.sweep.lap, min: 0.5, max: 10, step: 0.1, unit: "s" },
            glow: { type: ControlType.Boolean, title: "Glow", defaultValue: DEF.sweep.glow },
        },
    },
    card: {
        type: ControlType.Object,
        title: "Card Style",
        controls: {
            background: { type: ControlType.Color, title: "Background", defaultValue: DEF.card.background },
            border: { type: ControlType.Color, title: "Border", defaultValue: DEF.card.border },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.card.radius, min: 0, max: 60, unit: "px" },
            padding: { type: ControlType.Number, title: "Padding", defaultValue: DEF.card.padding, min: 0, max: 60, unit: "px" },
            gap: { type: ControlType.Number, title: "Gap", defaultValue: DEF.card.gap, min: 0, max: 60, unit: "px" },
            imageRadius: { type: ControlType.Number, title: "Image Radius", defaultValue: DEF.card.imageRadius, min: 0, max: 60, unit: "px" },
            ratio: {
                type: ControlType.Number,
                title: "Shape",
                defaultValue: DEF.card.ratio,
                min: 0.4,
                max: 2,
                step: 0.01,
                description: "Width ÷ height when the height is set to Fit. 0.78 = portrait, 1 = square.",
            },
            titleColor: { type: ControlType.Color, title: "Title", defaultValue: DEF.card.titleColor },
            textColor: { type: ControlType.Color, title: "Text", defaultValue: DEF.card.textColor },
            tagBackground: { type: ControlType.Color, title: "Tag Fill", defaultValue: DEF.card.tagBackground },
            tagColor: { type: ControlType.Color, title: "Tag Text", defaultValue: DEF.card.tagColor },
            buttonBackground: { type: ControlType.Color, title: "Button Fill", defaultValue: DEF.card.buttonBackground },
            buttonColor: { type: ControlType.Color, title: "Button Text", defaultValue: DEF.card.buttonColor },
            shadow: { type: ControlType.Color, title: "Shadow", defaultValue: DEF.card.shadow },
        },
    },
    titleFont: {
        type: ControlType.Font,
        title: "Title Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 20, variant: "Semibold", lineHeight: "1.2em", letterSpacing: "-0.01em" },
    },
    bodyFont: {
        type: ControlType.Font,
        title: "Body Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, lineHeight: "1.5em" },
    },
    speed: { type: ControlType.Number, title: "Speed", defaultValue: 0.45, min: 0.1, max: 2, step: 0.05, unit: "s" },
    previewHover: {
        type: ControlType.Boolean,
        title: "Preview Hover",
        defaultValue: false,
        description: "Canvas only: show the hover look while you design.",
    },
    animate: {
        type: ControlType.Boolean,
        title: "Animations",
        defaultValue: true,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
