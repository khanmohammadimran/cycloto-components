// Curtain Footer by Cycloto · https://cycloto.com
// @ts-nocheck
import * as React from "react"
import { useEffect, useId, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// ===== ENGINE START (same block as src/curtain-footer.js) =====
var THEMES = {
    dark: { bg: "#020504", ink: "#FFFFFF", muted: "#A1A1A8" },
    light: { bg: "#F2F2F4", ink: "#1D1D1F", muted: "#5F5F64" },
}
var CSS_TEXT = [
    ".ctf,.ctf *{box-sizing:border-box}",
    ".ctf{position:relative;width:100%;container:ctf / inline-size;font-family:var(--ff);font-size:var(--ts);line-height:1.5;color:var(--ink);text-align:start;-webkit-font-smoothing:antialiased}",
    ".ctf .ct{background:var(--bg)}",
    // While revealing, the footer sticks to the bottom of the screen inside a room
    // twice its height. The outer box only shows the part the page has uncovered
    ".ctf[data-on]{height:var(--h);overflow:hidden;overflow:clip;clip-path:inset(0)}",
    ".ctf[data-on] .rm{position:absolute;left:0;right:0;bottom:0;height:calc(var(--h)*2);display:flex;flex-direction:column;justify-content:flex-end;pointer-events:none}",
    ".ctf[data-on] .st{position:sticky;bottom:0;flex:none;pointer-events:auto}",
    ".ctf .ed{position:absolute;left:0;right:0;top:0;height:calc(var(--er) + 1px);border-radius:0 0 var(--er) var(--er);background:var(--pg);pointer-events:none;z-index:1}",
    ".ctf .pb{position:absolute;visibility:hidden;width:0;height:100vh;height:100svh;pointer-events:none;contain:strict}",
    ".ctf:not([data-on]) .pb{position:fixed;top:0}",
    // The ready-made footer
    ".ctf .in :where(h2,h3,p,ul,li){margin:0;padding:0;font:inherit;letter-spacing:inherit;color:inherit;list-style:none}",
    ".ctf .in{padding:calc(var(--er) + min(var(--p),24px)) min(var(--p),24px) 0;font-weight:var(--tw,inherit)}",
    ".ctf .to{display:grid;gap:40px}",
    ".ctf .tt{max-width:12ch;font-size:min(var(--hs),36px);font-weight:500;line-height:1.1;letter-spacing:-0.03em;text-wrap:balance}",
    ".ctf .bt{display:inline-flex;align-items:center;justify-content:center;min-height:48px;margin-top:24px;padding:10px 24px;border-radius:100px;background:var(--ink);color:var(--bt,var(--bg));font-weight:500;line-height:1.3;text-decoration:none;transition:opacity .2s ease}",
    "@media (hover:hover){.ctf .bt[href]:hover{opacity:.85}}",
    ".ctf .cs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px 24px}",
    ".ctf .ch{margin-bottom:8px;color:var(--muted)}",
    ".ctf .ln{display:inline-block;padding:5px 0;color:inherit;text-decoration:none;overflow-wrap:anywhere;background:linear-gradient(currentColor,currentColor) 0 calc(100% - 5px)/0 1px no-repeat;transition:background-size .35s cubic-bezier(.32,.72,0,1)}",
    "@media (hover:hover){.ctf .ln[href]:hover{background-size:100% 1px}}",
    ".ctf .ln:focus-visible,.ctf .bt:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:4px}",
    ".ctf .bt:focus-visible{outline-color:var(--ink);border-radius:100px}",
    ".ctf .lo{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 32px;margin-top:40px;color:var(--muted)}",
    ".ctf .so{display:flex;flex-wrap:wrap;gap:4px 24px;color:var(--ink)}",
    ".ctf .lo .cr{padding:5px 0}",
    "@container ctf (min-width:760px){.ctf .in{padding:calc(var(--er) + var(--p)) var(--p) 0}.ctf .to{grid-template-columns:minmax(0,1fr) auto;gap:64px}.ctf .tt{font-size:var(--hs)}.ctf .cs{display:flex;gap:clamp(32px,5cqw,80px)}.ctf .co{min-width:112px;max-width:200px}.ctf .lo{margin-top:clamp(48px,7cqw,96px)}}",
    // The big name. Its real size is measured; this is the size until then
    ".ctf .wm{padding:16px min(var(--p),24px) min(var(--p),24px);background:var(--bg);overflow:hidden;overflow:clip}",
    "@container ctf (min-width:760px){.ctf .wm{padding:24px var(--p) var(--p)}}",
    ".ctf .wb{height:var(--wh,.95em);font-family:var(--nf,inherit);font-size:var(--ws,calc(92cqw / var(--n) / .56));font-weight:var(--nw);line-height:1;letter-spacing:-0.02em;color:var(--nc,var(--ink));white-space:nowrap;clip-path:inset(0 -1em);user-select:none}",
    ".ctf .ww{display:block;position:relative;top:var(--wt,0);left:var(--wl,0);width:max-content}",
    ".ctf .lt{display:inline-block;will-change:transform}",
    ".ctf .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
].join("")

function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] })
}
// Text that goes inside a style
function safe(s) {
    return String(s).replace(/[<>{};"]/g, "")
}
function safeLink(s) {
    s = String(s || "").trim()
    return /^\s*(javascript|data|vbscript):/i.test(s) ? "" : s
}
// Letters as people see them. Joined scripts (such as Arabic and Urdu) stay whole
function split(text) {
    if (/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(text)) return [text]
    if (typeof Intl !== "undefined" && Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(text), function (s) { return s.segment })
    return Array.from(text)
}

function styles(c, scope) {
    var o = c.colors || {}, S = ".ctf." + scope
    var vars = function (t) {
        var css = ""
        for (var k in t) css += "--" + k + ":" + safe(o[k] || t[k]) + ";"
        return css
    }
    var font = function (cls, f) {
        var css = ""
        for (var k in f || {}) {
            if (k === "fontSize" || k === "textAlign" || f[k] == null || typeof f[k] === "object") continue
            css += k.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase() }) + ":" + safe(f[k]) + ";"
        }
        return css ? S + cls + "{" + css + "}" : ""
    }
    var fonts = c.fonts || {}
    return (CSS_TEXT + S + "{" + vars(THEMES[c.theme === "auto" ? "light" : c.theme] || THEMES.dark) + (o.button ? "--bt:" + safe(o.button) + ";" : "") + (c.textWeight ? "--tw:" + c.textWeight + ";" : "") + (o.name ? "--nc:" + safe(o.name) + ";" : "") +
        "--pg:" + safe(c.pageColor || "#FFFFFF") + ";--er:" + Math.max(0, c.edgeRadius) + "px;--p:" + c.padding + "px;--hs:" + c.titleSize + "px;--ts:" + c.textSize + "px;--nw:" + c.nameWeight + ";--ff:" + safe(c.fontFamily || "inherit") + "}" +
        // The page overlaps the footer a little, so no thin line shows between them
        (c.edgeRadius > 0 ? S + "{margin-top:-1px}" + S + " .rm{clip-path:inset(2px 0 0)}" + S + "[data-on] .rm{clip-path:inset(calc(var(--h) + 2px) 0 0)}" : "") +
        (c.theme === "auto" ? "@media (prefers-color-scheme:dark){" + S + "{" + vars(THEMES.dark) + "}}" : "") +
        font("", fonts.text) + font(" .tt", fonts.title) + font(" .wb", fonts.name)).replace(/</g, "")
}

