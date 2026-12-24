/*!
 * Glow Path Timeline — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A vertical timeline that lights up as people scroll. A point of light travels
 * down a curved line. When it reaches a step, the dot switches on, the card
 * slides in and the date rolls to its new number like a counter. Scroll back up
 * and it plays in reverse. Cards on both sides of the line or on one side, and
 * one column on tablets and phones. Light, dark and auto themes, or your own
 * colors. Write the steps as normal HTML, so search engines and screen readers
 * can read them. Visitors who prefer less motion see the finished timeline.
 * No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("glow-path-timeline")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "step-space": 280, // px space between the steps. More space means more scrolling before the next card. Phones and tablets use 60% of it
        "light-at": 65, // how far down the screen the light travels, in % of its height
        "speed": 0.8, // seconds a card takes to slide in
        "line-width": 2, // px thickness of the line
        "padding": 28, // px space inside each card
        "radius": 24, // px rounded corners
        "date-size": 88, // px size of the dates. Phones and tablets use 48 at most
        "title-size": 24, // px size of the titles
        "text-size": 16, // px size of all other text
    }
    var STR = {
        "sides": "both", // cards on both sides of the line, or one. Tablets and phones always use one column
        "line-shape": "curved", // curved or straight
        "line-color": "#FF7A45", // the lit line, the dots and the light on the cards
        "theme": "dark", // light, dark or auto (follows the visitor's device)
        "card-fill": "", // empty = the theme's own cards, solid = one color, gradient = a glow that follows the mouse
        "card-color": "", // for solid and gradient cards. The text color is picked for you, so it stays readable
        "card-glow-color": "", // the glow on gradient cards. Empty = the line color
        "text-color": "", // colors are optional: empty = the theme's own color
        "muted-color": "", // the text under the titles (theme cards only)
        "date-color": "",
        "track-color": "", // the part of the line that is not lit yet
        "edge-color": "", // the thin line around theme cards
        "font-family": "inherit",
    }
    var BOOL = {
        "glow": true, // soft glow around the line and the dots
        "animate": true,
    }

    // ===== ENGINE START (the Framer version uses this same block) =====
    var EASE = "cubic-bezier(0.22, 0.8, 0.2, 1)"
    var THEMES = {
        dark: { card: "#111113", ink: "#F5F5F7", muted: "#A1A1A6", date: "#F5F5F7", track: "#2A2A2D", line: "rgba(255,255,255,0.1)" },
        light: { card: "#F5F5F7", ink: "#1D1D1F", muted: "#66666B", date: "#1D1D1F", track: "#DCDCE0", line: "rgba(0,0,0,0.08)" },
    }
    var CSS_TEXT = [
        ".gpt,.gpt *,.gpt *::before,.gpt *::after{box-sizing:border-box}",
        ".gpt{container-type:inline-size;position:relative;width:100%;font-family:var(--ff);font-size:var(--ts);line-height:1.5;color:var(--ink);text-align:left;-webkit-font-smoothing:antialiased}",
        ".gpt :where(ol,li,h3,p){margin:0;padding:0;list-style:none;font:inherit;letter-spacing:inherit;color:inherit}",
        ".gpt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
        // Phones, tablets and narrow spaces: the line on the left, everything else in one column
        ".gpt .ls{--lx:12px;--ys:min(var(--yz),48px);--dx:0px;--dy:32px;position:relative;display:grid;row-gap:calc(var(--g)*.6)}",
        ".gpt .st{display:grid;grid-template-columns:24px minmax(0,1fr);column-gap:20px;align-items:start}",
        ".gpt .dt{grid-area:1/1;position:relative;z-index:2;display:grid;place-items:center;height:1.2em;font-size:var(--ys)}",
        ".gpt .yr{grid-area:1/2;display:flex;flex-wrap:wrap;min-width:0;font-size:var(--ys);font-weight:500;line-height:1.2;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;white-space:pre-wrap;color:var(--date)}",
        ".gpt .cd{grid-area:2/2;position:relative;isolation:isolate;z-index:1;min-width:0;margin-top:16px;padding:var(--p);border-radius:var(--r);background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}",
        // The line. Before the script runs it is a plain, fully lit line
        ".gpt .ls::before{content:'';position:absolute;top:calc(var(--ys)*.6);bottom:0;left:calc(var(--lx) - var(--lw)/2);width:var(--lw);border-radius:9px;background:var(--gw)}",
        ".gpt.js .ls::before{display:none}",
        ".gpt .ln{position:absolute;top:0;left:calc(var(--lx) - 60px);width:120px;height:100%;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round}",
        ".gpt .ln .tr{stroke:var(--track);stroke-width:var(--lw)}",
        ".gpt .ln .f{stroke:var(--gw);stroke-width:var(--lw)}",
        ".gpt .ln .f1{stroke-width:calc(var(--lw)*3 + 14px);opacity:.035}.gpt .ln .f2{stroke-width:calc(var(--lw)*2 + 9px);opacity:.05}.gpt .ln .f3{stroke-width:calc(var(--lw)*2 + 4px);opacity:.09}.gpt .ln .f4{stroke-width:calc(var(--lw) + 3px);opacity:.2}",
        ".gpt .hd{position:absolute;z-index:1;top:0;left:var(--lx);width:0;height:0;opacity:0;pointer-events:none;will-change:transform}",
        ".gpt .hd::before{content:'';position:absolute;inset:-90px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--gw) 60%,transparent),color-mix(in srgb,var(--gw) 18%,transparent) 40%,transparent)}",
        ".gpt .hd::after{content:'';position:absolute;inset:-4px;border-radius:50%;background:#FFF;box-shadow:0 0 12px 3px var(--gw)}",
        ".gpt.go .hd{opacity:1}",
        // Dots
        ".gpt .dt i{position:relative;width:16px;height:16px;border-radius:50%;background:var(--track)}",
        ".gpt .on .dt i{background:var(--gw)}",
        ".gpt.glow .on .dt i{box-shadow:0 0 0 6px color-mix(in srgb,var(--gw) 18%,transparent),0 0 28px color-mix(in srgb,var(--gw) 55%,transparent)}",
        ".gpt .dt i::after{content:'';position:absolute;inset:5px;border-radius:50%;background:#FFF;transform:scale(0)}",
        ".gpt .on .dt i::after{transform:none}",
        // Dates: a digit is a strip of 0-9 behind a one-line window, drawn by CSS so it is never read out as text
        ".gpt .dg{display:block;height:1.2em;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent)}",
        ".gpt .dg i{display:block;font-style:normal;transform:translateY(calc(var(--n)*-10%))}",
        ".gpt .dg i::before{content:'0\\A 1\\A 2\\A 3\\A 4\\A 5\\A 6\\A 7\\A 8\\A 9';white-space:pre}",
        ".gpt.js .st:not(.on) .dg i{transform:translateY(calc(var(--o)*-10%))}",
        ".gpt.js .st:not(.on) .yr{opacity:0}",
        // Cards
        ".gpt .im{display:block;width:calc(100% + var(--p)*2 - 16px);max-width:none;margin:calc(8px - var(--p)) calc(8px - var(--p)) max(16px,calc(var(--p) - 4px));aspect-ratio:16/10;object-fit:cover;border-radius:max(4px,calc(var(--r) - 8px))}",
        ".gpt .tt{font-size:var(--ns);font-weight:500;line-height:1.3;letter-spacing:-0.02em;overflow-wrap:anywhere;text-wrap:balance}",
        ".gpt .tx{margin-top:8px;color:var(--muted);white-space:pre-line;overflow-wrap:break-word;text-wrap:pretty}",
        ".gpt .lk{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin:8px 0 -10px;font-weight:500;color:var(--ink);text-decoration:none;border-radius:6px;-webkit-tap-highlight-color:transparent}",
        ".gpt .lk svg{width:16px;height:16px}",
        ".gpt .lk:focus-visible{outline:2px solid var(--ink);outline-offset:4px}",
        ".gpt.js .st:not(.on) .cd:not(:focus-within){opacity:0;transform:translate3d(var(--dx),var(--dy),0)}",
        // Light on a card, coming from the side of the line
        ".gpt .gl{--x:0px;--yy:44px;position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
        ".gpt .gl::after{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;background:radial-gradient(300px circle at var(--x) var(--yy),var(--gw),transparent 85%);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}",
        ".gpt .gl.po::before{content:'';position:absolute;left:var(--x);top:var(--yy);width:640px;height:640px;margin:-320px 0 0 -320px;border-radius:50%;background:radial-gradient(closest-side,var(--gw),color-mix(in srgb,var(--gw) 55%,transparent) 35%,color-mix(in srgb,var(--gw) 16%,transparent) 70%,transparent);opacity:.36}",
        // Under a photo the glow would be hidden, so there it starts beside the text
        ".gpt .im~.gl.po{--yy:calc(100% - 72px)}",
        ".gpt.js .st:not(.now) .gl:not(.po){opacity:0}",
        // Wide spaces
        "@container (min-width:860px){.gpt .ls{--ys:var(--yz);--dy:0px;row-gap:var(--g)}.gpt .st{column-gap:0}.gpt .dt{grid-area:1/2}.gpt .cd{margin-top:0}" +
            ".gpt.both .ls{--lx:50%}.gpt.both .st{--dx:-48px;grid-template-columns:minmax(0,1fr) 136px minmax(0,1fr)}.gpt.both .yr{grid-area:1/1;justify-content:flex-end}.gpt.both .cd{grid-area:1/3}" +
            ".gpt.both .st:nth-child(even){--dx:48px}.gpt.both .st:nth-child(even) .yr{grid-area:1/3;justify-content:flex-start}.gpt.both .st:nth-child(even) .cd{grid-area:1/1}.gpt.both .st:nth-child(even) .gl{--x:100%}" +
            ".gpt.one .ls{--lx:calc((100% - 136px)/3 + 68px)}.gpt.one .st{--dx:-48px;grid-template-columns:minmax(0,1fr) 136px minmax(0,2fr)}.gpt.one .yr{grid-area:1/1;justify-content:flex-end}.gpt.one .cd{grid-area:1/3}}",
        // Motion
        ".gpt.an .cd{transition:opacity calc(var(--sp)*.7) ease,transform var(--sp) " + EASE + "}",
        ".gpt.an .yr{transition:opacity calc(var(--sp)*.5) ease}",
        ".gpt.an .dg i{transition:transform calc(var(--sp)*1.2) " + EASE + " calc(var(--i)*50ms)}",
        ".gpt.an .dt i{transition:background-color .3s ease,box-shadow .5s ease}.gpt.an .dt i::after{transition:transform .5s cubic-bezier(.34,1.56,.64,1)}",
        ".gpt.an .gl{transition:opacity .6s ease}.gpt.an .hd{transition:opacity .3s ease}",
        ".gpt.an.glow.js .on .dt i::before{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px var(--gw);opacity:0;animation:gpt-ping .9s ease-out}",
        "@keyframes gpt-ping{from{opacity:.8;transform:none}to{opacity:0;transform:scale(3.6)}}",
        ".gpt.lk1 .lk svg{transition:transform .25s ease}@media (hover:hover){.gpt .lk:hover svg{transform:translateX(4px)}}",
        ".gpt.set *,.gpt.set *::before,.gpt.set *::after{transition:none!important;animation:none!important}",
        "@media (prefers-reduced-motion:reduce){.gpt *,.gpt *::before,.gpt *::after{transition:none!important;animation:none!important}}",
        "@media print{.gpt.js .st .cd,.gpt.js .st .yr{opacity:1!important;transform:none!important}}",
    ].join("")
    var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>'

    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] })
    }
    // Text that goes inside the <style> tag
    function safe(s) {
        return String(s).replace(/[<>{};]/g, "")
    }
    function safeLink(s) {
        s = String(s || "").trim()
        return /^\s*(javascript|data|vbscript):/i.test(s) ? "" : s
    }

    // ---- Card colors ----
    // Any CSS color as [r, g, b, alpha]. A Framer color style is read from its fallback value
    function rgba(color) {
        var s = String(color || "").trim(), m, n
        if ((m = s.match(/^var\([^,]+,\s*(.+)\)$/))) return rgba(m[1])
        if ((m = s.match(/^#([\da-f]{3,8})$/i))) {
            var h = m[1].length < 5 ? m[1].replace(/./g, "$&$&") : m[1]
            n = [0, 2, 4, 6].map(function (i) { return parseInt(h.substr(i, 2), 16) })
            return [n[0], n[1], n[2], h.length > 6 ? n[3] / 255 : 1]
        }
        if (!(m = s.match(/^(rgb|hsl|color)a?\((.+)\)$/i))) return null
        n = (m[2].match(/(^|[\s,/])-?[\d.]+(e-?\d+)?%?/g) || []).map(function (x) {
            x = x.replace(/^[\s,/]+/, "")
            return /%$/.test(x) ? parseFloat(x) / 100 : parseFloat(x)
        })
        if (n.length < 3) return null
        var a = n[3] == null ? 1 : n[3], kind = m[1].toLowerCase()
        if (kind === "color") return [n[0] * 255, n[1] * 255, n[2] * 255, a]
        if (kind === "rgb") return /%/.test(m[2].split(/[,\s]/)[0]) ? [n[0] * 255, n[1] * 255, n[2] * 255, a] : [n[0], n[1], n[2], a]
        var f = function (i) {
            var k = (((i + n[0] / 30) % 12) + 12) % 12
            return 255 * (n[2] - n[1] * Math.min(n[2], 1 - n[2]) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
        }
        return [f(0), f(8), f(4), a]
    }
    function mix(top, under, part) {
        return [0, 1, 2].map(function (i) { return top[i] * part + under[i] * (1 - part) })
    }
    function light(c) {
        var v = c.slice(0, 3).map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) })
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
    }
    function contrast(a, b) {
        a = light(a); b = light(b)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    // The rule for cards with their own fill. Text and lines are worked out from the card color
    function paint(sel, c, dark) {
        var card = safe(c.cardColor || "#1D1D1F"), raw = rgba(card) || [245, 245, 247, 1]
        var base = mix(raw, dark ? [0, 0, 0] : [255, 255, 255], raw[3])
        var ink = c.textColor ? safe(c.textColor) : contrast([29, 29, 31], base) >= contrast([245, 245, 247], base) ? "#1D1D1F" : "#F5F5F7"
        var tone = rgba(ink) || [29, 29, 31], part = 0.68
        while (part < 1 && contrast(mix(tone, base, part), base) < 4.6) part += 0.04
        var style = /^var\(/.test(card)
        if (style) part = Math.max(part, 0.85)
        var see = function (n) { return "color-mix(in srgb,var(--ink) " + Math.round(Math.min(1, n) * 100) + "%,transparent)" }
        return sel + "{--card:" + card + ";--ink:" + ink + ";--muted:" + see(part) + ";--line:" + see(0.12) + (c.cardGlow ? ";--gw:" + safe(c.cardGlow) : "") + "}" +
            // A color style can change in dark mode, so there the browser picks the text color
            (style && !c.textColor ? "@supports (color:lab(from red l a b)){" + sel + "{--ink:lab(from var(--card) clamp(11,(51 - l)*1000,96.5) 0 0 / 1)}}" : "")
    }

    // A date whose digits can roll from the date before it. Ones line up with ones, tens with tens
    function roll(now, before) {
        var old = String(before || "").replace(/\D/g, ""), left = String(now).replace(/\D/g, "").length, n = 0
        return String(now).split(/(\d)/).filter(Boolean).map(function (t) {
            if (!/^\d$/.test(t)) return "<span>" + esc(t) + "</span>"
            var from = old[old.length - left--] || 0
            return '<span class="dg"><i style="--o:' + from + ";--n:" + t + ";--i:" + n++ + '"></i></span>'
        }).join("")
    }

    // The whole timeline as HTML. scope: a class that belongs to this one timeline
    function render(steps, c, scope) {
        var o = c.colors || {}, S = ".gpt." + scope
        var vars = function (t) {
            var out = ""
            for (var k in t) out += "--" + k + ":" + safe(o[k] || t[k]) + ";"
            return out
        }
        var font = function (cls, f) {
            var css = ""
            for (var k in f || {}) {
                if (k === "fontSize" || k === "textAlign" || (k === "lineHeight" && cls === " .yr") || f[k] == null || typeof f[k] === "object") continue
                css += k.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase() }) + ":" + safe(f[k]) + ";"
            }
            return css ? S + cls + "{" + css + "}" : ""
        }
        var own = c.fill === "solid" || c.fill === "gradient", fonts = c.fonts || {}
        var css = CSS_TEXT + S + "{" + vars(THEMES[c.theme === "light" || c.theme === "auto" ? "light" : "dark"]) +
            "--gw:" + safe(c.lineColor) + ";--lw:" + c.lineWidth + "px;--p:" + c.padding + "px;--r:" + c.radius + "px;--g:" + c.gap + "px;--yz:" + c.dateSize + "px;--ns:" + c.titleSize + "px;--ts:" + c.textSize + "px;--sp:" + Math.max(0, c.speed) + "s;--ff:" + safe(c.fontFamily || "inherit") + "}" +
            (c.theme === "auto" ? "@media (prefers-color-scheme:dark){" + S + "{" + vars(THEMES.dark) + "}}" : "") +
            font("", fonts.text) + font(" .tt", fonts.title) + font(" .yr", fonts.date) + (own ? paint(S + " .cd", c, c.theme === "dark") : "")
        return "<style>" + css.replace(/</g, "") + "</style>" +
            '<div class="gpt ' + scope + (c.sides === "one" ? " one" : " both") + (c.glow ? " glow" : "") + (c.animate ? " an lk1" : "") + '"><ol class="ls" role="list">' +
            steps.map(function (s, i) {
                var link = safeLink(s.link)
                return '<li class="st on' + (i === steps.length - 1 ? " now" : "") + '"><div class="yr"><span class="sr">' + esc(s.date) + '</span><span aria-hidden="true" style="display:contents">' + roll(s.date, i ? steps[i - 1].date : "") + "</span></div>" +
                    '<span class="dt" aria-hidden="true"><i></i></span><div class="cd">' +
                    (s.image ? '<img class="im" src="' + esc(s.image) + '"' + (s.srcSet ? ' srcset="' + esc(s.srcSet) + '" sizes="(min-width: 900px) 540px, 100vw"' : "") + ' alt="' + esc(s.alt) + '" loading="lazy" decoding="async">' : "") +
                    (s.title ? '<h3 class="tt">' + esc(s.title) + "</h3>" : "") + (s.text ? '<p class="tx">' + esc(s.text) + "</p>" : "") +
                    (link && s.linkText ? '<a class="lk" href="' + esc(link) + '"' + (s.newTab ? ' target="_blank" rel="noopener"' : "") + ">" + esc(s.linkText) + (s.title ? '<span class="sr">: ' + esc(s.title) + "</span>" : "") + ARROW + "</a>" : "") +
                    (c.fill === "solid" ? "" : '<span class="gl' + (c.fill === "gradient" ? " po" : "") + '" aria-hidden="true"></span>') + "</div></li>"
            }).join("") +
            '</ol><svg class="ln" aria-hidden="true"><path class="tr"/>' + (c.glow ? [1, 2, 3, 4].map(function (n) { return '<path class="f f' + n + '"/>' }).join("") : "") + '<path class="f"/></svg>' + (c.glow ? '<span class="hd" aria-hidden="true"></span>' : "") + "</div>"
    }

    // Draws the line and lights it while scrolling. Returns a function that stops it
    function wire(root, c) {
        var w = root.querySelector(".gpt"), off = []
        if (!w) return function () {}
        var ol = w.querySelector(".ls"), svg = w.querySelector(".ln"), head = w.querySelector(".hd")
        var steps = [].slice.call(w.querySelectorAll(".st")), dots = steps.map(function (s) { return s.querySelector(".dt") })
        var track = svg.querySelector(".tr"), lit = [].slice.call(svg.querySelectorAll(".f"))
        if (!steps.length) return function () {}
        var on = function (t, type, fn, opt) {
            t.addEventListener(type, fn, opt)
            off.push(function () { t.removeEventListener(type, fn, opt) })
        }
        var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches
        var live = c.animate && !calm && !c.still
        var ys = [], table = [], total = 0, cur = 0, aim = 0, raf = 0, last = 0, seen = !window.IntersectionObserver, wasNow = -2

        // The path goes through every dot and leans away from the card in between
        var measure = function () {
            ys = dots.map(function (d) { return d.offsetTop + d.offsetHeight / 2 })
            var wide = w.offsetWidth >= 860
            var lean = c.curved ? (wide ? 44 : 12) : 0, side = -1, x = 60, d = "M" + x + " " + ys[0]
            for (var i = 1; i < ys.length; i++) {
                var h = (ys[i] - ys[i - 1]) / 3, bend = x + side * lean
                d += "C" + bend + " " + (ys[i - 1] + h) + " " + bend + " " + (ys[i] - h) + " " + x + " " + ys[i]
                side = -side
            }
            track.setAttribute("d", d)
            lit.forEach(function (p) { p.setAttribute("d", d) })
            total = ys.length > 1 ? track.getTotalLength() : 0
            table = []
            var parts = Math.min(600, Math.max(2, Math.ceil(total / 8)))
            for (var k = 0; k <= parts && total; k++) {
                var pt = track.getPointAtLength((total * k) / parts)
                table.push([pt.y, (total * k) / parts, pt.x - 60])
            }
            // The line and the light sit on the list, whose left edge moves with the layout
            var lx = getComputedStyle(ol).getPropertyValue("--lx")
            svg.style.setProperty("--lx", lx)
            if (head) head.style.setProperty("--lx", lx)
        }
        // Path length and sideways position at a height
        var at = function (y) {
            if (!table.length) return [0, 0]
            var a = 0, b = table.length - 1
            while (b - a > 1) {
                var m = (a + b) >> 1
                if (table[m][0] <= y) a = m
                else b = m
            }
            var p = table[a], q = table[b], t = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0] || 1)))
            return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
        }
        var draw = function () {
            var first = ys[0], end = ys[ys.length - 1], y = Math.max(first, Math.min(end, cur)), p = at(y), now = -1
            lit.forEach(function (f) {
                f.style.strokeDasharray = p[0].toFixed(1) + " " + (total + 99)
                f.style.visibility = p[0] < 1 ? "hidden" : ""
            })
            if (head) head.style.transform = "translate3d(" + p[1].toFixed(1) + "px," + y.toFixed(1) + "px,0)"
            ys.forEach(function (v, i) { if (cur >= v - 1) now = i })
            w.classList.toggle("go", cur > first && cur < end - 1)
            if (now === wasNow) return
            wasNow = now
            steps.forEach(function (s, i) {
                s.classList.toggle("on", i <= now)
                s.classList.toggle("now", i === now)
            })
        }
        // Where the light should be: a fixed height of the screen, measured on the timeline
        var look = function () {
            if (!live) return (aim = ys[ys.length - 1])
            var box = ol.getBoundingClientRect(), k = box.height / ol.offsetHeight || 1, end = ys[ys.length - 1]
            var mark = window.innerHeight * c.trigger, y = (mark - box.top) / k
            // A page that ends soon after the timeline: reach the last step anyway
            var page = document.scrollingElement || document.documentElement, more = page.scrollHeight - window.innerHeight - page.scrollTop
            if (page.scrollHeight - window.innerHeight > 1) {
                var most = (mark - box.top + Math.max(0, more)) / k
                if (most > 0 && most < end + 4) y *= (end + 4) / most
            }
            aim = Math.max(ys[0] - 2, Math.min(end, y))
        }
        var step = function (t) {
            var gap = Math.min(250, t - last || 16)
            last = t
            cur += (aim - cur) * (1 - Math.exp(-gap / 110))
            if (Math.abs(aim - cur) < 0.4) cur = aim
            draw()
            raf = cur === aim ? 0 : requestAnimationFrame(step)
        }
        var go = function () {
            if (!seen) return
            look()
            if (!raf && cur !== aim) { last = performance.now(); raf = requestAnimationFrame(step) }
        }
        // Straight to the right place, without motion
        var settle = function () {
            w.classList.add("set")
            measure()
            look()
            cur = aim
            wasNow = -2
            draw()
            void w.offsetWidth
            w.classList.remove("set")
        }
        w.classList.add("js")
        settle()
        if (window.ResizeObserver) {
            var size = ""
            var ro = new ResizeObserver(function () {
                var s = ol.offsetWidth + "x" + ol.offsetHeight
                if (s !== size) { size = s; settle() }
            })
            ro.observe(ol)
            off.push(function () { ro.disconnect() })
        }
        if (live) {
            on(window, "scroll", go, { passive: true, capture: true })
            on(window, "resize", go)
            if (window.IntersectionObserver) {
                // Nothing runs while the timeline is off screen; on the way out it stops in the right place
                var io = new IntersectionObserver(function (e) {
                    seen = true
                    go()
                    seen = e[e.length - 1].isIntersecting
                }, { rootMargin: "25% 0px" })
                io.observe(ol)
                off.push(function () { io.disconnect() })
            }
            // Gradient cards: the light follows the mouse
            w.querySelectorAll(".gl.po").forEach(function (g) {
                var card = g.parentNode, id = 0, x = 0, y = 0, tx = 0, ty = 0, back = true
                var home = function () { tx = card.parentNode.querySelector(".dt").offsetLeft > card.offsetLeft ? card.offsetWidth : 0; ty = card.querySelector(".im") ? card.offsetHeight - 72 : 44 }
                var move = function () {
                    x += (tx - x) * 0.12
                    y += (ty - y) * 0.12
                    var done = Math.abs(tx - x) + Math.abs(ty - y) < 0.5
                    g.style.setProperty("--x", x.toFixed(1) + "px")
                    g.style.setProperty("--yy", y.toFixed(1) + "px")
                    if (done && back) { g.style.removeProperty("--x"); g.style.removeProperty("--yy") }
                    id = done ? 0 : requestAnimationFrame(move)
                }
                on(card, "pointermove", function (e) {
                    if (e.pointerType === "touch") return
                    if (back && !id) { home(); x = tx; y = ty }
                    back = false
                    var b = card.getBoundingClientRect(), k = b.width / card.offsetWidth || 1
                    tx = (e.clientX - b.left) / k
                    ty = (e.clientY - b.top) / k
                    if (!id) id = requestAnimationFrame(move)
                })
                on(card, "pointerleave", function () { back = true; home(); if (!id) id = requestAnimationFrame(move) })
                off.push(function () { cancelAnimationFrame(id) })
            })
        }
        return function () {
            cancelAnimationFrame(raf)
            off.forEach(function (f) { f() })
        }
    }
    // ===== ENGINE END =====

    // Color names and newer formats (navy, oklch…) as rgba, so a readable text color can be picked
    function plain(color) {
        color = (color || "").trim()
        if (!color || /^(#|rgb|hsl|var\()/i.test(color)) return color
        if (!window.CSS || !CSS.supports("color", color)) return ""
        var x = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
        if (!x) return color
        x.fillStyle = color
        x.fillRect(0, 0, 1, 1)
        var d = x.getImageData(0, 0, 1, 1).data
        return "rgba(" + d[0] + "," + d[1] + "," + d[2] + "," + +(d[3] / 255).toFixed(3) + ")"
    }

    var count = 0
    class GlowPathTimeline extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        connectedCallback() {
            if (!this.shadowRoot) this.attachShadow({ mode: "open" })
            var self = this
            // Also redraws when a framework or script changes the steps
            this._mo = new MutationObserver(function () { self._later() })
            this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src", "srcset", "alt", "href", "target", "data-date"] })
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
            return Array.prototype.filter.call(this.children, function (n) { return !/^(STYLE|SCRIPT|TEMPLATE)$/.test(n.nodeName) }).map(function (n) {
                var a = n.querySelector("a"), img = n.querySelector("img")
                return {
                    date: n.getAttribute("data-date") || text(n.querySelector("time")),
                    title: text(n.querySelector("h1,h2,h3,h4,h5,h6")),
                    text: Array.prototype.map.call(n.querySelectorAll("p"), text).filter(Boolean).join("\n\n"),
                    image: img ? img.getAttribute("src") : "",
                    srcSet: img ? img.getAttribute("srcset") : "",
                    alt: img ? img.getAttribute("alt") : "",
                    link: a ? a.getAttribute("href") : "",
                    linkText: text(a),
                    newTab: !!a && a.target === "_blank",
                }
            })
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
                sides: get("sides"), gap: get("step-space"), trigger: Math.max(0, Math.min(100, get("light-at"))) / 100,
                curved: get("line-shape") !== "straight", glow: get("glow"), lineColor: get("line-color") || STR["line-color"], lineWidth: get("line-width"),
                fill: get("card-fill") || (get("card-color") ? "solid" : "default"), cardColor: plain(get("card-color")), cardGlow: get("card-glow-color"), textColor: plain(get("text-color")),
                padding: get("padding"), radius: get("radius"), dateSize: get("date-size"), titleSize: get("title-size"), textSize: get("text-size"),
                fontFamily: get("font-family"), animate: get("animate"), speed: get("speed"), theme: get("theme"),
                colors: { ink: get("text-color"), muted: get("muted-color"), date: get("date-color"), track: get("track-color"), line: get("edge-color") },
            }
            this._scope = this._scope || "gpt" + ++count
            this.shadowRoot.innerHTML = "<style>:host{display:block}:host([hidden]){display:none}</style>" + render(this._read(), c, this._scope)
            this._stop = wire(this.shadowRoot, c)
        }
    }
    customElements.define("glow-path-timeline", GlowPathTimeline)
})()
