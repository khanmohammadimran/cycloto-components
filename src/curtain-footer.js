/*!
 * Curtain Footer — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A footer that waits under the page. As visitors reach the end, the page lifts
 * like a curtain and uncovers it, while your name rises letter by letter in type
 * as wide as the screen. It follows the scroll, so scrolling back reverses it.
 * Put it last on the page. The sections above need no changes.
 * Is the footer taller than the screen? Then it scrolls normally, so nothing is cut off.
 * Write the footer as normal HTML, or put your own footer inside data-custom. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("curtain-footer")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "edge-radius": 32, // px rounded corners on the edge of the page above. 0 = straight
        "padding": 40, // px space around the footer (smaller on phones)
        "title-size": 56, // px size of the short text (smaller on phones)
        "text-size": 16, // px size of all other text
        "text-weight": 500, // font weight of the links and small text
        "name-weight": 500, // font weight of the big name
    }
    var STR = {
        "name": "", // the big name. Empty = no big name
        "theme": "dark", // dark, light or auto (follows the visitor's device)
        "page-color": "#FFFFFF", // colour of the section above, for the rounded edge
        "background": "", // colours are optional: empty = the theme's own colour
        "text-color": "",
        "muted-color": "", // column titles and the bottom line
        "button-text-color": "", // empty = the background colour
        "name-color": "", // empty = the text colour
        "font-family": "inherit",
    }
    var BOOL = {
        "reveal": true, // false = the footer scrolls like a normal section
        "letters": true, // the letters of the name rise while you scroll
    }

    // ===== ENGINE START (the Framer version uses this same block) =====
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

    var count = 0
    class CurtainFooter extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        connectedCallback() {
            if (!this.shadowRoot) this.attachShadow({ mode: "open" })
            if (!this.hasAttribute("role")) this.setAttribute("role", "contentinfo")
            var self = this
            // Also redraws when a framework or script changes the content
            this._mo = new MutationObserver(function () { self._later() })
            this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href", "target", "data-button", "data-social"] })
            this._draw()
        }
        disconnectedCallback() {
            clearTimeout(this._t)
            this._mo.disconnect()
            if (this._stop) this._stop()
            this._stop = null
        }
        attributeChangedCallback() {
            if (this._stop) this._later()
        }
        _later() {
            var self = this
            clearTimeout(this._t)
            this._t = setTimeout(function () { if (self.isConnected) self._draw() }, 30)
        }
        _read() {
            var text = function (n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : "" }
            var link = function (a) { return { label: text(a), link: a.getAttribute("href"), newTab: a.getAttribute("target") === "_blank" } }
            var links = function (n) { return n ? Array.prototype.map.call(n.querySelectorAll("a"), link) : [] }
            var button = this.querySelector("a[data-button]")
            return {
                title: text(this.querySelector("h2")), button: button ? link(button) : null,
                columns: Array.prototype.map.call(this.querySelectorAll("nav"), function (n) { return { title: text(n.querySelector("h3,h4,p")), links: links(n) } }),
                social: links(this.querySelector("[data-social]")), copyright: text(this.querySelector("small")),
            }
        }
        _draw() {
            var self = this
            var get = function (k) {
                var v = self.getAttribute(k)
                if (k in NUM) return v === null || v.trim() === "" || isNaN(+v) ? NUM[k] : +v
                if (k in BOOL) return v === null ? BOOL[k] : v !== "false" && v !== "0"
                return v === null ? STR[k] : v
            }
            if (this._stop) this._stop()
            var c = {
                edgeRadius: get("edge-radius"), padding: get("padding"), titleSize: get("title-size"), textSize: get("text-size"), textWeight: get("text-weight"), nameWeight: get("name-weight"),
                theme: get("theme"), pageColor: get("page-color"), colors: { bg: get("background"), ink: get("text-color"), muted: get("muted-color"), button: get("button-text-color"), name: get("name-color") }, fontFamily: get("font-family"),
                reveal: get("reveal"), letters: get("letters"),
            }
            var custom = this.querySelector(":scope > [data-custom]")
            if (custom) custom.slot = "custom"
            this._scope = this._scope || "ctf" + ++count
            this.shadowRoot.innerHTML = "<style>:host{display:block}:host([hidden]){display:none}" + styles(c, this._scope) + '</style><div class="ctf ' + this._scope + '"><i class="pb"></i>' + (c.edgeRadius > 0 ? '<i class="ed"></i>' : "") +
                '<div class="rm"><div class="st"><div class="ct">' + (custom ? '<slot name="custom"></slot>' : ready(this._read())) + bigName(get("name")) + "</div></div></div></div>"
            this._stop = wire(this.shadowRoot.querySelector(".ctf"), c)
        }
    }
    customElements.define("curtain-footer", CurtainFooter)
})()