function ready(d) {
    var link = function (l, cls) {
        var href = safeLink(l.link)
        return '<a class="' + cls + '"' + (href ? ' href="' + esc(href) + '"' + (l.newTab ? ' target="_blank" rel="noopener"' : "") : "") + ">" + esc(l.label) + "</a>"
    }
    var list = function (links) {
        return links.map(function (l) { return "<li>" + link(l, "ln") + "</li>" }).join("")
    }
    var columns = (d.columns || []).filter(function (x) { return x.title || x.links.length })
    var social = d.social || []
    var button = d.button && d.button.label ? link(d.button, "bt") : ""
    return '<div class="in"><div class="to"><div>' + (d.title ? '<h2 class="tt">' + esc(d.title) + "</h2>" : "") + button + "</div>" +
        (columns.length ? '<div class="cs">' + columns.map(function (x) { return '<div class="co">' + (x.title ? '<h3 class="ch">' + esc(x.title) + "</h3>" : "") + "<ul>" + list(x.links) + "</ul></div>" }).join("") + "</div>" : "") + "</div>" +
        (d.copyright || social.length ? '<div class="lo">' + (d.copyright ? '<p class="cr">' + esc(d.copyright) + "</p>" : "") + (social.length ? '<ul class="so">' + list(social) + "</ul>" : "") + "</div>" : "") + "</div>"
}
function bigName(name) {
    name = String(name || "").trim()
    if (!name) return ""
    var parts = split(name)
    return '<div class="wm"><p class="vh">' + esc(name) + '</p><div class="wb" aria-hidden="true" style="--n:' + Math.max(3, Array.from(name).length) + '"><span class="ww">' +
        parts.map(function (l) { return '<span class="lt">' + (/^\s$/.test(l) ? "&nbsp;" : esc(l)) + "</span>" }).join("") + "</span></div></div>"
}

