import * as React from "react"
import { useEffect, useRef, useState, useId } from "react"
import { createPortal } from "react-dom"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// Sticky Navbar by Cycloto · https://cycloto.com
// A sticky navigation bar that turns into a floating, blurred bar when you scroll,
// with an optional hide-on-scroll and a full-screen menu on phones and tablets.
// License: MIT · https://github.com/khanmohammadimran/cycloto-components

type NavLink = { label: string; link?: string; newTab?: boolean }

interface Props {
    logoType: "text" | "image"
    logoText: string
    logoImage?: { src: string; srcSet?: string; alt?: string }
    logoSize: number
    logoLink?: string
    links: NavLink[]
    linkGap: number
    showButton: boolean
    buttonText: string
    buttonLink?: string
    font?: React.CSSProperties
    textColor: string
    background: string
    buttonFill: string
    buttonTextColor: string
    scrollStyle: "float" | "bar"
    scrolledBackground: string
    scrolledTextColor: string
    borderColor: string
    blur: number
    shadow: boolean
    maxWidth: number
    floatWidth: number
    barHeight: number
    scrolledHeight: number
    padding: number
    radius: number
    floatGap: number
    scrollDistance: number
    hideOnScroll: boolean
    mobileBreakpoint: number
    menuBackground: string
    menuTextColor: string
    canvasState: "top" | "scrolled"
    duration: number
    style?: React.CSSProperties
}

const E = "cubic-bezier(.2,.8,.2,1)"

function css(c: string, bp: number) {
    const C = "." + c
    const M = "." + c + "-m"
    return [
        C + "{container-type:inline-size;pointer-events:none;box-sizing:border-box;display:flex;justify-content:center;transition:padding var(--d) " + E + ",transform var(--d) " + E + "}",
        C + " *," + M + " *{box-sizing:border-box}",
        C + " .bar{pointer-events:auto;position:relative;display:flex;justify-content:center;height:var(--h);max-width:100%;color:var(--fg);background:var(--bg);border-radius:var(--rad);box-shadow:var(--sh);-webkit-backdrop-filter:var(--bf);backdrop-filter:var(--bf);transition:width var(--d) " + E + ",height var(--d) " + E + ",border-radius var(--d) " + E + ",background-color var(--d) ease,color var(--d) ease,box-shadow var(--d) ease,-webkit-backdrop-filter var(--d) ease,backdrop-filter var(--d) ease}",
        C + " .in{display:flex;align-items:center;width:100%;max-width:var(--mw);height:100%;padding:0 var(--px);gap:24px}",
        C + " .lg{flex:1 1 0;min-width:0;display:flex;align-items:center}",
        C + " .lg a," + M + " .lg a{display:inline-flex;align-items:center;color:inherit;text-decoration:none;min-width:0}",
        C + " .lt," + M + " .lt{font-size:var(--ls);font-weight:600;letter-spacing:-.02em;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        C + " .li," + M + " .li{height:var(--ls);width:auto;max-width:160px;object-fit:contain;display:block}",
        C + " .nl{display:flex;align-items:center;gap:var(--gap);list-style:none;margin:0;padding:0}",
        C + " .nl a{color:inherit;text-decoration:none;opacity:.72;white-space:nowrap;transition:opacity .2s ease}",
        C + " .nl a:hover," + C + " .nl a:focus-visible{opacity:1}",
        C + " .ac{flex:1 1 0;display:flex;align-items:center;justify-content:flex-end;gap:8px}",
        C + " .bt{display:inline-flex;align-items:center;justify-content:center;height:var(--bh);padding:0 18px;border-radius:999px;background:var(--bfill);color:var(--bfg);text-decoration:none;font-weight:500;white-space:nowrap;transition:opacity .2s ease,height var(--d) " + E + "}",
        C + " .bt:hover{opacity:.85}",
        C + " .tg{display:none;flex-direction:column;align-items:center;justify-content:center;gap:5px;width:40px;height:40px;margin-right:-8px;padding:0;border:0;background:transparent;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
        C + " .tg span{display:block;width:18px;height:1.5px;border-radius:2px;background:currentColor}",
        C + " a:focus-visible," + C + " button:focus-visible," + M + " a:focus-visible," + M + " button:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:8px}",
        "@container (max-width:" + Math.max(0, bp - 1) + "px){" + C + " .nl{display:none}" + C + " .tg{display:inline-flex}" + C + " .lg," + C + " .ac{flex:1 1 auto}}",
        "@container (max-width:479px){" + C + " .ac .bt{display:none}}",
        M + "{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;padding:0 var(--px) max(32px,env(safe-area-inset-bottom));overflow-y:auto;background:var(--mbg);color:var(--mfg);opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}",
        M + ".open{opacity:1;visibility:visible;transition:opacity .3s ease}",
        M + " .mh{flex:none;display:flex;align-items:center;justify-content:space-between;gap:16px;height:var(--h0)}",
        M + " .x{position:relative;flex:none;width:40px;height:40px;margin-right:-8px;padding:0;border:0;background:transparent;color:inherit;cursor:pointer}",
        M + " .x span{position:absolute;left:11px;top:19px;width:18px;height:1.5px;border-radius:2px;background:currentColor}",
        M + " .x span:first-child{transform:rotate(45deg)}" + M + " .x span:last-child{transform:rotate(-45deg)}",
        M + " ul{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column}",
        M + " li{border-bottom:1px solid var(--mline)}",
        M + " ul a{display:block;padding:16px 0;font-size:28px;font-weight:500;letter-spacing:-.02em;line-height:1.2;color:inherit;text-decoration:none}",
        M + " li," + M + " .mb{opacity:0;transform:translateY(12px);transition:opacity .4s ease,transform .5s " + E + "}",
        M + ".open li," + M + ".open .mb{opacity:1;transform:none}",
        M + " .mb{margin-top:auto;padding-top:32px}",
        M + " .mb a{display:flex;align-items:center;justify-content:center;height:52px;border-radius:999px;background:var(--bfill);color:var(--bfg);text-decoration:none;font-weight:500}",
        "@media (prefers-reduced-motion:reduce){" + C + "," + C + " *," + M + "," + M + " *{transition-duration:0s!important;transition-delay:0s!important}}",
    ].join("\n")
}

