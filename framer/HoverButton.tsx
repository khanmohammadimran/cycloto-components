import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

// Hover Button by Cycloto · https://cycloto.com
// 6 hover effects in one button: Text Roll, Cursor Fill, Magnetic, Arrow Slide, Spotlight, Letter Wave.
// License: MIT · https://github.com/khanmohammadimran/cycloto-components

type Effect = "roll" | "fill" | "magnetic" | "arrow" | "spotlight" | "wave"

interface Props {
    effect: Effect
    text: string
    link?: string
    newTab: boolean
    font?: React.CSSProperties
    background: string
    textColor: string
    hoverColors: boolean
    hoverBackground: string
    hoverTextColor: string
    accentColor: string
    borderWidth: number
    borderColor: string
    buttonHeight: number
    padding: number
    radius: number
    duration: number
    strength: number
    showArrow: boolean
    arrowMotion: "slide" | "tilt" | "straighten"
    style?: React.CSSProperties
}

const EASE = "cubic-bezier(.7,0,.2,1)"
const CSS = `
.cyhb{position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.6em;height:var(--h);padding:0 var(--px);border-radius:var(--r);border:0;margin:0;cursor:pointer;text-decoration:none;white-space:nowrap;line-height:1;background:var(--bg);color:var(--fg);box-shadow:inset 0 0 0 var(--bw) var(--bd);transition:background-color var(--d) ease,color var(--d) ease,transform var(--d) cubic-bezier(.2,.8,.2,1),padding var(--d) ${EASE};-webkit-tap-highlight-color:transparent}
.cyhb.on{background:var(--hbg);color:var(--hfg)}
.cyhb:focus{outline:none}.cyhb:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
.cyhb .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cyhb .l{position:relative;display:inline-flex;min-width:0;max-width:100%;overflow:hidden}
.cyhb .t,.cyhb.roll .l span{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cyhb.wave .l{overflow:visible}
.cyhb .c,.cyhb .i{flex:none}
.cyhb.roll .l span{flex:none;height:1.2em}
.cyhb .i{display:inline-flex;font-size:1.1em;transition:transform var(--d) ${EASE}}
.cyhb.on .i{transform:translateX(3px)}
.cyhb.roll .l{flex-direction:column;height:1.2em;line-height:1.2em;overflow:hidden}
.cyhb.roll .l span{display:block;transition:transform var(--d) ${EASE}}
.cyhb.roll.on .l span{transform:translateY(-100%)}
@property --cyhb-fill{syntax:"<length>";inherits:false;initial-value:0px}
.cyhb.fill{background:radial-gradient(circle at var(--fx,50%) var(--fy,50%),var(--hbg) calc(var(--cyhb-fill) - 1px),var(--bg) var(--cyhb-fill));transition:--cyhb-fill calc(var(--d) * 1.2) ease,color var(--d) ease,transform var(--d) cubic-bezier(.2,.8,.2,1)}
.cyhb.fill.on{--cyhb-fill:var(--grow,0px)}
.cyhb.magnetic{transition-duration:var(--d),var(--d),.25s,var(--d)}
.cyhb.magnetic .l{transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.cyhb.arrow{padding-right:calc((var(--h) - var(--c)) / 2)}
.cyhb.arrow.on{padding-right:calc((var(--h) - var(--c)) / 2 + 4px)}
.cyhb .c{position:relative;width:var(--c);height:var(--c);border-radius:50%;background:var(--acc);color:var(--bg);overflow:hidden;flex:none;transition:transform var(--d) ${EASE}}
.cyhb .c svg{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;transition:transform var(--d) ${EASE}}
.cyhb .c svg+svg{transform:translateX(calc(var(--c) * -1))}
.cyhb.arrow.on .c svg{transform:translateX(var(--c))}
.cyhb.arrow.on .c svg+svg{transform:translateX(0)}
.cyhb.arrow.on .c{transform:scale(1.06)}
.cyhb.rot .c svg{transform:rotate(var(--r0))}
.cyhb.rot.on .c svg{transform:rotate(var(--r1))}
.cyhb.rot .i{transform:rotate(var(--r0))}
.cyhb.rot.on .i{transform:rotate(var(--r1))}
.cyhb.spotlight::before,.cyhb.spotlight::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none}
.cyhb.spotlight::before{padding:max(1.5px,var(--bw));z-index:1;background:radial-gradient(var(--spot) circle at var(--x,50%) var(--y,50%),var(--acc),var(--bd) 70%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.cyhb.spotlight::after{z-index:-1;background:radial-gradient(calc(var(--spot) * .75) circle at var(--x,50%) var(--y,50%),var(--acc),transparent);opacity:0;transition:opacity var(--d) ease}
.cyhb.spotlight.on::after{opacity:.28}
.cyhb.spotlight::before{opacity:0;transition:opacity var(--d) ease}.cyhb.spotlight.on::before{opacity:1}
.cyhb.wave .l span{display:inline-block;white-space:pre}
.cyhb.wave.play .l span{animation:cyhb-jump calc(var(--d) * 1.2) cubic-bezier(.3,1.5,.5,1) both}
@keyframes cyhb-jump{0%{transform:translateY(0)}40%{transform:translateY(-.4em)}100%{transform:translateY(0)}}
@media (prefers-reduced-motion:reduce){.cyhb,.cyhb *,.cyhb::before,.cyhb::after{transition-duration:0s!important;animation:none!important}.cyhb.roll.on .l span,.cyhb.arrow.on .c svg,.cyhb.on .i{transform:none}.cyhb.arrow.on .c svg+svg{transform:translateX(calc(var(--c) * -1))}}
`