// box: the .ctf element. Returns a function that stops everything
function wire(box, c) {
    var off = []
    var on = function (t, type, fn, opt) {
        t.addEventListener(type, fn, opt)
        off.push(function () { t.removeEventListener(type, fn, opt) })
    }
    var body = box.querySelector(".ct"), word = box.querySelector(".wb"), line = box.querySelector(".ww"), probe = box.querySelector(".pb")
    var letters = Array.prototype.slice.call(box.querySelectorAll(".lt"))
    var calm = !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches
    var rise = c.letters && !calm && !c.still && letters.length > 0
    var pinned = false, frame = 0, now = -1, before = 0, dead = false

    // Makes the name exactly as wide as the footer, and crops the empty space around the letters
    var fit = function () {
        if (!word) return
        var W = word.clientWidth, size = 200
        if (!W) return
        // Always measured at the same size, so the answer never changes and the footer stays still
        word.style.setProperty("--ws", size + "px")
        var wide = parseFloat(getComputedStyle(line).width)
        if (!wide) return word.style.removeProperty("--ws")
        var s = getComputedStyle(word), pen = document.createElement("canvas").getContext("2d")
        if (!pen) return
        pen.font = s.fontStyle + " " + s.fontWeight + " 200px " + s.fontFamily
        var m = pen.measureText(word.textContent)
        // Fonts leave some room beside the first and last letter. Without it the name lines up with the text above
        var left = -m.actualBoundingBoxLeft / 200 || 0, right = (m.width - m.actualBoundingBoxRight) / 200 || 0
        var ink = wide / size - left - right - (parseFloat(s.letterSpacing) / size || 0)
        var next = Math.min(W * 0.42, (probe.offsetHeight || window.innerHeight) * 0.5, W / ink)
        word.style.setProperty("--ws", next.toFixed(2) + "px")
        word.style.setProperty("--wl", (-left).toFixed(4) + "em")
        if (m.fontBoundingBoxAscent == null) return
        var up = m.actualBoundingBoxAscent / 200, down = Math.max(0, m.actualBoundingBoxDescent / 200)
        var lh = parseFloat(s.lineHeight) / parseFloat(s.fontSize) || 1
        var base = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 200) / 2 + m.fontBoundingBoxAscent / 200
        word.style.setProperty("--wh", (up + down + 0.02).toFixed(4) + "em")
        word.style.setProperty("--wt", (up - base + 0.01).toFixed(4) + "em")
    }
    // Only hide the footer under the page when all of it fits on the screen
    var measure = function () {
        if (dead) return
        fit()
        var h = Math.ceil(body.getBoundingClientRect().height * (box.offsetWidth / box.getBoundingClientRect().width || 1))
        pinned = !!c.reveal && !calm && !c.still && h > 0 && h <= (probe.offsetHeight || window.innerHeight)
        box.style.setProperty("--h", h + "px")
        box.toggleAttribute("data-on", pinned)
        kick()
    }
    var progress = function () {
        var r = box.getBoundingClientRect(), view = window.innerHeight
        if (pinned) return (view - r.top) / (r.height || 1)
        var top = word.getBoundingClientRect().top
        return (view - top) / (r.bottom - top || 1)
    }
    var paint = function (p) {
        var n = letters.length
        for (var i = 0; i < n; i++) {
            var t = (p - 0.1 - (n > 1 ? (i / (n - 1)) * 0.32 : 0)) / 0.5
            t = 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3)
            letters[i].style.transform = t === 1 ? "none" : "translateY(" + ((1 - t) * 105).toFixed(2) + "%)"
        }
    }
    // Follows the scroll softly, and rests when it has caught up
    var tick = function (time) {
        frame = 0
        var goal = Math.max(0, Math.min(1, progress()))
        if (now < 0) now = goal
        var dt = before ? Math.min(64, time - before) : 16
        now += (goal - now) * (1 - Math.exp(-dt / 70))
        if (Math.abs(goal - now) < 0.001) now = goal
        paint(now)
        before = now === goal ? 0 : time
        if (now !== goal) frame = requestAnimationFrame(tick)
    }
    var kick = function () {
        if (rise && !frame && !dead) frame = requestAnimationFrame(tick)
    }
    measure()
    if (rise) on(document, "scroll", kick, { passive: true, capture: true })
    on(window, "resize", measure)
    if (window.ResizeObserver) {
        var ro = new ResizeObserver(measure)
        ro.observe(body)
        off.push(function () { ro.disconnect() })
    }
    if (document.fonts) {
        document.fonts.ready.then(measure)
        if (document.fonts.addEventListener) on(document.fonts, "loadingdone", measure)
    }
    // Tabbing to a link that is still covered uncovers the whole footer
    on(box, "focusin", function (e) {
        var t = (e.composedPath && e.composedPath()[0]) || e.target
        if (!pinned || !t.matches || !t.matches(":focus-visible")) return
        requestAnimationFrame(function () {
            var by = box.getBoundingClientRect().bottom - window.innerHeight
            if (by > 1) window.scrollBy(0, by)
        })
    })
    return function () {
        dead = true
        cancelAnimationFrame(frame)
        off.forEach(function (f) { f() })
        box.removeAttribute("data-on")
    }
}
// ===== ENGINE END =====

