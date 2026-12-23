// Expanding Bento Grid by Cycloto · https://cycloto.com
// @ts-nocheck
import * as React from "react"
import { useEffect, useId, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// ===== ENGINE START (same block as src/expanding-bento-grid.js) =====
var EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
var THEMES = {
    light: { card: "#F2F2F4", ink: "#1D1D1F", muted: "#5F5F64" },
    dark: { card: "#1C1C1E", ink: "#F5F5F7", muted: "#A8A8AD" },
}
var CSS_TEXT = [
    ".ebg,.ebg *,.ebg *::before,.ebg *::after{box-sizing:border-box}",
    ".ebg{container:ebg / inline-size;width:100%;font-family:var(--ff);font-size:var(--ts);line-height:1.5;color:var(--ink);text-align:left;-webkit-font-smoothing:antialiased}",
    ".ebg :where(h1,h2,h3,h4,h5,h6,p,button){margin:0;padding:0;border:0;font:inherit;letter-spacing:inherit;color:inherit;background:none;text-align:inherit}",
    ".ebg .gr{position:relative;display:grid;gap:var(--g);grid-template-columns:repeat(var(--pc),minmax(0,1fr));grid-auto-rows:var(--pr);overflow:hidden;overflow:clip;border-radius:var(--r)}",
    ".ebg .ce{position:relative;container:tile / size;min-width:0;grid-area:var(--a2)}",
    ".ebg .gr.one .ce{grid-area:var(--a1)}",
    "@container ebg (min-width:600px){.ebg .gr,.ebg .gr.one{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:var(--rh)}.ebg .ce,.ebg .gr.one .ce{grid-area:var(--a3)}}",
    "@container ebg (min-width:900px){.ebg .gr,.ebg .gr.one{grid-template-columns:repeat(4,minmax(0,1fr))}.ebg .ce,.ebg .gr.one .ce{grid-area:var(--a4)}}",
    ".ebg .ti{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;border-radius:var(--r);background:var(--card);isolation:isolate}",
    ".ebg .me .ti{color:#FFFFFF}",
    // Media covers the tile. When it opens, it moves aside for the text
    ".ebg .md{position:absolute;inset:0;overflow:hidden;z-index:-1}",
    ".ebg .md img,.ebg .md video{display:block;width:100%;height:100%;object-fit:cover;object-position:var(--fp,50% 50%)}",
    ".ebg .md::after{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,.42) 28%,rgba(0,0,0,0) 62%)}",
    // Closed: title and short text
    ".ebg .fr{position:absolute;left:0;bottom:0;width:100%;padding:var(--p);pointer-events:none}",
    ".ebg .tt{font-size:var(--hs);font-weight:500;line-height:1.25;letter-spacing:-0.02em;text-wrap:balance;overflow-wrap:break-word}",
    ".ebg .sh{margin-top:4px;opacity:.86;line-height:1.4;text-wrap:pretty}",
    "@container tile (min-width:440px) and (min-height:360px){.ebg .fr .tt{font-size:calc(var(--hs)*1.5)}}",
    "@container tile (max-width:219px){.ebg .fr{padding:min(var(--p),16px)}.ebg .fr .tt{font-size:min(var(--hs),17px)}}",
    "@container tile (max-width:219px) and (max-height:219px){.ebg .me .sh{display:none}.ebg .sh{font-size:14px}}",
    ".ebg .fb,.ebg a.fb{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;cursor:pointer;z-index:1;-webkit-tap-highlight-color:transparent}",
    ".ebg .fb:focus{outline:none}",
    ".ebg .fb:focus-visible{outline:2px solid currentColor;outline-offset:-5px}",
    // The plus turns into the close cross
    ".ebg .pl{position:absolute;right:12px;top:12px;z-index:3;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.92);color:#1D1D1F;pointer-events:none}",
    ".ebg .pl svg{width:16px;height:16px}",
    ".ebg .cb{position:absolute;right:8px;top:8px;z-index:4;width:44px;height:44px;border-radius:50%;cursor:pointer;visibility:hidden}",
    ".ebg .cb:focus{outline:none}",
    ".ebg .cb:focus-visible{outline:2px solid var(--ink);outline-offset:0}",
    // Open: the text panel. Its size is fixed from the start, so lines never rewrap while the tile grows
    ".ebg .dp{position:absolute;left:0;bottom:0;z-index:2;width:var(--ow,100%);height:var(--ph,100%);display:flex;flex-direction:column;align-items:flex-start;padding:min(var(--p)*1.25,32px);overflow-y:auto;overscroll-behavior:contain;color:var(--ink);opacity:0;visibility:hidden}",
    ".ebg .me .dp{background:var(--card)}",
    ".ebg .no .dp{color:inherit;height:100%}",
    ".ebg .dp>*{flex:none}",
    ".ebg .dt{padding-right:44px;font-size:calc(var(--hs)*1.4);font-weight:500;line-height:1.15;letter-spacing:-0.03em;text-wrap:balance}",
    ".ebg .me .dt{padding-right:0}",
    ".ebg .dx{margin-top:12px;max-width:60ch;color:var(--muted);text-wrap:pretty}",
    ".ebg .no .dx{color:inherit;opacity:.86}",
    ".ebg .bt{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:24px;padding:8px 20px;border-radius:100px;font-weight:500;line-height:1.3;text-decoration:none;background:var(--ink);color:var(--card)}",
    ".ebg .no .bt{background:var(--tc,var(--ink));color:var(--bg,var(--card))}",
    ".ebg .bt:focus-visible{outline:2px solid currentColor;outline-offset:-5px}",
    ".ebg .wd .dp{left:auto;right:0;width:var(--pw);height:var(--oh);padding:min(var(--p)*2,48px)}",
    ".ebg .wd .dt{padding-right:32px;margin-bottom:auto;font-size:calc(var(--hs)*2)}",
    ".ebg .wd .dt+.dx{padding-top:20px}",
    ".ebg .wd .dx{font-size:1.125em}",
    ".ebg .no.wd .dt{font-size:calc(var(--hs)*2.8)}",
    ".ebg .no.wd .dx{max-width:44ch;font-size:1.375em;line-height:1.4}",
    ".ebg .no.wd .dp{width:var(--ow)}",
    // Open state
    ".ebg .ce.up{z-index:2}",
    ".ebg .ce.op .fb{visibility:hidden}",
    ".ebg .ce.op .fr{opacity:0}",
    ".ebg .ce.op .cb,.ebg .ce.op .dp{visibility:visible}",
    ".ebg .ce.op .dp{opacity:1}",
    ".ebg .ce.op .pl{transform:rotate(45deg)}",
    ".ebg .ce.op .md::after{opacity:0}",
    ".ebg .ce.op .md{inset:0 0 var(--ph) 0}",
    ".ebg .ce.op.wd .md{inset:0 var(--pw) 0 0}",
    ".ebg .ce.aw{opacity:0;visibility:hidden;transform:translate(var(--dx),var(--dy)) scale(.94)}",
    // Motion
    ".ebg.an .ti.go{transition:left var(--sp) " + EASE + ",top var(--sp) " + EASE + ",width var(--sp) " + EASE + ",height var(--sp) " + EASE + "}",
    ".ebg.an .md{transition:inset var(--sp) " + EASE + "}",
    ".ebg.an .md::after{transition:opacity calc(var(--sp)*.6) ease}",
    ".ebg.an .fr{transition:opacity .25s ease calc(var(--sp)*.5)}",
    ".ebg.an .op .fr{transition:opacity .12s ease}",
    ".ebg.an .dp{transform:translateY(12px);transition:opacity .15s ease,transform .3s ease,visibility 0s .15s}",
    ".ebg.an .op .dp{transform:none;transition:opacity .35s ease calc(var(--sp)*.4),transform .5s " + EASE + " calc(var(--sp)*.4),visibility 0s}",
    ".ebg.an .pl{transition:transform var(--sp) " + EASE + "}",
    ".ebg.an .ce{transition:transform var(--sp) " + EASE + ",opacity calc(var(--sp)*.7) ease,visibility 0s}",
    ".ebg.an .ce.aw{transition:transform var(--sp) " + EASE + ",opacity calc(var(--sp)*.55) ease,visibility 0s var(--sp)}",
    ".ebg.an.zm .md img,.ebg.an.zm .md video{transition:transform .7s " + EASE + "}",
    "@media (hover:hover){.ebg.an.zm .ce:not(.op) .fb:hover~.md img,.ebg.an.zm .ce:not(.op) .fb:hover~.md video{transform:scale(1.04)}}",
    ".ebg .still,.ebg .still *,.ebg .still *::after{transition:none!important}",
    "@media (prefers-reduced-motion:reduce){.ebg *,.ebg *::after{transition:none!important}}",
].join("")

var PLUS = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>'
var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11l6-6M5.8 5H11v5.2"/></svg>'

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
// Black or white text, whichever is easier to read on this colour. "" = unknown colour
function readable(color) {
    var c = String(color).trim(), m, v
    if ((m = c.match(/^#([\da-f]{3,4})$/i))) v = m[1].split("").slice(0, 3).map(function (x) { return parseInt(x + x, 16) })
    else if ((m = c.match(/^#([\da-f]{6})/i))) v = [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16) })
    else if ((m = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i))) v = [+m[1], +m[2], +m[3]]
    if (!v) return ""
    var l = v.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) })
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] > 0.2 ? "#1D1D1F" : "#FFFFFF"
}

// ---- Fits the tiles together without gaps ----
// Returns [row, column, height, width] for every tile, counted from 0
var SIZES = { small: [1, 1], wide: [1, 2], tall: [2, 1], large: [2, 2] }
var SMALLER = { large: "wide", tall: "small", wide: "small" }
function place(sizes, cols) {
    var map = [], out = []
    var free = function (r, c, h, w) {
        if (r < 0 || c < 0 || c + w > cols) return false
        for (var y = r; y < r + h; y++) for (var x = c; x < c + w; x++) if (map[y] && map[y][x] != null) return false
        return true
    }
    var take = function (i, r, c, h, w) {
        for (var y = r; y < r + h; y++) for (var x = c; x < c + w; x++) (map[y] = map[y] || [])[x] = i
        out[i] = [r, c, h, w]
    }
    // Each tile takes the first spot it fits in
    sizes.forEach(function (s, i) {
        var h = SIZES[s][0], w = Math.min(cols, SIZES[s][1])
        for (var r = 0; ; r++) for (var c = 0; c < cols; c++) if (free(r, c, h, w)) return take(i, r, c, h, w)
    })
    // Tiles next to a hole grow into it
    var rows = map.length
    for (var changed = true; changed; ) {
        changed = false
        for (var i = out.length - 1; i >= 0 && !changed; i--) {
            var t = out[i], r = t[0], c = t[1], h = t[2], w = t[3]
            if (free(r, c + w, h, 1)) take(i, r, c, h, w + 1)
            else if (free(r, c - 1, h, 1)) take(i, r, c - 1, h, w + 1)
            else if (r + h < rows && free(r + h, c, 1, w)) take(i, r, c, h + 1, w)
            else if (r > 0 && free(r - 1, c, 1, w)) take(i, r - 1, c, h + 1, w)
            else continue
            changed = true
        }
    }
    var full = 0
    out.forEach(function (t) { full += t[2] * t[3] })
    return full === rows * cols ? out : null
}
function pack(sizes, cols) {
    sizes = sizes.map(function (s) { return SIZES[s] ? s : "small" })
    var found = place(sizes, cols)
    // No gapless fit: make one tile a step smaller, last ones first, and try again
    for (var i = sizes.length - 1; !found && i >= 0; i--) {
        if (!SMALLER[sizes[i]]) continue
        var trial = sizes.slice()
        trial[i] = SMALLER[trial[i]]
        found = place(trial, cols)
    }
    if (found) return found
    for (i = sizes.length - 1; i >= 0; i--) if (SMALLER[sizes[i]]) { sizes[i] = SMALLER[sizes[i]]; break }
    return pack(sizes, cols)
}

// The whole grid as HTML. scope: a class that belongs to this one grid.
function render(tiles, c, scope) {
    var o = c.colors || {}, S = ".ebg." + scope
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
        return css ? cls.split(",").map(function (x) { return S + x }).join(",") + "{" + css + "}" : ""
    }
    var css = CSS_TEXT + S + "{" + vars(THEMES[c.theme === "dark" ? "dark" : "light"]) +
        "--rh:" + c.rowHeight + "px;--pr:" + c.phoneRowHeight + "px;--pc:" + (c.phoneColumns === 1 ? 1 : 2) + ";--g:" + c.gap + "px;--r:" + c.radius + "px;--p:" + c.padding + "px;--hs:" + c.titleSize + "px;--ts:" + c.textSize + "px;--sp:" + Math.max(0, c.speed) + "s;--ff:" + safe(c.fontFamily || "inherit") + "}" +
        (c.theme === "auto" ? "@media (prefers-color-scheme:dark){" + S + "{" + vars(THEMES.dark) + "}}" : "") +
        font("", (c.fonts || {}).text) + font(" .tt, .dt", (c.fonts || {}).title)

    var sizes = tiles.map(function (t) { return t.size })
    var spots = {}
    ;[1, 2, 3, 4].forEach(function (n) { spots[n] = pack(sizes, n) })
    var level = Math.min(6, Math.max(1, Math.round(c.headingLevel) || 3))

    var out = "<style>" + css.replace(/</g, "") + '</style><div class="ebg ' + scope + (c.animate ? " an" : "") + (c.zoom ? " zm" : "") + '"><div class="gr' + (c.phoneColumns === 1 ? " one" : "") + '">'
    tiles.forEach(function (t, i) {
        var media = t.video || t.image
        var link = safeLink(t.link)
        var opens = !!String(t.details || "").trim()
        var tone = !media && t.color ? t.textColor || readable(t.color) : ""
        var target = t.newTab ? ' target="_blank" rel="noopener"' : ""
        var style = [1, 2, 3, 4].map(function (n) {
            var s = spots[n][i]
            return "--a" + n + ":" + (s[0] + 1) + "/" + (s[1] + 1) + "/span " + s[2] + "/span " + s[3]
        }).join(";") + (media || !t.color ? "" : ";--bg:" + safe(t.color) + (tone ? ";--tc:" + safe(tone) : "")) + (t.position ? ";--fp:" + safe(t.position) : "")
        var id = scope + "-" + i
        out += '<div class="ce ' + (media ? "me" : "no") + '" style="' + esc(style) + '"><div class="ti"' + (!media && t.color ? ' style="background:var(--bg)' + (tone ? ";color:var(--tc)" : "") + '"' : "") + ">" +
            (opens
                ? '<button type="button" class="fb" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(t.title || "Open") + '"></button>'
                : link ? '<a class="fb" href="' + esc(link) + '"' + target + ' aria-label="' + esc(t.title || t.button || link) + '"></a>' : "") +
            (media
                ? '<div class="md">' +
                  (t.video
                      ? '<video src="' + esc(t.video) + '"' + (t.image ? ' poster="' + esc(t.image) + '"' : "") + ' muted loop playsinline preload="metadata"' + (t.alt ? ' aria-label="' + esc(t.alt) + '"' : ' aria-hidden="true"') + "></video>"
                      : '<img src="' + esc(t.image) + '"' + (t.srcSet ? ' srcset="' + esc(t.srcSet) + '" sizes="(min-width:900px) 60vw, 100vw"' : "") + ' alt="' + esc(t.alt) + '" loading="lazy" decoding="async" draggable="false">') +
                  "</div>"
                : "") +
            '<div class="fr">' + (t.title ? "<h" + level + ' class="tt">' + esc(t.title) + "</h" + level + ">" : "") + (t.text ? '<p class="sh">' + esc(t.text) + "</p>" : "") + "</div>" +
            (opens || link ? '<span class="pl" aria-hidden="true">' + (opens ? PLUS : ARROW) + "</span>" : "") +
            (opens
                ? '<div class="dp" id="' + id + '" role="group" aria-label="' + esc(t.title) + '" data-lenis-prevent>' +
                  '<p class="dt">' + esc(t.title) + "</p>" +
                  String(t.details).split(/\n+/).filter(function (p) { return p.trim() }).map(function (p) { return '<p class="dx">' + esc(p.trim()) + "</p>" }).join("") +
                  (t.button ? '<a class="bt"' + (link ? ' href="' + esc(link) + '"' + target : "") + ">" + esc(t.button) + "</a>" : "") +
                  '</div><button type="button" class="cb" aria-label="' + esc(c.closeLabel || "Close") + '"></button>'
                : "") +
            "</div></div>"
    })
    return out + "</div></div>"
}

// Makes the drawn grid work. Returns a function that stops it.
function wire(host, root, c) {
    var off = []
    var on = function (t, type, fn, opt) {
        t.addEventListener(type, fn, opt)
        off.push(function () { t.removeEventListener(type, fn, opt) })
    }
    var grid = root.querySelector(".gr")
    if (!grid) return function () {}
    var cells = Array.prototype.slice.call(grid.children)
    var calm = !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches
    var ms = c.animate && !calm ? Math.max(0, c.speed) * 1000 : 0
    var active = -1, timer = 0
    var tell = function (name, i) {
        var t = cells[i].querySelector(".tt")
        host.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { index: i, title: t ? t.textContent : "" } }))
    }
    var box = function (el, l, t, w, h) {
        el.style.left = l + "px"
        el.style.top = t + "px"
        el.style.width = w + "px"
        el.style.height = h + "px"
    }
    // How large the open tile gets: the whole grid, but never taller than the screen
    var measure = function (i) {
        var cell = cells[i], W = grid.offsetWidth
        grid.style.minHeight = ""
        var gridH = grid.offsetHeight, screen = window.innerHeight
        var wide = W >= 700
        var room = Math.max(360, screen - 32)
        var H = Math.min(Math.max(gridH, wide ? 420 : 480), room)
        var rect = grid.getBoundingClientRect()
        var k = rect.width / W || 1 // the page may be scaled
        var top = Math.max(0, Math.min(Math.max(0, gridH - H), (screen - H) / 2 - rect.top / k))
        if (H > gridH) grid.style.minHeight = H + "px"
        cell.classList.toggle("wd", wide)
        cell.style.setProperty("--ow", W + "px")
        cell.style.setProperty("--oh", H + "px")
        cell.style.setProperty("--pw", Math.round(W * 0.42) + "px")
        // On narrow screens the text gets the height it needs, up to 62%
        var dp = cell.querySelector(".dp")
        if (!wide) {
            cell.style.setProperty("--ph", "auto")
            cell.style.setProperty("--ph", Math.round(Math.min(H * 0.62, Math.max(H * 0.4, dp.scrollHeight))) + "px")
        } else cell.style.setProperty("--ph", "100%")
        return { left: -cell.offsetLeft, top: top - cell.offsetTop, w: W, h: H, from: rect.top + top * k, to: rect.top + (top + H) * k }
    }
    var open = function (i) {
        if (active === i) return
        if (active !== -1) close(false, true)
        clearTimeout(timer)
        active = i
        var cell = cells[i], ti = cell.querySelector(".ti")
        cells.forEach(function (x) { x.classList.remove("up") })
        cell.classList.add("up")
        // Start from where the tile is now, also halfway through closing
        var now = ti.getBoundingClientRect(), base = cell.getBoundingClientRect(), k = base.width / cell.offsetWidth || 1
        ti.classList.remove("go")
        box(ti, (now.left - base.left) / k, (now.top - base.top) / k, now.width / k, now.height / k)
        var to = measure(i)
        var x0 = cell.offsetLeft + cell.offsetWidth / 2, y0 = cell.offsetTop + cell.offsetHeight / 2
        cells.forEach(function (o, n) {
            if (n === i) return
            var dx = o.offsetLeft + o.offsetWidth / 2 - x0, dy = o.offsetTop + o.offsetHeight / 2 - y0
            var len = Math.hypot(dx, dy) || 1
            o.style.setProperty("--dx", Math.round((dx / len) * 160) + "px")
            o.style.setProperty("--dy", Math.round((dy / len) * 160) + "px")
        })
        void ti.offsetWidth
        ti.classList.add("go")
        box(ti, to.left, to.top, to.w, to.h)
        cell.classList.add("op")
        cells.forEach(function (o, n) { o.classList.toggle("aw", n !== i) })
        cell.querySelector(".fb").setAttribute("aria-expanded", "true")
        cell.querySelector(".dp").scrollTop = 0
        cell.querySelector(".cb").focus({ preventScroll: true })
        // Partly off the screen? Scroll just enough to show all of it
        var by = to.from < 16 ? to.from - 16 : Math.max(0, to.to - window.innerHeight + 16)
        if (by) window.scrollBy({ top: by, behavior: ms ? "smooth" : "auto" })
        tell("bento-open", i)
    }
    var close = function (focus, instant) {
        if (active === -1) return
        var i = active, cell = cells[i], ti = cell.querySelector(".ti"), fb = cell.querySelector(".fb")
        active = -1
        ti.classList.add("go")
        box(ti, 0, 0, cell.offsetWidth, cell.offsetHeight)
        cell.classList.remove("op")
        cells.forEach(function (o) { o.classList.remove("aw") })
        grid.style.minHeight = ""
        fb.setAttribute("aria-expanded", "false")
        if (focus) fb.focus({ preventScroll: true })
        var done = function () {
            ti.classList.remove("go")
            ;["left", "top", "width", "height"].forEach(function (p) { ti.style[p] = "" })
            cell.classList.remove("up")
        }
        clearTimeout(timer)
        if (instant || !ms) done()
        else timer = setTimeout(done, ms + 40)
        tell("bento-close", i)
    }
    cells.forEach(function (cell, i) {
        var fb = cell.querySelector("button.fb")
        if (!fb) return
        on(fb, "click", function () { open(i) })
        on(cell.querySelector(".cb"), "click", function () { close(true) })
    })
    on(document, "keydown", function (e) {
        if (e.key === "Escape" && active !== -1) close(true)
    })
    // A click anywhere else on the page closes it too
    on(document, "click", function (e) {
        if (active === -1) return
        // Published Framer sites run this a moment late, when composedPath() is already empty, so check the clicked element too
        var path = e.composedPath ? e.composedPath() : []
        if (path.indexOf(cells[active]) === -1 && !cells[active].contains(e.target)) close(false)
    })
    if (window.ResizeObserver) {
        var last = grid.offsetWidth
        var ro = new ResizeObserver(function () {
            if (grid.offsetWidth === last) return
            last = grid.offsetWidth
            if (active === -1) return
            var cell = cells[active], ti = cell.querySelector(".ti")
            grid.classList.add("still")
            ti.classList.remove("go")
            var to = measure(active)
            box(ti, to.left, to.top, to.w, to.h)
            void ti.offsetWidth
            grid.classList.remove("still")
        })
        ro.observe(grid)
        off.push(function () { ro.disconnect() })
    }
    // Videos only play while they are on screen
    var videos = Array.prototype.slice.call(root.querySelectorAll("video"))
    if (videos.length && !calm && window.IntersectionObserver) {
        var io = new IntersectionObserver(function (list) {
            list.forEach(function (e) {
                if (!e.isIntersecting) return e.target.pause()
                e.target.muted = true
                var p = e.target.play()
                if (p && p.catch) p.catch(function () {})
            })
        }, { rootMargin: "100px" })
        videos.forEach(function (v) { io.observe(v) })
        off.push(function () { io.disconnect(); videos.forEach(function (v) { v.pause() }) })
    }
    return function () {
        clearTimeout(timer)
        off.forEach(function (f) { f() })
    }
}
// ===== ENGINE END =====

