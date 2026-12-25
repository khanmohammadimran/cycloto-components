/*!
 * Day & Night Toggle — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A dark mode toggle for your whole site. Drag the sun and the night spreads
 * over the real page, or just click. Five looks: a sky with sun and moon, a
 * switch, an icon button, Light / Dark / Auto, or your own design. It
 * remembers the visitor's choice. Works on any website. No libraries needed.
 *
 * How the colors change: Auto Dark reads the color variables your site keeps
 * in :root, html or body (such as --background: #fff) and makes a dark
 * version of each one. Greys and soft tints swap, strong brand colors stay.
 * Webflow and WordPress block themes already use color variables. Prefer
 * your own dark colors? Put them in html[data-theme="dark"] { … } or in a
 * prefers-color-scheme: dark rule, and the toggle uses those. Colors typed
 * straight into a style, without a variable, do not change.
 *
 * To avoid a flash of the light page, load the script in the head of your
 * page and place the toggle near the top, for example in the navigation bar.
 *
 * For look="own", put two designs inside the tag, one with slot="light" and
 * one with slot="dark". For images there is a second tag in the same file:
 * day-night-image. Put two img tags inside it, the light one first. With only
 * one image, add no-dark="invert" (turns a black logo white) or
 * no-dark="dim".
 *
 * For developers: the page gets data-theme="light" or "dark" on the html tag,
 * and the toggle sends a "day-night-change" event with { theme, pref }.
 *
 * Accessibility: a real switch button that works with the keyboard. With
 * "Reduce motion" turned on, and in browsers without View Transitions, the
 * theme simply switches without the effect.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("day-night-toggle")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "size": 40, // px, height of the toggle
        "speed": 0.7, // seconds the click effect takes
        "dark-from": 19, // start="time": the hour it gets dark (0–23)
        "dark-until": 7, // start="time": the hour it gets light again (0–23)
    }
    var STR = {
        "look": "sky", // "sky", "switch", "icon", "segmented" (Light / Dark / Auto) or "own" (your design)
        "click-effect": "circle", // "circle", "wipe", "fade" or "none"
        "auto-dark": "smart", // "smart" = make dark colors only if your site has none · "always" = also fill the missing ones · "off"
        "start": "system", // first visit: "system" (the visitor's device), "time" (time of day), "light" or "dark"
        "dark-class": "", // also put this class on the html tag while dark, such as "dark" for Tailwind
        "day-color": "#4AA3FF", // sky: background by day
        "night-color": "#0B1033", // sky: background by night
        "sun-color": "#FFC53D", // color of the sun, also while you drag it
        "moon-color": "#E8EBF7", // color of the moon, also while you drag it
        "back-light": "#E9EAEE", // other looks: background in light
        "back-dark": "#26262C", // other looks: background in dark
        "knob-light": "#FFFFFF", // other looks: knob in light
        "knob-dark": "#111113", // other looks: knob in dark
        "icon-light": "#111113", // other looks: icon and text in light
        "icon-dark": "#FFFFFF", // other looks: icon and text in dark
        "text-light": "Light", // segmented: name of the light button
        "text-dark": "Dark", // segmented: name of the dark button
        "text-auto": "Auto", // segmented: name of the auto button
        "label": "Dark mode", // what screen readers call the toggle
    }
    var BOOL = {
        "drag": true, // true = drag the toggle and the other theme spreads over the page
        "remember": true, // true = keep the visitor's choice for the next visit
        "show-auto": true, // segmented: show the Auto button
        "show-text": false, // segmented: show the names next to the icons
    }

    var root = document.documentElement
    var KEY = "cyc-theme"

    // ===== STYLES (the same as in framer/DayNightToggle.tsx: change both) =====
    var EASE = "cubic-bezier(.3,1.25,.5,1)"
    var D = '.cyc-dn[data-on="dark"]'
    var CSS = [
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
        '.cyc-dn[data-pref="auto"] .thumb.three{transform:translateX(200%)}',
        // Own design
        ".cyc-dn .own>*{pointer-events:none}.cyc-dn .ownd{display:none}" + D + " .ownl{display:none}" + D + " .ownd{display:block}",
        // While dragging, the sun is on the page instead of in the toggle
        ".cyc-dn[data-cyc-drag] .halo,.cyc-dn[data-cyc-drag] .knob>*,.cyc-dn[data-cyc-drag] .ic>*{visibility:hidden}",
        "@media (prefers-reduced-motion:reduce){.cyc-dn *{transition:none!important}}",
    ].join("\n")
    // On the page itself: the sun you drag, and the spreading night
    var PAGE_CSS = [
        ".cyc-orb{position:fixed;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;z-index:2147483000;pointer-events:none;view-transition-name:cyc-orb}",
        ".cyc-orb i{position:absolute;inset:0;border-radius:50%}",
        ".cyc-orb .os{background:radial-gradient(circle at 35% 30%,#fff 0,var(--sun) 45%);box-shadow:0 0 24px 6px var(--sun),0 0 90px 24px var(--sun)}",
        ".cyc-orb .om{background:radial-gradient(circle at 34% 60%,rgba(110,118,150,.5) 0 14%,transparent 15%),radial-gradient(circle at 64% 32%,rgba(110,118,150,.45) 0 9%,transparent 10%),radial-gradient(circle at 70% 70%,rgba(110,118,150,.4) 0 7%,transparent 8%),var(--moon);box-shadow:0 0 24px 4px rgba(190,205,255,.55),0 0 80px 18px rgba(150,170,255,.35)}",
        "html[data-cyc-vt]::view-transition{pointer-events:none}",
        "html[data-cyc-vt]::view-transition-group(root){animation:none}",
        "html[data-cyc-vt]::view-transition-old(root),html[data-cyc-vt]::view-transition-new(root){animation:none;mix-blend-mode:normal}",
        "html[data-cyc-vt]::view-transition-group(cyc-orb){animation:none;z-index:3}",
        "html[data-cyc-vt]::view-transition-old(cyc-orb),html[data-cyc-vt]::view-transition-new(cyc-orb){animation:none}",
    ].join("\n")

    // ===== THEME ENGINE (one for the whole page) =====

    // The settings of the toggle on the page
    var cfg = { start: "system", from: 19, to: 7, remember: true, fill: "smart", cls: "" }
    var mem = ""
    var toggles = []
    var busy = false

    // Any CSS color as [r, g, b, a] from 0 to 1, or null when it is not a color
    var known = {}
    var pen
    function read(s) {
        s = String(s).trim().toLowerCase()
        if (s in known) return known[s]
        var out = null
        var m = s.match(/^#([0-9a-f]{3,8})$/)
        var x
        if (m) {
            x = m[1]
            if (x.length < 5) x = x.replace(/./g, "$&$&")
            out = [0, 2, 4, 6].map(function (i) {
                return x.length > i ? parseInt(x.slice(i, i + 2), 16) / 255 : 1
            })
        } else if (s && !/var\(|url\(|^(inherit|initial|unset|revert|revert-layer|currentcolor|transparent|auto|none)$/.test(s) && window.CSS && window.CSS.supports("color", s)) {
            if (!pen) {
                var c = document.createElement("canvas")
                c.width = c.height = 1
                pen = c.getContext("2d", { willReadFrequently: true })
            }
            if (pen) {
                pen.clearRect(0, 0, 1, 1)
                pen.fillStyle = "#000"
                pen.fillStyle = s
                pen.fillRect(0, 0, 1, 1)
                x = pen.getImageData(0, 0, 1, 1).data
                if (x[3]) out = [x[0] / 255, x[1] / 255, x[2] / 255, +(x[3] / 255).toFixed(3)]
            }
        }
        return (known[s] = out)
    }

    // Turn a light color into its night partner. Greys and soft tints swap light for dark,
    // strong brand colors stay as they are.
    var flip = function (s) {
        var c = read(s)
        if (!c || c.some(isNaN)) return s
        var l = c.slice(0, 3).map(function (v) {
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

    // The site's own colors, collected from its CSS
    var found
    var ROOTS = /(^|,)\s*(html\s+body|body|html|:root)\s*(,|$)/
    function isOwnDark(sel) {
        if (/\[data-theme\s*=\s*["']?dark["']?\s*\]/.test(sel)) return true
        return !!cfg.cls && sel.split(/[^\w-.]+|(?=\.)/).indexOf("." + cfg.cls) >= 0
    }
    function walk(rules, dark) {
        for (var i = 0; i < rules.length; i++) {
            var r = rules[i]
            if (r.media && r.cssRules) {
                if (/prefers-color-scheme:\s*dark/.test(r.media.mediaText)) walk(r.cssRules, true)
                else if (/prefers-color-scheme:\s*light/.test(r.media.mediaText)) walk(r.cssRules, false)
            } else if (r.style && r.selectorText) {
                var own = isOwnDark(r.selectorText)
                if (!own && !ROOTS.test(r.selectorText)) continue
                for (var j = 0; j < r.style.length; j++) {
                    var n = r.style[j]
                    if (n.slice(0, 2) !== "--") continue
                    var v = r.style.getPropertyValue(n).trim()
                    if (own) found.own[n] = 1
                    else if (dark) found.dark[n] = v
                    else if (read(v)) found.light[n] = v
                }
                var g = r.style.getPropertyValue("background-color")
                var ink = r.style.getPropertyValue("color")
                if (own || dark) {
                    if (g) found.ownBg = true
                } else {
                    if (g && read(g)) found.bg = g
                    if (ink && read(ink)) found.ink = ink
                }
            } else if (r.cssRules && !r.selectorText) walk(r.cssRules, dark)
        }
    }
    // Styles from another address can't be read directly: ask for the same file once more
    var extra = {}
    function borrow(href) {
        if (href in extra || !window.fetch || /fonts\.googleapis|use\.typekit/.test(href)) return
        extra[href] = null
        fetch(href, { credentials: "omit" })
            .then(function (r) {
                return r.ok ? r.text() : ""
            })
            .then(function (text) {
                if (!text) return
                var s = new CSSStyleSheet()
                s.replaceSync(text)
                extra[href] = s
                if (!busy && toggles.length) colors()
            })
            .catch(function () {})
    }
    function addStyle(id, css) {
        var el = document.getElementById(id)
        if (!el) {
            el = document.createElement("style")
            el.id = id
            document.head.appendChild(el)
        }
        if (el.textContent !== css) el.textContent = css
    }
    function colors() {
        found = { light: {}, dark: {}, own: {}, bg: "", ink: "", ownBg: false }
        var sheets = Array.prototype.slice.call(document.styleSheets).concat(Array.prototype.slice.call(document.adoptedStyleSheets || []))
        sheets.forEach(function (s) {
            if (s.disabled || (s.ownerNode && /^cyc-theme/.test(s.ownerNode.id))) return
            var media = s.media ? s.media.mediaText : ""
            if (/^print$/.test(media)) return
            var dark = /prefers-color-scheme:\s*dark/.test(media)
            try {
                walk(s.cssRules, dark)
            } catch (e) {
                if (!s.href) return
                borrow(s.href)
                if (extra[s.href]) walk(extra[s.href].cssRules, dark)
            }
        })
        var hasDark = found.ownBg || Object.keys(found.dark).length > 0 || Object.keys(found.own).length > 0
        var fill = cfg.fill === "always" || (cfg.fill === "smart" && !hasDark)
        var a = ""
        var b = ""
        var names = Object.keys(found.light)
        Object.keys(found.dark).forEach(function (n) {
            if (!(n in found.light)) b += found.own[n] ? "" : n + ":" + found.dark[n] + ";"
        })
        names.forEach(function (n) {
            if (found.own[n]) {
                // Your own dark rule wins. Light still has to win from the visitor's dark device
                if (found.dark[n]) a += n + ":" + found.light[n] + ";"
                return
            }
            var v = found.dark[n] || (fill ? flip(found.light[n]) : "")
            if (!v || v === found.light[n]) return
            a += n + ":" + found.light[n] + ";"
            b += n + ":" + v + ";"
        })
        // A light page background typed in by hand has no dark color of its own, so it gets one,
        // together with the text color. Without color variables nothing else would change, so the page stays as it is.
        var c = found.bg && read(found.bg)
        var page = ""
        if (c && names.length && !found.ownBg && cfg.fill !== "off" && c[0] + c[1] + c[2] > 1.5 && flip(found.bg) !== found.bg) {
            page = "background-color:" + flip(found.bg) + ";"
            if (found.ink) page += "color:" + flip(found.ink) + ";"
        }
        var on = function (t, css) {
            return css ? 'html[data-theme="' + t + '"],html[data-theme="' + t + '"] body{' + css + "}" : ""
        }
        addStyle("cyc-theme-colors", on("light", a) + on("dark", b) + (page ? 'html[data-theme="dark"] body{' + page + "}" : ""))
    }

    function system() {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    }
    function auto() {
        if (cfg.start !== "time") return system()
        var n = new Date()
        var t = n.getHours() + n.getMinutes() / 60
        var a = cfg.from
        var b = cfg.to
        return (a > b ? t >= a || t < b : t >= a && t < b) ? "dark" : "light"
    }
    function preference() {
        var p = mem
        if (cfg.remember) {
            try {
                p = localStorage.getItem(KEY) || mem
            } catch (e) {}
        }
        if (p === "light" || p === "dark" || p === "auto") return p
        return cfg.start === "light" || cfg.start === "dark" ? cfg.start : "auto"
    }
    function resolve(p) {
        return p === "light" || p === "dark" ? p : auto()
    }
    function theme() {
        return root.getAttribute("data-theme") || "light"
    }
    function show(t, pref) {
        root.setAttribute("data-theme", t)
        root.setAttribute("data-theme-pref", pref)
        root.style.colorScheme = t
        if (cfg.cls) root.classList.toggle(cfg.cls, t === "dark")
        toggles.forEach(function (el) {
            el._sync()
        })
    }
    function save(p) {
        mem = p
        if (!cfg.remember) return
        try {
            localStorage.setItem(KEY, p)
        } catch (e) {}
    }
    function tell(el) {
        ;(el || document).dispatchEvent(
            new CustomEvent("day-night-change", { bubbles: true, composed: true, detail: { theme: theme(), pref: root.getAttribute("data-theme-pref") } })
        )
    }
    // Another tab, the device or the clock changed the theme
    function again() {
        if (busy) return
        var p = preference()
        var t = resolve(p)
        var changed = t !== root.getAttribute("data-theme")
        if (changed || p !== root.getAttribute("data-theme-pref")) show(t, p)
        if (changed) tell()
    }
    var stopWatching = null
    function watch() {
        if (stopWatching) return
        var mq = window.matchMedia("(prefers-color-scheme: dark)")
        var onStore = function (e) {
            if (e.key === KEY) again()
        }
        var wait = 0
        var later = function () {
            clearTimeout(wait)
            wait = setTimeout(function () {
                if (!busy && toggles.length) colors()
            }, 60)
        }
        // New styles can bring new colors
        var seen = new MutationObserver(later)
        seen.observe(document.head, { childList: true })
        var timer = setInterval(function () {
            if (cfg.start === "time") again()
        }, 30000)
        window.addEventListener("storage", onStore)
        window.addEventListener("load", later)
        if (mq.addEventListener) mq.addEventListener("change", again)
        stopWatching = function () {
            clearInterval(timer)
            clearTimeout(wait)
            seen.disconnect()
            window.removeEventListener("storage", onStore)
            window.removeEventListener("load", later)
            if (mq.removeEventListener) mq.removeEventListener("change", again)
            stopWatching = null
        }
    }

    // ===== THE TOGGLE =====

    function calm() {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    }
    function far(x, y) {
        return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4
    }
    function frames(step) {
        return new Promise(function (done) {
            var tick = function () {
                if (step()) done()
                else requestAnimationFrame(tick)
            }
            tick()
        })
    }
    function tween(ms, step) {
        var t0 = performance.now()
        return frames(function () {
            var k = Math.min(1, (performance.now() - t0) / ms)
            step(k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
            return k >= 1
        })
    }
    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]
        })
    }

    var RAYS = "M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
    function sunMoon(px) {
        return (
            '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:' + px + "px;height:" + px + 'px;display:block;overflow:visible">' +
            '<mask id="m"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><circle class="bite" cx="25" cy="3" r="7" fill="#000"/></mask>' +
            '<g mask="url(#m)"><circle class="core" cx="12" cy="12" r="4.6" fill="currentColor"/></g>' +
            '<g class="rays" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="' + RAYS + '"/></g></svg>'
        )
    }
    var ICONS = {
        light: '<circle cx="12" cy="12" r="4"/><path d="' + RAYS + '"/>',
        dark: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>',
        auto: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
    }
    var SKY =
        '<svg class="clouds" viewBox="0 0 80 40" aria-hidden="true"><g fill="#fff" opacity=".55"><circle cx="50" cy="38" r="9"/><circle cx="62" cy="33" r="9"/><circle cx="75" cy="27" r="11"/></g>' +
        '<g fill="#fff"><circle cx="42" cy="43" r="8"/><circle cx="55" cy="42" r="9"/><circle cx="67" cy="39" r="9"/><circle cx="79" cy="34" r="10"/></g></svg>' +
        '<svg class="stars" viewBox="0 0 80 40" aria-hidden="true" fill="#fff"><path d="M14 9q.5 3 3.5 3.5q-3 .5-3.5 3.5q-.5-3-3.5-3.5q3-.5 3.5-3.5zM27 20q.4 2.3 2.6 2.6q-2.2.4-2.6 2.6q-.4-2.2-2.6-2.6q2.2-.3 2.6-2.6z"/>' +
        '<circle cx="23" cy="8" r="1"/><circle cx="33" cy="12" r="1.2"/><circle cx="16" cy="28" r="1.2"/><circle cx="24" cy="32" r=".9"/><circle cx="35" cy="31" r="1"/></svg>' +
        '<span class="halo"><span class="orb"><span class="moon"></span></span></span>'

    class DayNightToggle extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        connectedCallback() {
            if (!this.shadowRoot) this.attachShadow({ mode: "open" })
            toggles.push(this)
            addStyle("cyc-theme-fx", PAGE_CSS)
            this._update()
            watch()
        }
        disconnectedCallback() {
            toggles = toggles.filter(function (el) {
                return el !== this
            }, this)
            if (this._press) this._press.up = this._press.cancel = true
            if (!toggles.length && stopWatching) stopWatching()
        }
        attributeChangedCallback() {
            if (!this.isConnected || !this._ready || this._queued) return
            var self = this
            this._queued = true
            Promise.resolve().then(function () {
                self._queued = false
                if (self.isConnected) self._update()
            })
        }
        _get(k) {
            var v = this.getAttribute(k)
            if (k in NUM) return v === null || v.trim() === "" || isNaN(+v) ? NUM[k] : +v
            if (k in BOOL) return v === null ? BOOL[k] : v !== "false" && v !== "0"
            return v === null || v.trim() === "" ? STR[k] : v.trim()
        }
        _update() {
            if (busy) {
                this._stale = true
                return
            }
            this._stale = false
            var cls = this._get("dark-class")
            if (cfg.cls && cfg.cls !== cls) root.classList.remove(cfg.cls)
            cfg = {
                start: this._get("start"),
                from: this._get("dark-from"),
                to: this._get("dark-until"),
                remember: this._get("remember"),
                fill: this._get("auto-dark"),
                cls: /^[\w-]+$/.test(cls) ? cls : "",
            }
            this._render()
            this._ready = true
            colors()
            show(resolve(preference()), preference())
        }
        _render() {
            var self = this
            var get = function (k) {
                return self._get(k)
            }
            var s = Math.max(16, get("size"))
            var look = get("look")
            var grab = get("drag") && look !== "segmented" ? " drag" : ""
            var open = function (cls) {
                return '<button type="button" role="switch" part="button" aria-label="' + esc(get("label")) + '" class="' + cls + grab + '">'
            }
            var body
            if (look === "segmented") {
                var list = ["light", "dark"].concat(get("show-auto") ? ["auto"] : [])
                body =
                    '<div class="seg" part="button" role="group" aria-label="' + esc(get("label")) + '" style="--n:' + list.length + '"><span class="thumb' + (list.length > 2 ? " three" : "") + '"></span>' +
                    list
                        .map(function (id) {
                            var name = esc(get("text-" + id))
                            return (
                                '<button type="button" data-pick="' + id + '"' + (get("show-text") ? "" : ' aria-label="' + name + '" title="' + name + '"') + ">" +
                                '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:' + s * 0.42 + "px;height:" + s * 0.42 + 'px;flex:none">' +
                                ICONS[id] + "</svg>" + (get("show-text") ? "<span>" + name + "</span>" : "") + "</button>"
                            )
                        })
                        .join("") +
                    "</div>"
            } else if (look === "own") {
                body = open("own") + '<span class="ownl"><slot name="light"></slot></span><span class="ownd"><slot name="dark"></slot></span></button>'
            } else if (look === "switch") body = open("sw") + '<span class="knob">' + sunMoon(s * 0.46) + "</span></button>"
            else if (look === "icon") body = open("ic") + sunMoon(s * 0.52) + "</button>"
            else body = open("sky") + SKY + "</button>"

            this.shadowRoot.innerHTML =
                "<style>:host{display:inline-flex;vertical-align:middle}:host([hidden]){display:none}.seg{font-size:14px;font-weight:500;line-height:1}" + CSS + '</style><div class="cyc-dn">' + body + "</div>"
            var box = (this._box = this.shadowRoot.querySelector(".cyc-dn"))
            var vars = { "--s": s + "px", "--day": "day-color", "--night": "night-color", "--sun": "sun-color", "--moon": "moon-color", "--tl": "back-light", "--td": "back-dark", "--kl": "knob-light", "--kd": "knob-dark", "--il": "icon-light", "--id": "icon-dark" }
            for (var v in vars) box.style.setProperty(v, v === "--s" ? vars[v] : get(vars[v]))
            box.querySelectorAll("[data-pick]").forEach(function (b) {
                b.addEventListener("click", function () {
                    self._pick(b.getAttribute("data-pick"))
                })
            })
            var main = box.querySelector("[role=switch]")
            if (main) this._hands(main, !!grab)
        }
        // Show the right side of the toggle
        _sync() {
            var box = this._box
            if (!box) return
            var t = theme()
            var pref = root.getAttribute("data-theme-pref")
            box.setAttribute("data-on", t)
            box.setAttribute("data-pref", pref)
            var main = box.querySelector("[role=switch]")
            if (main) main.setAttribute("aria-checked", String(t === "dark"))
            var now = this._get("show-auto") ? pref : t
            box.querySelectorAll("[data-pick]").forEach(function (b) {
                b.setAttribute("aria-pressed", String(b.getAttribute("data-pick") === now))
            })
        }
        _middle() {
            var r = (this._box.querySelector(".halo,.knob,.ic") || this._box).getBoundingClientRect()
            return [r.left + r.width / 2, r.top + r.height / 2]
        }
        _settle(pref, before) {
            save(pref)
            show(resolve(pref), pref)
            if (theme() !== before) tell(this)
        }
        _free() {
            root.removeAttribute("data-cyc-vt")
            busy = false
            toggles.forEach(function (el) {
                if (el._stale) el._update()
            })
        }
        // Click, tap or keyboard
        async _pick(pref) {
            if (busy) return
            var self = this
            var before = theme()
            var next = resolve(pref)
            var effect = this._get("click-effect")
            if (next === before || effect === "none" || calm() || !document.startViewTransition) return this._settle(pref, before)
            busy = true
            var m = this._middle()
            var at = "px at " + m[0] + "px " + m[1] + "px)"
            root.setAttribute("data-cyc-vt", "")
            try {
                var vt = document.startViewTransition(function () {
                    self._settle(pref, before)
                })
                await vt.ready
                var move =
                    effect === "fade"
                        ? { opacity: [0, 1] }
                        : effect === "wipe"
                          ? { clipPath: next === "dark" ? ["inset(0 0 100% 0)", "inset(0)"] : ["inset(100% 0 0 0)", "inset(0)"] }
                          : { clipPath: ["circle(0" + at, "circle(" + far(m[0], m[1]) + at] }
                var anim = root.animate(move, { duration: Math.max(1, this._get("speed") * 1000), easing: "cubic-bezier(.6,0,.2,1)", fill: "both", pseudoElement: "::view-transition-new(root)" })
                await vt.finished
                anim.cancel()
            } catch (e) {}
            this._free()
        }
        // Drag the Night
        async _drag() {
            var self = this
            var p = this._press
            busy = true
            p.live = true
            this._skip = true
            var before = theme()
            var oldPref = root.getAttribute("data-theme-pref") || "auto"
            var next = before === "dark" ? "light" : "dark"
            var m = this._middle()
            var x = m[0]
            var y = m[1]
            var R = far(x, y)
            var need = Math.min(R * 0.3, 260)
            var orb = document.createElement("div")
            orb.className = "cyc-orb"
            orb.setAttribute("aria-hidden", "true")
            orb.innerHTML = '<i class="os"></i><i class="om"></i>'
            orb.style.setProperty("--sun", this._get("sun-color"))
            orb.style.setProperty("--moon", this._get("moon-color"))
            var paint = function (ox, oy, k, scale) {
                var moon = next === "dark" ? k : 1 - k
                orb.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + scale + ")"
                orb.lastChild.style.opacity = String(Math.min(1, moon * 1.6))
                orb.firstChild.style.opacity = String(Math.min(1, (1 - moon) * 2.6))
            }
            root.setAttribute("data-cyc-vt", "")
            var vt, anim
            try {
                vt = document.startViewTransition(function () {
                    show(next, next)
                    self._box.setAttribute("data-cyc-drag", "")
                    document.body.appendChild(orb)
                    paint(p.x, p.y, 0, 0.6)
                })
                await vt.ready
                var at = "px at " + x + "px " + y + "px)"
                anim = root.animate({ clipPath: ["circle(0" + at, "circle(" + R + at] }, { duration: 1000, fill: "both", pseudoElement: "::view-transition-new(root)" })
                anim.pause()
                var grow = performance.now()
                var r = 0
                await frames(function () {
                    r = Math.min(R, Math.hypot(p.x - x, p.y - y))
                    anim.currentTime = (r / R) * 1000
                    paint(p.x, p.y, Math.min(1, r / need), 0.6 + 0.4 * Math.min(1, (performance.now() - grow) / 200))
                    return p.up
                })
                var keep = r >= need && !p.cancel
                var k0 = Math.min(1, r / need)
                var end = Math.max(16, this._get("size")) / 64
                // The sun or moon goes home while the night fills the page, or pulls back
                var home = this._middle()
                await tween(keep ? Math.max(350, this._get("speed") * 1000) : 380, function (k) {
                    anim.currentTime = ((keep ? r + (R - r) * k : r * (1 - k)) / R) * 1000
                    paint(p.x + (home[0] - p.x) * k, p.y + (home[1] - p.y) * k, keep ? k0 + (1 - k0) * k : k0 * (1 - k), 1 + (end * 0.8 - 1) * k)
                })
                if (keep) this._settle(next, before)
                else show(before, oldPref)
            } catch (e) {
                show(before, oldPref)
            }
            orb.remove()
            this._box.removeAttribute("data-cyc-drag")
            try {
                if (vt) {
                    vt.skipTransition()
                    await vt.finished
                }
            } catch (e) {}
            if (anim) anim.cancel()
            this._free()
        }
        _hands(el, canDrag) {
            var self = this
            var mine = function (e) {
                return self._press && self._press.id === e.pointerId ? self._press : null
            }
            el.addEventListener("pointerdown", function (e) {
                self._skip = false
                if (!canDrag || busy || e.button !== 0 || calm() || !document.startViewTransition) return
                self._press = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY }
                try {
                    el.setPointerCapture(e.pointerId)
                } catch (err) {}
            })
            el.addEventListener("pointermove", function (e) {
                var p = mine(e)
                if (!p || p.up) return
                p.x = e.clientX
                p.y = e.clientY
                if (!p.live && !busy && Math.hypot(p.x - p.sx, p.y - p.sy) > 6) self._drag()
            })
            el.addEventListener("pointerup", function (e) {
                var p = mine(e)
                if (p) p.up = true
            })
            el.addEventListener("pointercancel", function (e) {
                var p = mine(e)
                if (p) p.up = p.cancel = true
            })
            el.addEventListener("click", function (e) {
                // The click that ends a drag does not count (the keyboard always does)
                if (self._skip && e.detail) self._skip = false
                else self._pick(theme() === "dark" ? "light" : "dark")
            })
        }
    }
    customElements.define("day-night-toggle", DayNightToggle)

    // ===== DAY & NIGHT IMAGE: one image for light, one for dark =====

    if (customElements.get("day-night-image")) return
    class DayNightImage extends HTMLElement {
        static get observedAttributes() {
            return ["no-dark"]
        }
        connectedCallback() {
            var self = this
            if (!this.shadowRoot)
                this.attachShadow({ mode: "open" }).innerHTML =
                    "<style>:host{display:inline-block}:host([hidden]){display:none}::slotted(img){max-width:100%}.invert ::slotted(img){filter:invert(1) hue-rotate(180deg)}.dim ::slotted(img){filter:brightness(.8)}</style><span><slot></slot></span>"
            var go = (this._go = function () {
                self._show()
            })
            // Follows the toggle, or the visitor's device when there is no toggle on the page
            this._mo = new MutationObserver(go)
            this._mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] })
            this._mo.observe(this, { childList: true, subtree: true })
            this._mq = window.matchMedia("(prefers-color-scheme: dark)")
            if (this._mq.addEventListener) this._mq.addEventListener("change", go)
            go()
        }
        disconnectedCallback() {
            this._mo.disconnect()
            if (this._mq.removeEventListener) this._mq.removeEventListener("change", this._go)
        }
        attributeChangedCallback() {
            if (this._mo) this._show()
        }
        _show() {
            var dark = (root.getAttribute("data-theme") || system()) === "dark"
            var kids = Array.prototype.filter.call(this.children, function (n) {
                return /^(IMG|PICTURE|SVG)$/i.test(n.nodeName)
            })
            var two = kids.length > 1
            kids.forEach(function (n, i) {
                if (two && i < 2 && (i === 1) !== dark) n.style.setProperty("display", "none", "important")
                else n.style.removeProperty("display")
            })
            var how = this.getAttribute("no-dark")
            this.shadowRoot.querySelector("span").className = dark && !two && (how === "invert" || how === "dim") ? how : ""
        }
    }
    customElements.define("day-night-image", DayNightImage)
})()