const size = (font, fallback) => parseFloat(font?.fontSize) || fallback

/**
 * Curtain Footer
 *
 * @framerDisableUnlink
 * @framerIntrinsicWidth 1200
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function CurtainFooter(props) {
    const { source, custom, title, button, column1, column2, column3, column4, social, copyright, showName, name, theme, colors, nameFont, titleFont, textFont, layout, motion, style } = props
    const ref = useRef(null)
    const still = useIsStaticRenderer()
    const scope = "ctf" + useId().replace(/[^a-zA-Z0-9]/g, "")
    const own = source === "custom"
    const slot = own ? (Array.isArray(custom) ? custom[0] : custom) : null

    const c = {
        edgeRadius: layout.edgeRadius, padding: layout.padding, pageColor: layout.pageColor,
        titleSize: size(titleFont, 56), textSize: size(textFont, 16), nameWeight: 500,
        fonts: { name: nameFont, title: titleFont, text: textFont }, fontFamily: "inherit",
        theme: theme === "custom" ? "dark" : theme, colors: theme === "custom" ? colors : {},
        reveal: motion.reveal, letters: motion.letters, still,
    }
    const css = styles(c, scope)
    const html = (own ? "" : ready({ title, button: { label: button.label, link: button.link, newTab: button.newTab }, columns: [column1, column2, column3, column4].map((x) => ({ title: x?.title, links: x?.links || [] })), social: social || [], copyright })) + (showName ? bigName(name) : "")

    useEffect(() => {
        if (ref.current) return wire(ref.current, c)
    }, [css, html, own, still, motion.reveal, motion.letters])

    return (
        <footer style={{ ...style, position: "relative", width: "100%" }}>
            <style dangerouslySetInnerHTML={{ __html: css }} />
            <div ref={ref} className={"ctf " + scope}>
                <i className="pb" />
                {layout.edgeRadius > 0 && <i className="ed" />}
                <div className="rm">
                    <div className="st">
                        <div className="ct">
                            {own && (slot ? React.cloneElement(slot, { style: { ...slot.props?.style, width: "100%", maxWidth: "100%" } }) : <div style={{ padding: 40, textAlign: "center" }}>Connect your own footer in the settings.</div>)}
                            <div dangerouslySetInnerHTML={{ __html: html }} />
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    )
}

CurtainFooter.displayName = "Curtain Footer"

const L = (...names) => names.map((label) => ({ label, link: "", newTab: false }))
const D = {
    source: "ready",
    title: "Have a room in mind?",
    button: { label: "Send us the measurements", link: "", newTab: false },
    column1: { title: "Furniture", links: L("Tables", "Chairs", "Shelves", "Repairs") },
    column2: { title: "Workshop", links: L("About", "Our wood", "Visit us") },
    column3: { title: "", links: [] },
    column4: { title: "", links: [] },
    social: L("Instagram", "Pinterest", "YouTube"),
    copyright: "© 2026 Northfold",
    showName: true,
    name: "Northfold",
    theme: "dark",
    colors: { bg: "#020504", ink: "#FFFFFF", muted: "#A1A1A8", button: "#020504", name: "#FFFFFF" },
    nameFont: { fontWeight: 500, letterSpacing: "-0.02em" },
    titleFont: { fontSize: 56, lineHeight: "1.1em", letterSpacing: "-0.03em" },
    textFont: { fontWeight: 500, fontSize: 16, lineHeight: "1.5em" },
    layout: { edgeRadius: 32, pageColor: "#FFFFFF", padding: 40 },
    motion: { reveal: true, letters: true },
}
CurtainFooter.defaultProps = D

const str = (title, defaultValue, more) => ({ type: ControlType.String, title, defaultValue, ...more })
const bool = (title, defaultValue, more) => ({ type: ControlType.Boolean, title, defaultValue, ...more })
const num = (title, defaultValue, min, max, more) => ({ type: ControlType.Number, title, defaultValue, min, max, displayStepper: true, ...more })
const color = (title, defaultValue, more) => ({ type: ControlType.Color, title, defaultValue, ...more })
const linkFields = { label: str("Label", "Link"), link: { type: ControlType.Link, title: "Link" }, newTab: bool("New Tab", false) }
const links = (title, defaultValue, maxCount) => ({ type: ControlType.Array, title, maxCount, defaultValue, control: { type: ControlType.Object, controls: linkFields } })
const own = (p) => p.source === "custom"
const column = (title, d) => ({ type: ControlType.Object, title, hidden: own, controls: { title: str("Title", d.title, { placeholder: "No title" }), links: links("Links", d.links, 10) } })

addPropertyControls(CurtainFooter, {
    source: { type: ControlType.Enum, title: "Footer", options: ["ready", "custom"], optionTitles: ["Ready-made", "My Own"], displaySegmentedControl: true, defaultValue: "ready" },
    custom: { type: ControlType.ComponentInstance, title: "My Footer", description: "Connect a footer from your canvas.", hidden: (p) => !own(p) },
    title: str("Text", D.title, { displayTextArea: true, hidden: own }),
    button: { type: ControlType.Object, title: "Button", hidden: own, controls: { label: str("Label", D.button.label, { placeholder: "No button" }), link: linkFields.link, newTab: linkFields.newTab } },
    column1: column("Column 1", D.column1),
    column2: column("Column 2", D.column2),
    column3: column("Column 3", D.column3),
    column4: column("Column 4", D.column4),
    social: { ...links("Social", D.social, 8), hidden: own },
    copyright: str("Copyright", D.copyright, { hidden: own }),
    showName: bool("Big Name", true),
    name: str("Name", D.name, { description: "Always as wide as the footer. Short names look best.", hidden: (p) => !p.showName }),
    theme: { type: ControlType.Enum, title: "Theme", options: ["dark", "light", "auto", "custom"], optionTitles: ["Dark", "Light", "Auto", "Custom"], defaultValue: D.theme },
    colors: { type: ControlType.Object, title: "Colors", hidden: (p) => p.theme !== "custom", controls: { bg: color("Background", D.colors.bg), ink: color("Text", D.colors.ink), muted: color("Soft Text", D.colors.muted), button: color("Button Text", D.colors.button), name: color("Big Name", D.colors.name) } },
    nameFont: { type: ControlType.Font, title: "Name Font", controls: "extended", defaultFontType: "sans-serif", displayFontSize: false, displayTextAlignment: false, hidden: (p) => !p.showName, defaultValue: { variant: "Medium", letterSpacing: "-0.02em", lineHeight: "1em" } },
    titleFont: { type: ControlType.Font, title: "Text Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, hidden: own, defaultValue: { variant: "Medium", fontSize: 56, lineHeight: "1.1em", letterSpacing: "-0.03em" } },
    textFont: { type: ControlType.Font, title: "Link Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, hidden: own, defaultValue: { variant: "Medium", fontSize: 16, lineHeight: "1.5em" } },
    layout: {
        type: ControlType.Object,
        title: "Layout",
        controls: { edgeRadius: num("Page Edge", 32, 0, 80, { description: "Rounds the edge of the page above. 0 = straight." }), pageColor: color("Page Color", D.layout.pageColor, { description: "Match the section above.", hidden: (p) => !p.edgeRadius }), padding: num("Padding", 40, 16, 96) },
    },
    motion: {
        type: ControlType.Object,
        title: "Motion",
        controls: { reveal: bool("Curtain", true), letters: bool("Letters", true, { description: "Put this component last on the page, at full width.\n\nCreated by [Cycloto](https://cycloto.com)" }) },
    },
})