const size = (font, fallback) => parseFloat(font?.fontSize) || fallback

/**
 * Expanding Bento Grid
 *
 * @framerDisableUnlink
 * @framerIntrinsicWidth 1200
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function ExpandingBentoGrid(props) {
    const { tiles, theme, colors, titleFont, textFont, layout, motion, closeLabel, onOpen, onClose, style } = props
    const ref = useRef(null)
    const still = useIsStaticRenderer()
    const scope = "ebg" + useId().replace(/[^a-zA-Z0-9]/g, "")

    const list = (tiles || []).slice(0, 12).map((t, i) => {
        // Framer leaves out starter images inside a list, so an image tile without one borrows a photo
        const img = t.fill === "color" ? null : t.fill === "video" ? t.poster : t.image?.src ? t.image : PHOTOS[i % PHOTOS.length]
        return {
            size: t.size, title: t.title, text: t.text, details: t.details, button: t.button, link: t.link, newTab: t.newTab,
            image: img?.src, srcSet: img?.srcSet, alt: img?.alt,
            position: img && (img.positionX || img.positionY) ? (img.positionX || "50%") + " " + (img.positionY || "50%") : "",
            video: t.fill === "video" ? t.video : "",
            color: t.fill === "color" ? t.color : "",
        }
    })
    const c = {
        rowHeight: layout.rowHeight, phoneRowHeight: layout.phoneRowHeight, phoneColumns: layout.phoneColumns, gap: layout.gap, radius: layout.radius, padding: layout.padding,
        titleSize: size(titleFont, 20), textSize: size(textFont, 16), fonts: { title: titleFont, text: textFont }, fontFamily: "inherit",
        speed: motion.speed, zoom: motion.zoom, animate: motion.animate && !still, headingLevel: 3, closeLabel,
        theme: theme === "custom" ? "light" : theme, colors: theme === "custom" ? colors : {},
    }
    const html = render(list, c, scope)
    const told = useRef({})
    told.current = { onOpen, onClose }

    useEffect(() => {
        const host = ref.current
        if (!host || still) return
        const opened = (e) => told.current.onOpen && told.current.onOpen(e.detail.index)
        const closed = (e) => told.current.onClose && told.current.onClose(e.detail.index)
        host.addEventListener("bento-open", opened)
        host.addEventListener("bento-close", closed)
        const stop = wire(host, host, c)
        return () => {
            host.removeEventListener("bento-open", opened)
            host.removeEventListener("bento-close", closed)
            stop()
        }
    }, [html, still])

    if (!list.length) return <div style={{ ...style, padding: 24, textAlign: "center" }}>Add a tile in the settings.</div>
    return <div ref={ref} style={{ ...style, position: "relative", width: "100%" }} dangerouslySetInnerHTML={{ __html: html }} />
}

ExpandingBentoGrid.displayName = "Expanding Bento Grid"

const D = {
    tiles: [
        {
            "size": "large",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?w=1600&q=80&auto=format&fit=crop",
                "alt": "Log cabin between tall pine trees"
            },
            "color": "#C9DCCB",
            "title": "The cabin",
            "text": "Two rooms, one stove, no neighbors.",
            "details": "Built from local pine in 1962 and restored by hand. There is a double bed, a sofa bed, and a kitchen with everything you need for a slow weekend.\nSleeps four.",
            "button": "Check dates",
            "link": "",
            "newTab": false
        },
        {
            "size": "wide",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1439853949127-fa647821eba0?w=1600&q=80&auto=format&fit=crop",
                "alt": "Turquoise lake with mountains behind it",
                "positionY": "70%"
            },
            "color": "#C9DCCB",
            "title": "The lake",
            "text": "Three minutes on foot.",
            "details": "The path starts behind the cabin and ends at a small wooden jetty. The water is cold until July and perfect after that.\nA rowing boat and two life vests are included.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "tall",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1612366753600-df819204bc65?w=1600&q=80&auto=format&fit=crop",
                "alt": "Clay pot on a burning wood stove"
            },
            "color": "#C9DCCB",
            "title": "The stove",
            "text": "Heat and dinner.",
            "details": "It warms both rooms in half an hour and cooks a stew in three. We leave the first fire ready, so you only need a match.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "small",
            "fill": "color",
            "color": "#C9DCCB",
            "title": "Check-in from 15:00",
            "text": "A key box by the door.",
            "details": "You get the code by message on the morning you arrive. Come as late as you like, the porch light stays on.\nCheck-out is at 11:00.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "small",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1600181718409-9fe89f2a6fce?w=1600&q=80&auto=format&fit=crop",
                "alt": "Cup of coffee on a window sill",
                "positionY": "75%"
            },
            "color": "#C9DCCB",
            "title": "Slow mornings",
            "text": "Coffee is on us.",
            "details": "Beans from the roaster in the village, a hand grinder and a good window to sit at.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "small",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1592751854100-135b9021364c?w=1600&q=80&auto=format&fit=crop",
                "alt": "Stack of split firewood"
            },
            "color": "#C9DCCB",
            "title": "Firewood",
            "text": "As much as you need.",
            "details": "Dry birch, stacked under the roof next to the door. Take what you need, there is always more.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "wide",
            "fill": "image",
            "image": {
                "src": "https://images.unsplash.com/photo-1506452305024-9d3f02d1c9b5?w=1600&q=80&auto=format&fit=crop",
                "alt": "Pine forest in the fog"
            },
            "color": "#C9DCCB",
            "title": "The trails",
            "text": "Four walks from the door.",
            "details": "From a half-hour loop along the shore to a full day over the ridge. All four are marked, and the map hangs next to the door.",
            "button": "",
            "link": "",
            "newTab": false
        },
        {
            "size": "small",
            "fill": "color",
            "color": "#1F3A2E",
            "title": "Open all year",
            "text": "Snow included.",
            "details": "The road is cleared every morning in winter, and there are snowshoes in the shed.\nBring warm socks.",
            "button": "",
            "link": "",
            "newTab": false
        }
    ],
    theme: "light",
    colors: { card: "#F2F2F4", ink: "#1D1D1F", muted: "#5F5F64" },
    titleFont: { fontSize: 20, lineHeight: "1.25em", letterSpacing: "-0.02em" },
    textFont: { fontSize: 16, lineHeight: "1.5em" },
    layout: { rowHeight: 240, phoneRowHeight: 176, phoneColumns: 2, gap: 12, radius: 24, padding: 24 },
    motion: { animate: true, speed: 0.6, zoom: true },
    closeLabel: "Close",
}
ExpandingBentoGrid.defaultProps = D
const PHOTOS = D.tiles.map((t) => t.image || D.tiles[0].image)

const str = (title, defaultValue, more) => ({ type: ControlType.String, title, defaultValue, ...more })
const bool = (title, defaultValue, more) => ({ type: ControlType.Boolean, title, defaultValue, ...more })
const num = (title, defaultValue, min, max, more) => ({ type: ControlType.Number, title, defaultValue, min, max, displayStepper: true, ...more })
const color = (title, defaultValue, more) => ({ type: ControlType.Color, title, defaultValue, ...more })

addPropertyControls(ExpandingBentoGrid, {
    tiles: {
        type: ControlType.Array,
        title: "Tiles",
        maxCount: 12,
        defaultValue: D.tiles,
        control: {
            type: ControlType.Object,
            controls: {
                size: { type: ControlType.Enum, title: "Size", options: ["small", "wide", "tall", "large"], optionTitles: ["Small", "Wide", "Tall", "Large"], defaultValue: "small", description: "Tiles may grow or shrink a step so the grid has no gaps." },
                fill: { type: ControlType.Enum, title: "Fill", options: ["image", "video", "color"], optionTitles: ["Image", "Video", "Color"], displaySegmentedControl: true, segmentedControlDirection: "vertical", defaultValue: "color" },
                image: { type: ControlType.ResponsiveImage, title: "Image", hidden: (p) => p.fill !== "image" },
                video: { type: ControlType.File, title: "Video", allowedFileTypes: ["mp4", "webm"], hidden: (p) => p.fill !== "video" },
                poster: { type: ControlType.ResponsiveImage, title: "Poster", description: "Shows while the video loads.", hidden: (p) => p.fill !== "video" },
                color: color("Color", "#C9DCCB", { hidden: (p) => p.fill !== "color" }),
                title: str("Title", "Title"),
                text: str("Short Text", "A few words"),
                details: str("Details", "What people see when the tile opens.", { displayTextArea: true, description: "Shows when the tile opens. A new line starts a new paragraph. Empty = the tile does not open." }),
                button: str("Button", "", { placeholder: "No button", hidden: (p) => !p.details }),
                link: { type: ControlType.Link, title: "Link", description: "For the button, or for the whole tile if it does not open." },
                newTab: bool("New Tab", false),
            },
        },
    },
    theme: { type: ControlType.Enum, title: "Theme", options: ["light", "dark", "auto", "custom"], optionTitles: ["Light", "Dark", "Auto", "Custom"], defaultValue: D.theme },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        hidden: (p) => p.theme !== "custom",
        controls: { card: color("Panel", D.colors.card), ink: color("Text", D.colors.ink), muted: color("Details", D.colors.muted) },
    },
    titleFont: { type: ControlType.Font, title: "Title Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, defaultValue: { variant: "Medium", fontSize: 20, lineHeight: "1.25em", letterSpacing: "-0.02em" } },
    textFont: { type: ControlType.Font, title: "Text Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, defaultValue: { variant: "Regular", fontSize: 16, lineHeight: "1.5em" } },
    layout: {
        type: ControlType.Object,
        title: "Grid",
        controls: {
            rowHeight: num("Row Height", 240, 120, 600), phoneRowHeight: num("Phone Row", 176, 100, 500, { description: "Row height on phones." }),
            phoneColumns: { type: ControlType.Enum, title: "Phone", options: [1, 2], optionTitles: ["1 Column", "2 Columns"], displaySegmentedControl: true, defaultValue: 2 },
            gap: num("Gap", 12, 0, 60), radius: num("Radius", 24, 0, 60), padding: num("Padding", 24, 8, 60),
        },
    },
    motion: {
        type: ControlType.Object,
        title: "Motion",
        controls: { animate: bool("Animate", true), speed: num("Speed", 0.6, 0.2, 2, { step: 0.1, unit: "s", hidden: (p) => !p.animate }), zoom: bool("Hover Zoom", true, { hidden: (p) => !p.animate }) },
    },
    closeLabel: str("Close Label", "Close", { description: "Read aloud by screen readers." }),
    onOpen: { type: ControlType.EventHandler, title: "On Open" },
    onClose: { type: ControlType.EventHandler, title: "On Close", description: "Created by [Cycloto](https://cycloto.com)" },
})