/**
 * Sticky Navbar
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function StickyNavbar(props: Props) {
    const {
        logoType = "text",
        logoText = "Studio",
        logoImage,
        logoSize = 20,
        logoLink,
        links = [],
        linkGap = 32,
        showButton = true,
        buttonText = "Get started",
        buttonLink,
        font,
        textColor = "#FFFFFF",
        background = "rgba(0, 0, 0, 0)",
        buttonFill = "#FFFFFF",
        buttonTextColor = "#000000",
        scrollStyle = "float",
        scrolledBackground = "rgba(17, 17, 19, 0.72)",
        scrolledTextColor = "#FFFFFF",
        borderColor = "rgba(255, 255, 255, 0.12)",
        blur = 16,
        shadow = true,
        maxWidth = 1200,
        floatWidth = 760,
        barHeight = 72,
        scrolledHeight = 56,
        padding = 24,
        radius = 999,
        floatGap = 12,
        scrollDistance = 40,
        hideOnScroll = false,
        mobileBreakpoint = 810,
        menuBackground = "#000000",
        menuTextColor = "#FFFFFF",
        canvasState = "top",
        duration = 450,
        style,
    } = props

    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const c = "cysn" + useId().replace(/[^a-zA-Z0-9]/g, "")
    const menuId = c + "-menu"
    const rootRef = useRef<HTMLDivElement | null>(null)
    const toggleRef = useRef<HTMLButtonElement | null>(null)
    const firstRef = useRef<HTMLAnchorElement | null>(null)
    const [live, setLive] = useState(false)
    const [hidden, setHidden] = useState(false)
    const [open, setOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [rw, setRw] = useState(0)
    const scrolled = isCanvas ? canvasState === "scrolled" : live
    const float = scrollStyle === "float" && scrolled

    useEffect(() => setMounted(true), [])

    useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver((entries) => setRw(entries[0].contentRect.width))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    useEffect(() => {
        if (isCanvas || typeof window === "undefined") return
        let anchor = window.scrollY
        let raf = 0
        const run = () => {
            raf = 0
            const y = Math.max(0, window.scrollY)
            setLive(y > scrollDistance)
            if (!hideOnScroll || y <= scrollDistance) {
                setHidden(false)
                anchor = y
                return
            }
            const d = y - anchor
            if (Math.abs(d) < 8) return
            setHidden(d > 0 && y > Math.max(scrollDistance, barHeight * 2))
            anchor = y
        }
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(run)
        }
        run()
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener("scroll", onScroll)
        }
    }, [isCanvas, scrollDistance, hideOnScroll, barHeight])

    useEffect(() => {
        if (!open) return
        const html = document.documentElement
        const prev = html.style.overflow
        html.style.overflow = "hidden"
        const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
        const resize = () => {
            const el = rootRef.current
            if (el && el.getBoundingClientRect().width >= mobileBreakpoint) setOpen(false)
        }
        window.addEventListener("keydown", key)
        window.addEventListener("resize", resize)
        const t = window.setTimeout(() => firstRef.current && firstRef.current.focus(), 60)
        return () => {
            html.style.overflow = prev
            window.removeEventListener("keydown", key)
            window.removeEventListener("resize", resize)
            window.clearTimeout(t)
            if (toggleRef.current) toggleRef.current.focus()
        }
    }, [open, mobileBreakpoint])

    const h = scrolled ? scrolledHeight : barHeight
    const barWidth = rw
        ? float
            ? Math.max(0, Math.min(floatWidth, rw - floatGap * 2))
            : rw
        : "100%"
    const vars = {
        "--d": duration + "ms",
        "--h": h + "px",
        "--h0": barHeight + "px",
        "--fg": scrolled ? scrolledTextColor : textColor,
        "--bg": scrolled ? scrolledBackground : background,
        "--rad": (float ? radius : 0) + "px",
        "--sh": scrolled
            ? (float ? "inset 0 0 0 1px " + borderColor : "inset 0 -1px 0 " + borderColor) +
              (shadow && float ? ", 0 8px 32px rgba(0, 0, 0, 0.24)" : "")
            : "none",
        "--bf": scrolled && blur > 0 ? "blur(" + blur + "px)" : "none",
        "--mw": (float ? 100000 : maxWidth) + "px",
        "--px": padding + "px",
        "--ls": logoSize + "px",
        "--gap": linkGap + "px",
        "--bh": Math.max(28, Math.min(40, h - 16)) + "px",
        "--bfill": buttonFill,
        "--bfg": buttonTextColor,
        "--mbg": menuBackground,
        "--mfg": menuTextColor,
        "--mline": borderColor,
    } as React.CSSProperties

    const fontStyle = {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 15,
        fontWeight: 500,
        letterSpacing: "-0.01em",
        lineHeight: 1,
        ...font,
    } as React.CSSProperties

    const hasLogoImage = logoType === "image" && logoImage && logoImage.src
    const logoInner = hasLogoImage ? (
        <img className="li" src={logoImage!.src} srcSet={logoImage!.srcSet} alt={logoImage!.alt || logoText || "Logo"} />
    ) : (
        <span className="lt">{logoText}</span>
    )
    const logo = (
        <div className="lg">
            <a href={logoLink || "/"} aria-label={hasLogoImage ? undefined : logoText ? undefined : "Home"} onClick={() => setOpen(false)}>
                {logoInner}
            </a>
        </div>
    )
    const items = (links || []).filter((l) => l && l.label)
    const target = (l: NavLink) => (l.newTab ? { target: "_blank", rel: "noopener" } : {})

    const menu =
        mounted && !isCanvas
            ? createPortal(
                  <div
                      className={c + "-m" + (open ? " open" : "")}
                      id={menuId}
                      role="dialog"
                      aria-modal="true"
                      aria-label="Menu"
                      style={{ ...vars, ...fontStyle }}
                  >
                      <div className="mh">
                          {logo}
                          <button type="button" className="x" aria-label="Close menu" onClick={() => setOpen(false)}>
                              <span />
                              <span />
                          </button>
                      </div>
                      <ul>
                          {items.map((l, i) => (
                              <li key={i} style={{ transitionDelay: open ? 60 + i * 40 + "ms" : "0ms" }}>
                                  <a ref={i === 0 ? firstRef : undefined} href={l.link || "#"} {...target(l)} onClick={() => setOpen(false)}>
                                      {l.label}
                                  </a>
                              </li>
                          ))}
                      </ul>
                      {showButton && buttonText ? (
                          <div className="mb" style={{ transitionDelay: open ? 60 + items.length * 40 + "ms" : "0ms" }}>
                              <a href={buttonLink || "#"} onClick={() => setOpen(false)}>
                                  {buttonText}
                              </a>
                          </div>
                      ) : null}
                  </div>,
                  document.body
              )
            : null

    return (
        <div
            ref={rootRef}
            className={c}
            style={{
                ...vars,
                ...fontStyle,
                width: "100%",
                ...style,
                paddingTop: float ? floatGap : 0,
                transform: hidden && !open ? "translateY(calc(-100% - 8px))" : "none",
            }}
        >
            <style>{css(c, mobileBreakpoint)}</style>
            <nav className="bar" aria-label="Main" style={{ width: barWidth }}>
                <div className="in">
                    {logo}
                    {items.length ? (
                        <ul className="nl">
                            {items.map((l, i) => (
                                <li key={i}>
                                    <a href={l.link || "#"} {...target(l)}>
                                        {l.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    <div className="ac">
                        {showButton && buttonText ? (
                            <a className="bt" href={buttonLink || "#"}>
                                {buttonText}
                            </a>
                        ) : null}
                        {items.length || showButton ? (
                            <button
                                ref={toggleRef}
                                type="button"
                                className="tg"
                                aria-label="Open menu"
                                aria-expanded={open}
                                aria-controls={menuId}
                                onClick={() => setOpen(true)}
                            >
                                <span />
                                <span />
                            </button>
                        ) : null}
                    </div>
                </div>
            </nav>
            {menu}
        </div>
    )
}

StickyNavbar.displayName = "Sticky Navbar"

addPropertyControls(StickyNavbar, {
    logoType: {
        type: ControlType.Enum,
        title: "Logo",
        defaultValue: "text",
        options: ["text", "image"],
        optionTitles: ["Text", "Image"],
        displaySegmentedControl: true,
    },
    logoText: { type: ControlType.String, title: "Logo Text", defaultValue: "Studio" },
    logoImage: {
        type: ControlType.ResponsiveImage,
        title: "Logo Image",
        hidden: (p: Props) => p.logoType !== "image",
    },
    logoSize: { type: ControlType.Number, title: "Logo Size", defaultValue: 20, min: 10, max: 64, step: 1, unit: "px" },
    logoLink: { type: ControlType.Link, title: "Logo Link" },
    links: {
        type: ControlType.Array,
        title: "Links",
        maxCount: 8,
        control: {
            type: ControlType.Object,
            controls: {
                label: { type: ControlType.String, title: "Label", defaultValue: "Link" },
                link: { type: ControlType.Link, title: "Link" },
                newTab: { type: ControlType.Boolean, title: "New Tab", defaultValue: false },
            },
        },
        defaultValue: [
            { label: "Work", link: "#" },
            { label: "Services", link: "#" },
            { label: "About", link: "#" },
            { label: "Journal", link: "#" },
        ],
    },
    linkGap: { type: ControlType.Number, title: "Link Gap", defaultValue: 32, min: 8, max: 80, step: 1, unit: "px" },
    showButton: { type: ControlType.Boolean, title: "Button", defaultValue: true },
    buttonText: { type: ControlType.String, title: "Button Text", defaultValue: "Get started", hidden: (p: Props) => !p.showButton },
    buttonLink: { type: ControlType.Link, title: "Button Link", hidden: (p: Props) => !p.showButton },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, letterSpacing: "-0.01em" },
    },
    textColor: { type: ControlType.Color, title: "Text", defaultValue: "#FFFFFF" },
    background: { type: ControlType.Color, title: "Background", defaultValue: "rgba(0, 0, 0, 0)" },
    buttonFill: { type: ControlType.Color, title: "Button Fill", defaultValue: "#FFFFFF" },
    buttonTextColor: { type: ControlType.Color, title: "Button Text", defaultValue: "#000000" },
    scrollStyle: {
        type: ControlType.Enum,
        title: "On Scroll",
        defaultValue: "float",
        options: ["float", "bar"],
        optionTitles: ["Floating", "Full Width"],
        displaySegmentedControl: true,
    },
    scrolledBackground: { type: ControlType.Color, title: "Scrolled Fill", defaultValue: "rgba(17, 17, 19, 0.72)" },
    scrolledTextColor: { type: ControlType.Color, title: "Scrolled Text", defaultValue: "#FFFFFF" },
    borderColor: { type: ControlType.Color, title: "Border", defaultValue: "rgba(255, 255, 255, 0.12)" },
    blur: { type: ControlType.Number, title: "Blur", defaultValue: 16, min: 0, max: 40, step: 1, unit: "px" },
    shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: true, hidden: (p: Props) => p.scrollStyle !== "float" },
    maxWidth: { type: ControlType.Number, title: "Max Width", defaultValue: 1200, min: 600, max: 2400, step: 10, unit: "px" },
    floatWidth: {
        type: ControlType.Number,
        title: "Float Width",
        defaultValue: 760,
        min: 320,
        max: 1600,
        step: 10,
        unit: "px",
        hidden: (p: Props) => p.scrollStyle !== "float",
    },
    barHeight: { type: ControlType.Number, title: "Height", defaultValue: 72, min: 40, max: 140, step: 1, unit: "px" },
    scrolledHeight: { type: ControlType.Number, title: "Scrolled Height", defaultValue: 56, min: 36, max: 140, step: 1, unit: "px" },
    padding: { type: ControlType.Number, title: "Padding", defaultValue: 24, min: 0, max: 80, step: 1, unit: "px" },
    radius: {
        type: ControlType.Number,
        title: "Radius",
        defaultValue: 999,
        min: 0,
        max: 999,
        step: 1,
        unit: "px",
        hidden: (p: Props) => p.scrollStyle !== "float",
    },
    floatGap: {
        type: ControlType.Number,
        title: "Top Gap",
        defaultValue: 12,
        min: 0,
        max: 48,
        step: 1,
        unit: "px",
        hidden: (p: Props) => p.scrollStyle !== "float",
    },
    scrollDistance: { type: ControlType.Number, title: "Scroll Start", defaultValue: 40, min: 0, max: 800, step: 10, unit: "px" },
    hideOnScroll: {
        type: ControlType.Boolean,
        title: "Hide on Scroll",
        defaultValue: false,
        description: "Hides while scrolling down, comes back when scrolling up.",
    },
    mobileBreakpoint: {
        type: ControlType.Number,
        title: "Menu Below",
        defaultValue: 810,
        min: 0,
        max: 1600,
        step: 10,
        unit: "px",
        description: "Below this width the links fold into a menu button.",
    },
    menuBackground: { type: ControlType.Color, title: "Menu Fill", defaultValue: "#000000" },
    menuTextColor: { type: ControlType.Color, title: "Menu Text", defaultValue: "#FFFFFF" },
    canvasState: {
        type: ControlType.Enum,
        title: "Canvas View",
        defaultValue: "top",
        options: ["top", "scrolled"],
        optionTitles: ["Top", "Scrolled"],
        displaySegmentedControl: true,
        description: "Only changes the canvas. The live site follows the scroll.",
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