function Arrow() {
    return (
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
        </svg>
    )
}

function reduced() {
    return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Hover Button
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function HoverButton(props: Props) {
    const {
        effect = "roll", text = "Get started", link, newTab, font, background, textColor,
        hoverColors, hoverBackground, hoverTextColor, accentColor, borderWidth, borderColor,
        buttonHeight, padding, radius, duration, strength, showArrow, arrowMotion = "slide", style,
    } = props
    const rot = arrowMotion === "tilt" || arrowMotion === "straighten"
    // Not called "height": Framer passes its own layout height under that name.
    const height = typeof buttonHeight === "number" && buttonHeight > 0 ? buttonHeight : 48
    const ref = useRef<HTMLElement | null>(null)
    const wrapRef = useRef<HTMLDivElement | null>(null)
    const labelRef = useRef<HTMLSpanElement | null>(null)
    const timer = useRef<number>(0)
    const [on, setOn] = useState(false)
    const [play, setPlay] = useState(0)
    const fill = effect === "fill"

    useEffect(() => () => window.clearTimeout(timer.current), [])

    // Magnetic: the button starts pulling toward the mouse before it is touched.
    // Measured on the still wrapper, so the moving button never jitters.
    useEffect(() => {
        if (effect !== "magnetic" || typeof window === "undefined") return
        let raf = 0
        const reset = () => {
            if (ref.current) ref.current.style.transform = ""
            if (labelRef.current) labelRef.current.style.transform = ""
        }
        const move = (e: PointerEvent) => {
            if (e.pointerType === "touch" || reduced()) return
            cancelAnimationFrame(raf)
            raf = requestAnimationFrame(() => {
                const w = wrapRef.current
                if (!w || !ref.current || !labelRef.current) return
                const r = w.getBoundingClientRect()
                const m = Math.max(30, height * 0.9) // reach around the button
                const x = e.clientX, y = e.clientY
                if (x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m) return reset()
                const dx = (x - (r.left + r.width / 2)) * strength
                const dy = (y - (r.top + r.height / 2)) * strength
                ref.current.style.transform = `translate(${dx}px,${dy}px)`
                labelRef.current.style.transform = `translate(${dx * 0.35}px,${dy * 0.35}px)`
            })
        }
        window.addEventListener("pointermove", move, { passive: true })
        document.documentElement.addEventListener("pointerleave", reset)
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener("pointermove", move)
            document.documentElement.removeEventListener("pointerleave", reset)
            reset()
        }
    }, [effect, height, strength])

    const hbg = hoverColors ? hoverBackground : fill ? textColor : background
    const hfg = hoverColors ? hoverTextColor : fill ? background : textColor
    const c = Math.max(20, height - 12)

    const vars = {
        "--bg": background, "--fg": textColor, "--hbg": hbg, "--hfg": hfg,
        "--acc": accentColor, "--bd": borderColor, "--bw": borderWidth + "px",
        "--h": height + "px", "--px": padding + "px", "--r": radius + "px",
        "--d": duration + "ms", "--c": c + "px", "--spot": Math.max(60, height * 2.5) + "px",
        "--r0": arrowMotion === "straighten" ? "-45deg" : "0deg", "--r1": arrowMotion === "tilt" ? "-45deg" : "0deg",
    } as React.CSSProperties

    const pos = (e: React.PointerEvent | React.FocusEvent) => {
        const el = ref.current
        if (!el || !("clientX" in e)) return null
        const r = el.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }
    }
    // Cursor Fill: the fill is painted into the button's own background (one layer,
    // one edge), so no light ring, gap or notch can show at the rounded edge.
    const placeDot = (p: { x: number; y: number; w: number; h: number } | null, grow: boolean) => {
        if (!fill || !p || !ref.current) return
        ref.current.style.setProperty("--fx", p.x + "px")
        ref.current.style.setProperty("--fy", p.y + "px")
        if (grow) {
            const w = Math.max(p.x, p.w - p.x), h = Math.max(p.y, p.h - p.y)
            // 30% past the farthest corner: the edges are covered while the fill is still fast
            ref.current.style.setProperty("--grow", 1.3 * Math.sqrt(w * w + h * h) + 2 + "px")
        }
    }
    const enter = (e?: React.PointerEvent) => {
        if (e) placeDot(pos(e), true)
        if (effect === "wave" && !on) setPlay((n) => n + 1)
        setOn(true)
    }
    const leave = (e?: React.PointerEvent) => {
        if (e) placeDot(pos(e), false)
        setOn(false)
    }

    const handlers = {
        onPointerEnter: (e: React.PointerEvent) => e.pointerType !== "touch" && enter(e),
        onPointerLeave: (e: React.PointerEvent) => e.pointerType !== "touch" && leave(e),
        onPointerDown: (e: React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            window.clearTimeout(timer.current)
            if (effect === "spotlight") {
                // the light starts where the finger taps
                const p = pos(e)
                if (p && ref.current) {
                    ref.current.style.setProperty("--x", p.x + "px")
                    ref.current.style.setProperty("--y", p.y + "px")
                }
            }
            enter(e)
        },
        onPointerUp: (e: React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => leave(), Math.max(350, duration + 150))
        },
        onPointerMove: (e: React.PointerEvent) => {
            if (effect !== "spotlight") return
            const p = pos(e)
            if (!p || !ref.current) return
            ref.current.style.setProperty("--x", p.x + "px")
            ref.current.style.setProperty("--y", p.y + "px")
        },
        onFocus: () => {
            if (ref.current && ref.current.matches(":focus-visible")) enter()
        },
        onBlur: () => leave(),
    }

    let label: React.ReactNode = <span className="t">{text}</span>
    if (effect === "roll") label = (<><span>{text}</span><span>{text}</span></>)
    if (effect === "wave")
        label = Array.from(text).map((ch, i) => (
            <span key={i + "-" + play} style={{ animationDelay: i * 28 + "ms" }}>{ch}</span>
        ))

    const className = ["cyhb", effect, on ? "on" : "", effect === "wave" && play > 0 ? "play" : "", rot ? "rot" : ""].join(" ")
    const inner = (
        <>
            <span className="sr">{text}</span>
            <span ref={labelRef} className="l" aria-hidden="true">{label}</span>
            {effect === "arrow" ? (
                <span className="c" aria-hidden="true"><Arrow />{rot ? null : <Arrow />}</span>
            ) : showArrow ? (
                <span className="i" aria-hidden="true"><Arrow /></span>
            ) : null}
        </>
    )
    const common = {
        ref: ref as any,
        className,
        // Size is written inline as well as in the stylesheet, so Framer's site
        // styles can't squash the button in Preview or on the live site.
        style: {
            ...vars, fontFamily: "Inter, system-ui, sans-serif", fontSize: 15, fontWeight: 500, letterSpacing: "-0.01em", ...font,
            lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
            height, minHeight: height, maxHeight: height, margin: 0, borderRadius: radius,
            flex: "1 1 auto", minWidth: 0, maxWidth: "100%", // shrinks on small screens, fills a Fill/Fixed width
            paddingTop: 0, paddingBottom: 0, paddingLeft: padding,
            paddingRight: effect === "arrow" ? (height - c) / 2 + (on ? 4 : 0) : padding,
        } as React.CSSProperties,
        ...handlers,
    }

    return (
        <div ref={wrapRef} style={{ display: "flex", alignItems: "center", justifyContent: "center", maxWidth: "100%", ...style }}>
            <style>{CSS}</style>
            {link ? (
                <a href={link} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener" : undefined} {...common}>{inner}</a>
            ) : (
                <button type="button" {...common}>{inner}</button>
            )}
        </div>
    )
}

