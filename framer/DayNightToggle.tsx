// Day & Night Toggle by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// Switches the whole site between the Light and Dark values of its Framer color styles.
// Drag the sun and night spreads over the real page, or just click.
// No dark colors yet? Auto Dark makes them from the light ones.

const SKY = { day: "#4AA3FF", night: "#0B1033", sun: "#FFC53D", moon: "#E8EBF7" }
const TINT = {
    trackLight: "#E9EAEE",
    trackDark: "#26262C",
    knobLight: "#FFFFFF",
    knobDark: "#111113",
    iconLight: "#111113",
    iconDark: "#FFFFFF",
}

// Runs in the browser, first from a small script in the page (so the right theme shows
// before the page is drawn) and again when React is ready. It must stay self-contained.
// The window and document are handed in, because publishing can rename them in here.
function engine(cfg: any, w: any, d: any) {
    var h: any = d.documentElement,
        T: any = w.__cycTheme
    if (!T) {
        T = w.__cycTheme = { light: {}, dark: {}, bg: "", pages: {}, mem: "" }
        T.system = function () {
            return w.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
        }
        T.auto = function () {
            if (T.cfg.start !== "time") return T.system()
            var n = new Date(),
                t = n.getHours() + n.getMinutes() / 60,
                a = T.cfg.from,
                b = T.cfg.to
            return (a > b ? t >= a || t < b : t >= a && t < b) ? "dark" : "light"
        }
        T.saved = function () {
            if (T.cfg.remember) {
                try {
                    return w.localStorage.getItem("cyc-theme") || T.mem
                } catch (e) {}
            }
            return T.mem
        }
        T.pref = function () {
            var p = T.saved()
            if (p === "light" || p === "dark" || p === "auto") return p
            return T.cfg.start === "light" || T.cfg.start === "dark" ? T.cfg.start : "auto"
        }
        T.resolve = function (p: any) {
            return p === "light" || p === "dark" ? p : T.auto()
        }
        T.show = function (theme: any, pref: any) {
            h.setAttribute("data-theme", theme)
            h.setAttribute("data-theme-pref", pref)
            h.style.colorScheme = theme
        }
        T.save = function (p: any) {
            T.mem = p
            if (T.cfg.remember) {
                try {
                    w.localStorage.setItem("cyc-theme", p)
                } catch (e) {}
            }
        }
        // Read a color: #rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba(), white and black.
        T.read = function (s: any) {
            s = String(s).trim().toLowerCase()
            if (s === "white") s = "#fff"
            if (s === "black") s = "#000"
            var m = s.match(/^#([0-9a-f]{3,8})$/i),
                x: any
            if (m) {
                x = m[1]
                if (x.length < 5) x = x.replace(/./g, "$&$&")
                return [0, 2, 4, 6].map(function (i) {
                    return x.length > i ? parseInt(x.slice(i, i + 2), 16) / 255 : 1
                })
            }
            m = s.match(/^rgba?\(([^)]+)\)$/i)
            if (!m) return null
            x = m[1].split(/[\s,\/]+/).filter(Boolean)
            if (x.length < 3) return null
            return [0, 1, 2, 3].map(function (i) {
                if (i === 3) return x[3] === undefined ? 1 : /%/.test(x[3]) ? parseFloat(x[3]) / 100 : parseFloat(x[3])
                return parseFloat(x[i]) / 255
            })
        }
        // Turn a light color into its night partner. Greys and soft tints swap light for dark,
        // strong brand colors stay as they are.
        T.flip = function (s: any) {
            var c = T.read(s)
            if (!c || c.some(isNaN)) return s
            var l = c.slice(0, 3).map(function (v: any) {
                return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
            })
            var L = Math.cbrt(0.4122214708 * l[0] + 0.5363325363 * l[1] + 0.0514459929 * l[2]),
                M = Math.cbrt(0.2119034982 * l[0] + 0.6806995451 * l[1] + 0.1073969566 * l[2]),
                S = Math.cbrt(0.0883024619 * l[0] + 0.2817188376 * l[1] + 0.6299787005 * l[2])
            var y = 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S,
                a = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S,
                b = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S,
                k = Math.sqrt(a * a + b * b)
            if (k > ((y > 0.85 || y < 0.35) ? 0.1 : 0.05)) return s
            // White becomes near black, black becomes near white, and cards stay a little lighter than the page.
            y = y > 0.5 ? 0.16 + (1 - y) * 1.1 : 0.99 - y * 0.45
            if (k > 0.04) {
                a *= 0.04 / k
                b *= 0.04 / k
            }
            L = Math.pow(y + 0.3963377774 * a + 0.2158037573 * b, 3)
            M = Math.pow(y - 0.1055613458 * a - 0.0638541728 * b, 3)
            S = Math.pow(y - 0.0894841775 * a - 1.291485548 * b, 3)
            var o = [
                4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
                -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
                -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
            ].map(function (v) {
                v = Math.min(1, Math.max(0, v))
                return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))
            })
            return "rgba(" + o.join(",") + "," + c[3] + ")"
        }
        // Collect the site's color styles from its own CSS.
        T.walk = function (rules: any, dark: any) {
            for (var i = 0; i < rules.length; i++) {
                var r = rules[i]
                if (r.media && r.cssRules) {
                    if (/prefers-color-scheme:\s*dark/.test(r.media.mediaText)) T.walk(r.cssRules, true)
                    else if (/prefers-color-scheme:\s*light/.test(r.media.mediaText)) T.walk(r.cssRules, false)
                } else if (r.style && r.selectorText && /(^|,)\s*(html\s+body|body|html|:root)\s*(,|$)/.test(r.selectorText)) {
                    for (var j = 0; j < r.style.length; j++) {
                        var n = r.style[j]
                        if (n.indexOf("--token-") === 0) (dark ? T.dark : T.light)[n] = r.style.getPropertyValue(n).trim()
                    }
                    var g = r.style.getPropertyValue("background-color") || r.style.getPropertyValue("background")
                    if (!dark && g && g.indexOf("var(") < 0 && T.read(g)) T.bg = g
                } else if (r.cssRules && !r.selectorText) T.walk(r.cssRules, dark)
            }
        }
        // Collect page backgrounds typed in by hand (not a color style). They sit on the page frame itself.
        T.page = function (rules: any, media: any, roots: any) {
            for (var i = 0; i < rules.length; i++) {
                var r = rules[i]
                if (r.style && r.selectorText) {
                    var g = r.style.getPropertyValue("background-color")
                    if (!g || (g.indexOf("var(") < 0 && !T.read(g))) continue
                    r.selectorText.split(",").forEach(function (sel: any) {
                        sel = sel.trim()
                        if (sel.charAt(0) !== ".") return
                        try {
                            for (var j = 0; j < roots.length; j++) if (roots[j].matches(sel)) T.pages[media + "|" + sel] = { media: media, sel: sel, bg: g }
                        } catch (e) {}
                    })
                } else if (r.media && r.cssRules) {
                    if (!media && !/prefers-color-scheme/.test(r.media.mediaText)) T.page(r.cssRules, r.media.mediaText, roots)
                } else if (r.cssRules) T.page(r.cssRules, media, roots)
            }
        }
        T.colors = function () {
            var roots = d.querySelectorAll("[data-framer-root],[data-layout-template]")
            for (var i = 0; i < d.styleSheets.length; i++) {
                var s = d.styleSheets[i]
                if (s.ownerNode && s.ownerNode.id === "cyc-theme-colors") continue
                try {
                    T.walk(s.cssRules, false)
                    T.page(s.cssRules, "", roots)
                } catch (e) {}
            }
            var fill = T.cfg.fill === "always" || (T.cfg.fill === "smart" && !Object.keys(T.dark).length),
                a = "",
                b = ""
            for (var n in T.light) {
                var v = T.dark[n] || (fill ? T.flip(T.light[n]) : "")
                if (!v) continue
                a += n + ":" + T.light[n] + ";"
                b += n + ":" + v + ";"
            }
            // A typed-in page background has no dark color of its own, so it gets one unless Auto Dark is off.
            // Without color styles nothing else would change, so the page stays as it is.
            // When the site has its own dark colors, only a light page changes.
            var night = function (g: any) {
                if (g.indexOf("var(") >= 0) return g
                var c = T.read(g)
                if (!c || T.cfg.fill === "off" || !Object.keys(T.light).length) return g
                return fill || c[0] + c[1] + c[2] > 1.5 ? T.flip(g) : g
            }
            if (T.bg && night(T.bg) !== T.bg) b += "background:" + night(T.bg) + ";"
            var more = ""
            for (var k in T.pages) {
                var p = T.pages[k],
                    rule = 'html[data-theme="dark"] body ' + p.sel + "{background-color:" + night(p.bg) + "}"
                more += p.media ? "@media " + p.media + "{" + rule + "}" : rule
            }
            var css = 'html[data-theme="light"] body{' + a + '}html[data-theme="dark"] body{' + b + "}" + more,
                el = d.getElementById("cyc-theme-colors")
            if (!el) {
                el = d.createElement("style")
                el.id = "cyc-theme-colors"
                d.head.appendChild(el)
            }
            if (el.textContent !== css) el.textContent = css
        }
    }
    T.cfg = cfg
    T.colors()
    T.show(T.resolve(T.pref()), T.pref())
}