HoverButton.displayName = "Hover Button"

addPropertyControls(HoverButton, {
    effect: {
        type: ControlType.Enum,
        title: "Effect",
        defaultValue: "roll",
        options: ["roll", "fill", "magnetic", "arrow", "spotlight", "wave"],
        optionTitles: ["Text Roll", "Cursor Fill", "Magnetic", "Arrow Slide", "Spotlight", "Letter Wave"],
    },
    text: { type: ControlType.String, title: "Text", defaultValue: "Get started" },
    link: { type: ControlType.Link, title: "Link" },
    newTab: { type: ControlType.Boolean, title: "New Tab", defaultValue: false },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, letterSpacing: "-0.01em" },
    },
    background: { type: ControlType.Color, title: "Background", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "Text Color", defaultValue: "#000000" },
    hoverColors: {
        type: ControlType.Boolean,
        title: "Hover Colors",
        defaultValue: false,
        description: "Off: Cursor Fill swaps background and text colors, other effects keep them.",
    },
    hoverBackground: { type: ControlType.Color, title: "Hover Fill", defaultValue: "#000000", hidden: (p: Props) => !p.hoverColors },
    hoverTextColor: { type: ControlType.Color, title: "Hover Text", defaultValue: "#FFFFFF", hidden: (p: Props) => !p.hoverColors },
    accentColor: {
        type: ControlType.Color,
        title: "Accent",
        defaultValue: "#000000",
        description: "Arrow circle, spotlight light and focus ring.",
    },
    borderWidth: { type: ControlType.Number, title: "Border", defaultValue: 0, min: 0, max: 6, step: 1, unit: "px" },
    borderColor: { type: ControlType.Color, title: "Border Color", defaultValue: "rgba(0, 0, 0, 0.12)" },
    buttonHeight: { type: ControlType.Number, title: "Height", defaultValue: 48, min: 28, max: 96, step: 1, unit: "px" },
    padding: { type: ControlType.Number, title: "Padding", defaultValue: 26, min: 0, max: 80, step: 1, unit: "px" },
    radius: { type: ControlType.Number, title: "Radius", defaultValue: 999, min: 0, max: 999, step: 1, unit: "px" },
    strength: {
        type: ControlType.Number,
        title: "Pull",
        defaultValue: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
        hidden: (p: Props) => p.effect !== "magnetic",
    },
    showArrow: {
        type: ControlType.Boolean,
        title: "Arrow Icon",
        defaultValue: false,
        hidden: (p: Props) => p.effect === "arrow",
    },
    arrowMotion: {
        type: ControlType.Enum,
        title: "Arrow Move",
        defaultValue: "slide",
        options: ["slide", "tilt", "straighten"],
        optionTitles: ["Slide", "0° → -45° on hover", "-45° → 0° on hover"],
        hidden: (p: Props) => p.effect !== "arrow" && !p.showArrow,
    },
    duration: {
        type: ControlType.Number,
        title: "Speed",
        defaultValue: 450,
        min: 100,
        max: 1500,
        step: 25,
        unit: "ms",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