const D = ':is(html[data-theme="dark"] .cyc-dn:not([data-on]), .cyc-dn[data-on="dark"])'
const EASE = "cubic-bezier(.3,1.25,.5,1)"
const CSS = [
    ".cyc-dn{display:inline-flex;position:relative;-webkit-tap-highlight-color:transparent}",
    ".cyc-dn button{appearance:none;border:0;margin:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer;position:relative;display:block;outline:none}",
    ".cyc-dn button:focus-visible{box-shadow:0 0 0 2px var(--cyc-halo),0 0 0 4px var(--cyc-ring)}",
    ".cyc-dn{--cyc-ring:#111113;--cyc-halo:#fff}" + D + "{--cyc-ring:#fff;--cyc-halo:#111113}",
    ".cyc-dn .drag{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.cyc-dn .drag:active{cursor:grabbing}",
    // Sky
    ".cyc-dn .sky{width:calc(var(--s)*2);height:var(--s);border-radius:999px;overflow:hidden;background:var(--day);transition:background-color .5s;isolation:isolate}",
    ".cyc-dn .sky:after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 2px 5px rgba(0,0,0,.28),inset 0 -1px 2px rgba(255,255,255,.25);pointer-events:none}",
    D + " .sky{background:var(--night)}",
    ".cyc-dn .halo{position:absolute;left:0;top:0;width:var(--s);height:var(--s);border-radius:50%;box-shadow:0 0 0 calc(var(--s)*.22) rgba(255,255,255,.14),0 0 0 calc(var(--s)*.48) rgba(255,255,255,.1);transition:transform .5s " + EASE + "}",
    ".cyc-dn .orb{position:absolute;inset:calc(var(--s)*.1);border-radius:50%;overflow:hidden;background:var(--sun);box-shadow:0 1px 4px rgba(0,0,0,.35),inset 1px 2px 2px rgba(255,255,255,.65),inset -1px -2px 3px rgba(160,70,0,.35)}",
    ".cyc-dn .moon{position:absolute;inset:0;border-radius:50%;transform:translateX(102%);transition:transform .5s " + EASE + ";background:radial-gradient(circle at 34% 60%,rgba(110,118,150,.55) 0 15%,transparent 16%),radial-gradient(circle at 64% 32%,rgba(110,118,150,.5) 0 10%,transparent 11%),radial-gradient(circle at 70% 70%,rgba(110,118,150,.45) 0 8%,transparent 9%),var(--moon);box-shadow:inset 1px 2px 2px rgba(255,255,255,.8),inset -1px -2px 3px rgba(30,35,70,.35)}",
    D + " .halo{transform:translateX(var(--s))}" + D + " .moon{transform:none}",
    ".cyc-dn .clouds,.cyc-dn .stars{position:absolute;inset:0;width:100%;height:100%;transition:transform .5s,opacity .4s}",
    ".cyc-dn .stars{opacity:0;transform:translateY(-60%)}" + D + " .stars{opacity:1;transform:none}" + D + " .clouds{opacity:0;transform:translateY(70%)}",
    "@media (hover:hover){.cyc-dn .drag:hover .halo{transform:translateX(calc(var(--s)*.08))}" + D + " .drag:hover .halo{transform:translateX(calc(var(--s)*.92))}}",
    // Switch
    ".cyc-dn .sw{width:calc(var(--s)*1.75);height:var(--s);border-radius:999px;background:var(--tl);color:var(--il);transition:background-color .35s,color .35s}" + D + " .sw{background:var(--td);color:var(--id)}",
    ".cyc-dn .knob{position:absolute;left:calc(var(--s)*.1);top:calc(var(--s)*.1);width:calc(var(--s)*.8);height:calc(var(--s)*.8);border-radius:50%;background:var(--kl);display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.22);transition:transform .45s " + EASE + ",background-color .35s}",
    D + " .knob{background:var(--kd);transform:translateX(calc(var(--s)*.75))}",
    // Icon button
    ".cyc-dn .ic{width:var(--s);height:var(--s);border-radius:50%;background:var(--tl);color:var(--il);display:grid;place-items:center;transition:background-color .35s,color .35s}" + D + " .ic{background:var(--td);color:var(--id)}",
    // Sun and moon icon
    ".cyc-dn .rays{transform-origin:12px 12px;transition:transform .5s " + EASE + ",opacity .3s}.cyc-dn .bite{transition:transform .5s " + EASE + "}.cyc-dn .core{transform-origin:12px 12px;transition:transform .5s " + EASE + "}",
    D + " .rays{transform:rotate(60deg) scale(.4);opacity:0}" + D + " .bite{transform:translate(-9px,5px)}" + D + " .core{transform:scale(1.65)}",
    // Light / Dark / Auto
    ".cyc-dn .seg{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;height:var(--s);padding:calc(var(--s)*.1);box-sizing:border-box;border-radius:999px;background:var(--tl);color:var(--il);transition:background-color .35s,color .35s}" + D + " .seg{background:var(--td);color:var(--id)}",
    ".cyc-dn .seg button{min-width:calc(var(--s)*.95);height:100%;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:.4em;padding:0 calc(var(--s)*.22);opacity:.62;transition:opacity .2s;white-space:nowrap}",
    ".cyc-dn .seg button:hover,.cyc-dn .seg button[aria-pressed=true]{opacity:1}",
    ".cyc-dn .thumb{position:absolute;top:calc(var(--s)*.1);bottom:calc(var(--s)*.1);left:calc(var(--s)*.1);width:calc((100% - var(--s)*.2)/var(--n));border-radius:999px;background:var(--kl);box-shadow:0 1px 3px rgba(0,0,0,.18);transition:transform .4s " + EASE + ",background-color .35s}" + D + " .thumb{background:var(--kd);transform:translateX(100%)}",
    'html[data-theme-pref="auto"] .cyc-dn:not([data-on]) .thumb.three{transform:translateX(200%)}',
    // Own design
    ".cyc-dn .own>*{pointer-events:none}.cyc-dn .ownd{display:none}" + D + " .ownl{display:none}" + D + " .ownd{display:block}",
    // While dragging, the sun is on the page instead of in the toggle
    ".cyc-dn[data-cyc-drag] .halo,.cyc-dn[data-cyc-drag] .knob>*,.cyc-dn[data-cyc-drag] .ic>*{visibility:hidden}",
    ".cyc-orb{position:fixed;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;z-index:2147483000;pointer-events:none;view-transition-name:cyc-orb}",
    ".cyc-orb i{position:absolute;inset:0;border-radius:50%}",
    ".cyc-orb .os{background:radial-gradient(circle at 35% 30%,#fff 0,var(--sun) 45%);box-shadow:0 0 24px 6px var(--sun),0 0 90px 24px var(--sun)}",
    ".cyc-orb .om{background:radial-gradient(circle at 34% 60%,rgba(110,118,150,.5) 0 14%,transparent 15%),radial-gradient(circle at 64% 32%,rgba(110,118,150,.45) 0 9%,transparent 10%),radial-gradient(circle at 70% 70%,rgba(110,118,150,.4) 0 7%,transparent 8%),var(--moon);box-shadow:0 0 24px 4px rgba(190,205,255,.55),0 0 80px 18px rgba(150,170,255,.35)}",
    "html[data-cyc-vt]::view-transition{pointer-events:none}",
    "html[data-cyc-vt]::view-transition-group(root){animation:none}",
    "html[data-cyc-vt]::view-transition-old(root),html[data-cyc-vt]::view-transition-new(root){animation:none;mix-blend-mode:normal}",
    "html[data-cyc-vt]::view-transition-group(cyc-orb){animation:none;z-index:3}",
    "html[data-cyc-vt]::view-transition-old(cyc-orb),html[data-cyc-vt]::view-transition-new(cyc-orb){animation:none}",
    "@media (prefers-reduced-motion:reduce){.cyc-dn *{transition:none!important}}",
].join("\n")

function calm() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
function far(x: number, y: number) {
    return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4
}
function tween(ms: number, step: (k: number) => void) {
    return new Promise<void>((done) => {
        const t0 = performance.now()
        const tick = () => {
            const k = Math.min(1, (performance.now() - t0) / ms)
            step(k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
            if (k < 1) requestAnimationFrame(tick)
            else done()
        }
        tick()
    })
}

let busy = false

function SunMoon({ size, id }: { size: string; id: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: size, height: size, display: "block", overflow: "visible" }}>
            <mask id={id}>
                <rect x="-6" y="-6" width="36" height="36" fill="#fff" />
                <circle className="bite" cx="25" cy="3" r="7" fill="#000" />
            </mask>
            <g mask={"url(#" + id + ")"}>
                <circle className="core" cx="12" cy="12" r="4.6" fill="currentColor" />
            </g>
            <g className="rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </g>
        </svg>
    )
}

const ICONS: Record<string, React.ReactNode> = {
    light: (
        <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
    ),
    dark: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />,
    auto: (
        <>
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M9 20h6M12 16v4" />
        </>
    ),
}

const hasNode = (v: any) => (Array.isArray(v) ? v.length > 0 && !!v[0] : !!v)

/**
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 */
export default function DayNightToggle(props: any) {
    const {
        look = "sky",
        size = 40,
        lightDesign,
        darkDesign,
        showAuto = true,
        showText = false,
        textLight = "Light",
        textDark = "Dark",
        textAuto = "Auto",
        font,
        drag = true,
        clickEffect = "circle",
        speed = 0.7,
        fill = "smart",
        start = "system",
        from = 19,
        to = 7,
        remember = true,
        previewDark = false,
        onLight,
        onDark,
        style,
    } = props
    const sky = { ...SKY, ...(props.sky || {}) }
    const tint = { ...TINT, ...(props.colors || {}) }
    const canvas = RenderTarget.current() === RenderTarget.canvas
    const cfg = { start, from, to, remember, fill }
    const cfgText = JSON.stringify(cfg)
    const maskId = "cyc" + React.useId().replace(/[^a-z0-9]/gi, "")
    const [now, setNow] = useState({ theme: "light", pref: "auto" })
    const ref = useRef<HTMLDivElement>(null)
    const press = useRef<any>(null)
    const skipClick = useRef(false)

    const T = () => (window as any).__cycTheme
    const tell = () => {
        const h = document.documentElement
        window.dispatchEvent(new CustomEvent("cyc-theme", { detail: { theme: h.getAttribute("data-theme"), pref: h.getAttribute("data-theme-pref") } }))
    }

    useEffect(() => {
        if (canvas) return
        if (!busy) engine(JSON.parse(cfgText), window, document)
        const sync = () => {
            const h = document.documentElement
            setNow({ theme: h.getAttribute("data-theme") || "light", pref: h.getAttribute("data-theme-pref") || "auto" })
        }
        // Another tab, the device or the clock changed the theme.
        const again = () => {
            if (busy || !T()) return
            const p = T().pref()
            const t = T().resolve(p)
            const h = document.documentElement
            if (t !== h.getAttribute("data-theme") || p !== h.getAttribute("data-theme-pref")) {
                T().show(t, p)
                tell()
            }
        }
        const store = (e: StorageEvent) => {
            if (e.key === "cyc-theme") again()
        }
        sync()
        const mq = window.matchMedia("(prefers-color-scheme: dark)")
        const timer = start === "time" ? window.setInterval(again, 30000) : 0
        // New pages can bring new color styles.
        let wait = 0
        const seen = new MutationObserver(() => {
            window.clearTimeout(wait)
            wait = window.setTimeout(() => {
                if (!busy && T()) T().colors()
            }, 60)
        })
        seen.observe(document.head, { childList: true })
        const mainEl = document.getElementById("main")
        if (mainEl) seen.observe(mainEl, { childList: true })
        window.addEventListener("cyc-theme", sync)
        window.addEventListener("storage", store)
        mq.addEventListener("change", again)
        return () => {
            window.clearInterval(timer)
            window.clearTimeout(wait)
            seen.disconnect()
            window.removeEventListener("cyc-theme", sync)
            window.removeEventListener("storage", store)
            mq.removeEventListener("change", again)
        }
    }, [cfgText, canvas])

    const middle = (): [number, number] => {
        const el = ref.current?.querySelector(".halo,.knob,.ic") || ref.current
        const r = el!.getBoundingClientRect()
        return [r.left + r.width / 2, r.top + r.height / 2]
    }
    const settle = (pref: string, before: string) => {
        T().save(pref)
        const theme = T().resolve(pref)
        T().show(theme, pref)
        tell()
        if (theme !== before) (theme === "dark" ? onDark : onLight)?.()
    }

    // Click, tap or keyboard
    const pick = async (pref: string) => {
        if (canvas || busy || !T()) return
        const h = document.documentElement
        const before = h.getAttribute("data-theme") || "light"
        const theme = T().resolve(pref)
        const doc: any = document
        if (theme === before || clickEffect === "none" || calm() || !doc.startViewTransition) return settle(pref, before)
        busy = true
        const [x, y] = middle()
        h.setAttribute("data-cyc-vt", "")
        try {
            const vt = doc.startViewTransition(() => settle(pref, before))
            await vt.ready
            const frames: any =
                clickEffect === "fade"
                    ? { opacity: [0, 1] }
                    : clickEffect === "wipe"
                      ? { clipPath: theme === "dark" ? ["inset(0 0 100% 0)", "inset(0)"] : ["inset(100% 0 0 0)", "inset(0)"] }
                      : { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + far(x, y) + "px at " + x + "px " + y + "px)"] }
            h.animate(frames, { duration: speed * 1000, easing: "cubic-bezier(.6,0,.2,1)", fill: "both", pseudoElement: "::view-transition-new(root)" })
            await vt.finished
        } catch (e) {}
        h.removeAttribute("data-cyc-vt")
        busy = false
    }
    const flip = () => pick(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark")

    // Drag the Night
    const startDrag = async () => {
        const p = press.current
        const h = document.documentElement
        const doc: any = document
        busy = true
        p.live = true
        skipClick.current = true
        const before = h.getAttribute("data-theme") || "light"
        const oldPref = h.getAttribute("data-theme-pref") || "auto"
        const next = before === "dark" ? "light" : "dark"
        const [x, y] = middle()
        const R = far(x, y)
        const need = Math.min(R * 0.3, 260)
        const orb = document.createElement("div")
        orb.className = "cyc-orb"
        orb.innerHTML = '<i class="os"></i><i class="om"></i>'
        orb.style.setProperty("--sun", sky.sun)
        orb.style.setProperty("--moon", sky.moon)
        const paint = (ox: number, oy: number, k: number, scale: number) => {
            const moon = next === "dark" ? k : 1 - k
            orb.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + scale + ")"
            ;(orb.lastChild as HTMLElement).style.opacity = String(Math.min(1, moon * 1.6))
            ;(orb.firstChild as HTMLElement).style.opacity = String(Math.min(1, (1 - moon) * 2.6))
        }
        h.setAttribute("data-cyc-vt", "")
        let vt: any, anim: any
        try {
            vt = doc.startViewTransition(() => {
                T().show(next, next)
                ref.current?.setAttribute("data-cyc-drag", "")
                document.body.appendChild(orb)
                paint(p.x, p.y, 0, 0.6)
            })
            await vt.ready
            anim = h.animate(
                { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + R + "px at " + x + "px " + y + "px)"] },
                { duration: 1000, fill: "both", pseudoElement: "::view-transition-new(root)" }
            )
            anim.pause()
            const grow = performance.now()
            let r = 0
            const draw = () => {
                r = Math.min(R, Math.hypot(p.x - x, p.y - y))
                anim.currentTime = (r / R) * 1000
                paint(p.x, p.y, Math.min(1, r / need), 0.6 + 0.4 * Math.min(1, (performance.now() - grow) / 200))
            }
            await new Promise<void>((done) => {
                const tick = () => {
                    draw()
                    if (p.up) done()
                    else requestAnimationFrame(tick)
                }
                tick()
            })
            const keep = r >= need && !p.cancel
            const k0 = Math.min(1, r / need)
            const end = parseFloat(String(size)) / 64
            // The sun or moon goes home while the night fills the page, or pulls back.
            const [hx, hy] = middle()
            await tween(keep ? Math.max(350, speed * 1000) : 380, (k) => {
                anim.currentTime = ((keep ? r + (R - r) * k : r * (1 - k)) / R) * 1000
                paint(p.x + (hx - p.x) * k, p.y + (hy - p.y) * k, keep ? k0 + (1 - k0) * k : k0 * (1 - k), 1 + (end * 0.8 - 1) * k)
            })
            if (keep) settle(next, before)
            else T().show(before, oldPref)
        } catch (e) {
            T().show(before, oldPref)
        }
        orb.remove()
        ref.current?.removeAttribute("data-cyc-drag")
        try {
            vt?.skipTransition()
            await vt?.finished
        } catch (e) {}
        anim?.cancel()
        h.removeAttribute("data-cyc-vt")
        busy = false
    }
    const canDrag = drag && look !== "segmented"
    const hands = {
        onPointerDown: (e: React.PointerEvent) => {
            skipClick.current = false
            if (!canDrag || canvas || busy || e.button !== 0 || calm() || !(document as any).startViewTransition) return
            press.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY }
            try {
                e.currentTarget.setPointerCapture(e.pointerId)
            } catch (err) {}
        },
        onPointerMove: (e: React.PointerEvent) => {
            const p = press.current
            if (!p || p.up || p.id !== e.pointerId) return
            p.x = e.clientX
            p.y = e.clientY
            if (!p.live && Math.hypot(p.x - p.sx, p.y - p.sy) > 6) startDrag()
        },
        onPointerUp: (e: React.PointerEvent) => {
            if (press.current?.id === e.pointerId) press.current.up = true
        },
        onPointerCancel: (e: React.PointerEvent) => {
            if (press.current?.id === e.pointerId) press.current.up = press.current.cancel = true
        },
        onClick: () => {
            if (skipClick.current) skipClick.current = false
            else flip()
        },
    }

    const dark = canvas ? previewDark : now.theme === "dark"
    const main: any = { type: "button", role: "switch", "aria-checked": dark, "aria-label": "Dark mode", ...hands }
    const grab = canDrag ? " drag" : ""
    let body: React.ReactNode
    if (look === "segmented") {
        const list = [
            ["light", textLight],
            ["dark", textDark],
            ...(showAuto ? [["auto", textAuto]] : []),
        ]
        const on = canvas ? (previewDark ? "dark" : "light") : showAuto ? now.pref : now.theme
        body = (
            <div className="seg" role="group" aria-label="Theme" style={{ "--n": list.length, ...font } as any}>
                <span className={"thumb" + (showAuto ? " three" : "")} />
                {list.map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={on === id} aria-label={showText ? undefined : label} title={showText ? undefined : label} onClick={() => pick(id)}>
                        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: size * 0.42, height: size * 0.42, flex: "none" }}>
                            {ICONS[id]}
                        </svg>
                        {showText && <span>{label}</span>}
                    </button>
                ))}
            </div>
        )
    } else if (look === "own" && (hasNode(lightDesign) || hasNode(darkDesign))) {
        body = (
            <button {...main} className={"own" + grab}>
                <span className="ownl" style={hasNode(darkDesign) ? undefined : { display: "block" }}>
                    {hasNode(lightDesign) ? lightDesign : darkDesign}
                </span>
                {hasNode(darkDesign) && hasNode(lightDesign) && <span className="ownd">{darkDesign}</span>}
            </button>
        )
    } else if (look === "switch") {
        body = (
            <button {...main} className={"sw" + grab}>
                <span className="knob">
                    <SunMoon size={size * 0.46 + "px"} id={maskId} />
                </span>
            </button>
        )
    } else if (look === "icon" || look === "own") {
        body = (
            <button {...main} className={"ic" + grab}>
                <SunMoon size={size * 0.52 + "px"} id={maskId} />
            </button>
        )
    } else {
        body = (
            <button {...main} className={"sky" + grab}>
                <svg className="clouds" viewBox="0 0 80 40" aria-hidden="true">
                    <g fill="#fff" opacity=".55">
                        <circle cx="50" cy="38" r="9" />
                        <circle cx="62" cy="33" r="9" />
                        <circle cx="75" cy="27" r="11" />
                    </g>
                    <g fill="#fff">
                        <circle cx="42" cy="43" r="8" />
                        <circle cx="55" cy="42" r="9" />
                        <circle cx="67" cy="39" r="9" />
                        <circle cx="79" cy="34" r="10" />
                    </g>
                </svg>
                <svg className="stars" viewBox="0 0 80 40" aria-hidden="true" fill="#fff">
                    <path d="M14 9q.5 3 3.5 3.500q-3 .5-3.500 3.500q-.5-3-3.500-3.500q3-.5 3.500-3.500zM27 20q.4 2.300 2.600 2.600q-2.200.4-2.600 2.600q-.4-2.200-2.600-2.600q2.200-.3 2.600-2.600z" />
                    <circle cx="23" cy="8" r="1" />
                    <circle cx="33" cy="12" r="1.200" />
                    <circle cx="16" cy="28" r="1.200" />
                    <circle cx="24" cy="32" r=".9" />
                    <circle cx="35" cy="31" r="1" />
                </svg>
                <span className="halo">
                    <span className="orb">
                        <span className="moon" />
                    </span>
                </span>
            </button>
        )
    }

    const vars: any = {
        "--s": size + "px",
        "--day": sky.day,
        "--night": sky.night,
        "--sun": sky.sun,
        "--moon": sky.moon,
        "--tl": tint.trackLight,
        "--td": tint.trackDark,
        "--kl": tint.knobLight,
        "--kd": tint.knobDark,
        "--il": tint.iconLight,
        "--id": tint.iconDark,
    }
    return (
        <div ref={ref} className="cyc-dn" data-on={canvas ? (previewDark ? "dark" : "light") : undefined} style={{ ...vars, ...style }}>
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            {!canvas && <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "try{(" + engine.toString() + ")(" + cfgText + ",window,document)}catch(e){}" }} />}
            {body}
        </div>
    )
}

const not = (...looks: string[]) => (p: any) => !looks.includes(p.look || "sky")

DayNightToggle.displayName = "Day & Night Toggle"

addPropertyControls(DayNightToggle, {
    look: {
        type: ControlType.Enum,
        title: "Look",
        options: ["sky", "switch", "icon", "segmented", "own"],
        optionTitles: ["Sun & Moon", "Switch", "Icon Button", "Light / Dark / Auto", "Your Own"],
        defaultValue: "sky",
    },
    size: { type: ControlType.Number, title: "Size", defaultValue: 40, min: 24, max: 120, unit: "px", hidden: (p: any) => p.look === "own" },
    lightDesign: { type: ControlType.ComponentInstance, title: "In Light", hidden: not("own"), description: "Your design while the site is light." },
    darkDesign: { type: ControlType.ComponentInstance, title: "In Dark", hidden: not("own"), description: "Your design while the site is dark." },
    sky: {
        type: ControlType.Object,
        title: "Colors",
        hidden: not("sky"),
        controls: {
            day: { type: ControlType.Color, title: "Day", defaultValue: SKY.day },
            night: { type: ControlType.Color, title: "Night", defaultValue: SKY.night },
            sun: { type: ControlType.Color, title: "Sun", defaultValue: SKY.sun },
            moon: { type: ControlType.Color, title: "Moon", defaultValue: SKY.moon },
        },
    },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        hidden: not("switch", "icon", "segmented"),
        controls: {
            trackLight: { type: ControlType.Color, title: "Back, Light", defaultValue: TINT.trackLight },
            trackDark: { type: ControlType.Color, title: "Back, Dark", defaultValue: TINT.trackDark },
            knobLight: { type: ControlType.Color, title: "Knob, Light", defaultValue: TINT.knobLight },
            knobDark: { type: ControlType.Color, title: "Knob, Dark", defaultValue: TINT.knobDark },
            iconLight: { type: ControlType.Color, title: "Icon, Light", defaultValue: TINT.iconLight },
            iconDark: { type: ControlType.Color, title: "Icon, Dark", defaultValue: TINT.iconDark },
        },
    },
    showAuto: { type: ControlType.Boolean, title: "Auto Option", defaultValue: true, hidden: not("segmented") },
    showText: { type: ControlType.Boolean, title: "Show Text", defaultValue: false, hidden: not("segmented") },
    textLight: { type: ControlType.String, title: "Light", defaultValue: "Light", hidden: (p: any) => p.look !== "segmented" || !p.showText },
    textDark: { type: ControlType.String, title: "Dark", defaultValue: "Dark", hidden: (p: any) => p.look !== "segmented" || !p.showText },
    textAuto: { type: ControlType.String, title: "Auto", defaultValue: "Auto", hidden: (p: any) => p.look !== "segmented" || !p.showText || !p.showAuto },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 14, variant: "Medium" },
        hidden: (p: any) => p.look !== "segmented" || !p.showText,
    },
    drag: {
        type: ControlType.Boolean,
        title: "Drag the Night",
        defaultValue: true,
        hidden: (p: any) => p.look === "segmented",
        description: "Drag the toggle and the other theme spreads over the page.",
    },
    clickEffect: {
        type: ControlType.Enum,
        title: "On Click",
        options: ["circle", "wipe", "fade", "none"],
        optionTitles: ["Circle", "Wipe", "Fade", "No Effect"],
        defaultValue: "circle",
    },
    speed: { type: ControlType.Number, title: "Speed", defaultValue: 0.7, min: 0.2, max: 2, step: 0.05, unit: "s", hidden: (p: any) => p.clickEffect === "none" && !p.drag },
    fill: {
        type: ControlType.Enum,
        title: "Auto Dark",
        options: ["smart", "always", "off"],
        optionTitles: ["Only If Needed", "Fill the Gaps", "Off"],
        defaultValue: "smart",
        description: "Makes dark colors for you. Only If Needed: when no color style has a Dark color.",
    },
    start: {
        type: ControlType.Enum,
        title: "Start With",
        options: ["system", "time", "light", "dark"],
        optionTitles: ["Visitor's Device", "Time of Day", "Light", "Dark"],
        defaultValue: "system",
    },
    from: { type: ControlType.Number, title: "Dark From", defaultValue: 19, min: 0, max: 23, step: 1, displayStepper: true, unit: "h", hidden: (p: any) => p.start !== "time" },
    to: { type: ControlType.Number, title: "Dark Until", defaultValue: 7, min: 0, max: 23, step: 1, displayStepper: true, unit: "h", hidden: (p: any) => p.start !== "time" },
    remember: { type: ControlType.Boolean, title: "Remember", defaultValue: true, description: "Keeps the visitor's choice for their next visit." },
    onLight: { type: ControlType.EventHandler },
    onDark: { type: ControlType.EventHandler },
    previewDark: {
        type: ControlType.Boolean,
        title: "Preview Dark",
        defaultValue: false,
        description: "Canvas only. Created by [Cycloto](https://cycloto.com)",
    },
})
