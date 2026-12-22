// FAQ Help Center by Cycloto · https://cycloto.com
// @ts-nocheck
import * as React from "react"
import { useEffect, useId, useRef } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// ===== ENGINE START (same block as src/faq-help-center.js) =====
var EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
var THEMES = {
    light: {
        row: "#F5F5F7", card: "#FFFFFF", q: "#1D1D1F", a: "#6E6E73", line: "rgba(0,0,0,0.08)", ring: "rgba(0,0,0,0.06)", btn: "#1D1D1F", btnText: "#FFFFFF",
        mark: "rgba(255,204,0,0.4)", soft: "rgba(120,120,128,0.12)", shadow: "0 1px 2px rgba(0,0,0,0.04),0 12px 32px rgba(0,0,0,0.08)",
    },
    dark: {
        row: "#1C1C1E", card: "#2A2A2D", q: "#F5F5F7", a: "#A1A1A6", line: "rgba(255,255,255,0.1)", ring: "rgba(255,255,255,0.1)", btn: "#F5F5F7", btnText: "#1D1D1F",
        mark: "rgba(255,214,10,0.32)", soft: "rgba(120,120,128,0.28)", shadow: "0 1px 2px rgba(0,0,0,0.3),0 16px 40px rgba(0,0,0,0.4)",
    },
}
var CSS_TEXT = [
    ":host{display:block}",
    ":host([hidden]){display:none}",
    "*{box-sizing:border-box}",
    "[hidden]{display:none!important}",
    "button,input{font:inherit;color:inherit;border:0;margin:0;-webkit-tap-highlight-color:transparent}",
    "button{cursor:pointer;background:none;padding:0}",
    ":focus{outline:none}",
    "button:focus-visible,a:focus-visible{outline:2px solid var(--a);outline-offset:2px}",
    ".w{container-type:inline-size;width:100%;font-family:var(--ff);font-size:var(--as);line-height:1.5;color:var(--q);text-align:left}",
    // Search
    ".s{position:relative;display:flex;align-items:center;gap:12px;height:56px;padding:0 var(--p);border-radius:100px;background:var(--row);cursor:text;box-shadow:inset 0 0 0 1px transparent;transition:box-shadow .25s ease,background .25s ease}",
    ".s:focus-within{background:var(--card);box-shadow:inset 0 0 0 1.5px var(--a)}",
    ".s svg{flex:none;color:var(--a)}",
    "input{flex:1;min-width:0;height:100%;padding:0;background:none;-webkit-appearance:none;appearance:none;text-overflow:ellipsis}",
    "input::placeholder{color:var(--a);opacity:1}",
    "input::-webkit-search-cancel-button{display:none}",
    "@media (pointer:coarse){input{font-size:max(16px,var(--as))}}",
    ".n{flex:none;color:var(--a);font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".x{flex:none;display:grid;place-items:center;width:28px;height:28px;margin-right:-6px;border-radius:50%;background:var(--soft);position:relative}",
    ".x::after{content:'';position:absolute;inset:-8px}",
    ".x svg{color:var(--q)}",
    // Categories
    ".c{position:relative;display:flex;flex-wrap:wrap;gap:4px;margin-top:16px}",
    ".c .hl{position:absolute;left:0;top:0;height:36px;border-radius:100px;background:var(--b);pointer-events:none}",
    ".an .c .hl{transition:transform .4s " + EASE + ",width .4s " + EASE + "}",
    ".c button{position:relative;flex:none;height:36px;padding:0 16px;border-radius:100px;font-size:15px;font-weight:500;white-space:nowrap;color:var(--a);transition:color .25s ease,opacity .25s ease}",
    ".c button::after{content:'';position:absolute;inset:-4px 0}",
    ".c button[aria-pressed=true]{color:var(--bt)}",
    ".c button.z{opacity:.4}",
    "@media (hover:hover){.c button:hover{color:var(--q)}.c button[aria-pressed=true]:hover{color:var(--bt)}}",
    // Questions
    ".l{position:relative;overflow-anchor:none}",
    ".s+.l,.c+.l{margin-top:24px}",
    ".r{position:relative;background:var(--row);border-radius:0}",
    ".r.f{border-top-left-radius:var(--r);border-top-right-radius:var(--r)}",
    ".r.e{border-bottom-left-radius:var(--r);border-bottom-right-radius:var(--r)}",
    ".r.g{margin-top:var(--g)}",
    ".r::before{content:'';position:absolute;top:0;left:var(--p);right:var(--p);height:1px;background:var(--line)}",
    ".r.f::before{opacity:0}",
    ".r::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--ring),var(--sh);opacity:0;pointer-events:none}",
    ".r.o{z-index:1;background:var(--card)}",
    ".r.o::after{opacity:1}",
    ".an .r{transition:margin var(--sp) " + EASE + ",border-radius var(--sp) " + EASE + ",background-color var(--sp) ease}",
    ".an .r::before{transition:opacity .3s ease}",
    ".an .r::after{transition:opacity var(--sp) ease}",
    ".h{display:flex;align-items:center;gap:16px;width:100%;min-height:64px;padding:18px var(--p);text-align:left;border-radius:var(--r);font-size:var(--qs);line-height:1.4;font-weight:500;letter-spacing:-0.01em}",
    ".h:focus-visible{outline-offset:-4px}",
    ".t{flex:1;min-width:0;overflow-wrap:break-word}",
    ".i{flex:none;position:relative;width:28px;height:28px;border-radius:50%;background:var(--soft)}",
    ".i::before,.i::after{content:'';position:absolute;left:9px;top:13px;width:10px;height:2px;border-radius:2px;background:var(--q)}",
    ".i::after{transform:rotate(90deg)}",
    ".o .i::after{transform:rotate(0)}",
    ".o .i::before{transform:rotate(180deg)}",
    ".an .i::before,.an .i::after{transition:transform var(--sp) " + EASE + "}",
    ".a{display:grid;grid-template-rows:0fr}",
    ".o .a{grid-template-rows:1fr}",
    ".an .a{transition:grid-template-rows var(--sp) " + EASE + "}",
    ".ai{min-height:0;overflow:hidden}",
    ".ac{padding:0 calc(var(--p) + 44px) var(--p) var(--p);color:var(--a);line-height:var(--al);opacity:0;visibility:hidden}",
    ".ac ::slotted(*){max-width:68ch;overflow-wrap:break-word}",
    ".o .ac{opacity:1;visibility:visible}",
    ".an .ac{transform:translateY(-6px);transition:opacity .2s ease,transform var(--sp) " + EASE + ",visibility 0s var(--sp)}",
    ".an .o .ac{transform:none;transition:opacity .4s ease .1s,transform var(--sp) " + EASE + ",visibility 0s}",
    ".cp{position:relative;display:inline-flex;align-items:center;gap:6px;margin-top:16px;font-size:14px;font-weight:500;color:var(--a);border-radius:6px;transition:color .2s ease}",
    ".cp::after{content:'';position:absolute;inset:-12px -8px}",
    "@media (hover:hover){.cp:hover{color:var(--q)}}",
    ".cp.ok{color:var(--q)}",
    // Contact row, also shown when nothing matches
    ".k{display:flex;align-items:center;justify-content:space-between;gap:16px 24px;margin-top:24px;padding:0 var(--p)}",
    ".k b{display:block;font-weight:500;font-size:var(--qs);line-height:1.4;letter-spacing:-0.01em;overflow-wrap:anywhere}",
    ".k p{margin:4px 0 0;color:var(--a)}",
    ".kb{display:flex;flex:none;flex-wrap:wrap;gap:8px}",
    ".kb a,.kb button{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 20px;border-radius:100px;font-size:15px;font-weight:500;text-decoration:none;white-space:nowrap;background:var(--soft);color:var(--q);transition:transform .25s " + EASE + "}",
    ".kb a{background:var(--b);color:var(--bt)}",
    ".kb a:active,.kb button:active{transform:scale(.97)}",
    ".k.no{flex-direction:column;justify-content:center;text-align:center;padding:56px var(--p);border-radius:var(--r);background:var(--row)}",
    ".k.no .kb{justify-content:center;margin-top:8px}",
    ".v{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
    // Phones and narrow columns
    "@container (max-width:560px){.s{padding:0 18px;height:52px}.c{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:12px -4px 0;padding:4px;scroll-padding:0 40px}.c::-webkit-scrollbar{display:none}.c.more{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent)}.c .hl{top:4px}.s+.l,.c+.l{margin-top:16px}.h{padding:16px min(var(--p),20px)}.r::before{left:min(var(--p),20px);right:min(var(--p),20px)}.ac{padding:0 min(var(--p),20px) 20px}.k:not(.no){flex-direction:column;align-items:flex-start;padding:0 min(var(--p),20px)}}",
    ".nt,.nt *,.nt *::before,.nt *::after{transition:none!important}",
    "@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important}}",
].join("")

var svg = function (size, d) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"
}
var GLASS = svg(20, '<circle cx="9" cy="9" r="5.8"/><path d="m13.4 13.4 3.4 3.4"/>')
var CROSS = svg(14, '<path d="m5 5 10 10M15 5 5 15"/>')
var LINK = svg(16, '<path d="M8.5 11.5a3.2 3.2 0 0 0 4.6 0l2.6-2.6a3.2 3.2 0 0 0-4.6-4.6l-.9.9"/><path d="M11.5 8.5a3.2 3.2 0 0 0-4.6 0l-2.6 2.6a3.2 3.2 0 0 0 4.6 4.6l.9-.9"/>')
var TICK = svg(16, '<path d="m4 10.6 4 4 8-8.8"/>')
// Words that say nothing about the subject, so "how do I get a refund" finds "refund"
var FILLER = " a an the is are was be do does did how what when where why who which can could will would should i im my me we our you your it its this that to of for in on at by if and or with have has get there any "

function normChar(ch) {
    return ch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}
function norm(s) {
    return normChar(String(s || "")).replace(/['’]/g, "").replace(/\s+/g, " ").trim()
}
function words(s) {
    return norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}
function slug(s) {
    return words(s).join("-").slice(0, 80).replace(/-$/, "") || "question"
}
function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] })
}
function fill(t, v) {
    return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m })
}
function px(v) {
    return typeof v === "number" ? v + "px" : v || "inherit"
}
function media(q) {
    return window.matchMedia ? window.matchMedia(q) : { matches: false }
}
// How many letters are different, up to a limit (for typos)
function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1
    var prev = [], i, j
    for (j = 0; j <= b.length; j++) prev[j] = j
    for (i = 1; i <= a.length; i++) {
        var row = [i], best = i
        for (j = 1; j <= b.length; j++) {
            row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], (prev.old || prev)[j - 2] + 1)
            best = Math.min(best, row[j])
        }
        if (best > max) return max + 1
        row.old = prev
        prev = row
    }
    return prev[b.length]
}
// 3 = starts with it, 1.5 = nearly the same word, 0 = no
function wordScore(word, term) {
    if (word.indexOf(term) === 0) return 3
    if (term.length < 4) return 0
    // "refunds" also finds "refund"
    if (word.length >= 4 && term.indexOf(word) === 0 && term.length - word.length <= 3) return 2.5
    if (word[0] !== term[0]) return 0
    return distance(word, term, term.length > 7 ? 2 : 1) <= (term.length > 7 ? 2 : 1) ? 1.5 : 0
}

// host: the element on the page · root: where it is drawn · c: settings
// c.read() returns the questions: { q: text, nodes: [answer nodes] } or, when they are
// already direct children of the host, { qEl, aEl }, plus category, id and keywords.
// Returns { refresh, destroy }.
function mount(host, root, c, state) {
    var off = []
    var on = function (t, type, fn, opt) {
        t.addEventListener(type, fn, opt)
        off.push(function () { t.removeEventListener(type, fn, opt) })
    }
    var uid = "faq" + Math.random().toString(36).slice(2, 8)
    var moving = function () { return c.animate && !media("(prefers-reduced-motion: reduce)").matches }
    var animate = function (el, frames, ms, opt) {
        return moving() && el.animate ? el.animate(frames, Object.assign({ duration: ms, easing: EASE }, opt)) : null
    }
    var tell = function (name, detail) {
        host.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }))
    }

    root.innerHTML =
        "<style>" + CSS_TEXT + "</style>" +
        '<div class="w' + (c.animate ? " an" : "") + '">' +
        (c.search
            ? '<label class="s">' + GLASS + '<input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="' + esc(c.placeholder) + '" placeholder="' + esc(c.placeholder) + '"><span class="n" aria-hidden="true"></span>' +
              '<button type="button" class="x" hidden aria-label="' + esc(c.clearText || "Clear") + '">' + CROSS + "</button></label>"
            : "") +
        '<div class="c" role="group" aria-label="Categories" hidden></div>' +
        '<div class="l"></div>' +
        '<div class="k"><div><b></b><p></p></div><div class="kb">' +
        (c.contactButton ? "<a></a>" : "") + '<button type="button" class="cl">' + esc(c.clearText || "Clear") + "</button></div></div>" +
        '<div class="v" role="status"></div></div>'
    var $ = function (s) { return root.querySelector(s) }
    var w = $(".w"), input = $("input"), wipe = $(".x"), num = $(".n"), cats = $(".c"), list = $(".l"), help = $(".k"), live = $(".v")
    var contact = help.querySelector("a"), clearBtn = $(".cl")

    // Styles for the answers, which stay normal page content outside the shadow root
    var sheet = document.createElement("style")
    document.head.appendChild(sheet)

    // ---- Colours ----
    var darkMq = media("(prefers-color-scheme: dark)")
    var paint = function () {
        var t = THEMES[c.theme === "dark" || (c.theme === "auto" && darkMq.matches) ? "dark" : "light"]
        var o = c.colors || {}
        var v = {
            p: c.padding + "px", r: c.radius + "px", g: c.gap + "px", sp: Math.max(0, c.speed) + "s", ff: c.fontFamily || "inherit",
            qs: px(c.questionSize), as: px(c.answerSize), al: c.answerLine || 1.6,
            row: o.row || t.row, card: o.card || t.card, q: o.q || t.q, a: o.a || t.a, line: o.line || t.line, ring: t.ring,
            b: o.btn || t.btn, bt: o.btnText || t.btnText, soft: t.soft, sh: c.shadow ? t.shadow : "0 0 transparent",
        }
        for (var k in v) w.style.setProperty("--" + k, v[k])
        var A = '[data-cyc-faq="' + uid + '"]'
        sheet.textContent =
            "::highlight(" + uid + "){background-color:" + (o.mark || t.mark) + ";color:" + v.q + "}" +
            // Many site builders remove the space and bullets from normal text
            A + " p," + A + " ul," + A + " ol{margin:0 0 0.75em}" + A + " ul," + A + " ol{padding:0 0 0 1.25em}" + A + " ul{list-style:disc}" + A + " ol{list-style:decimal}" + A + " li{display:list-item;margin:0.25em 0}" +
            A + ">:first-child{margin-top:0}" + A + ">:last-child{margin-bottom:0}" +
            A + " a{color:" + v.q + "!important;text-decoration:underline;text-underline-offset:3px}" +
            A + " strong," + A + " b{color:" + v.q + ";font-weight:600!important}" +
            A + " img," + A + " video," + A + " iframe{max-width:100%;border-radius:12px}" +
            // Text coming from Framer keeps its bold, lists and links but takes the look set here
            A + " .framer-text{font-family:inherit!important;font-size:inherit!important;line-height:inherit!important;letter-spacing:inherit!important;color:inherit!important;text-align:inherit!important}"
    }
    paint()
    if (c.theme === "auto" && darkMq.addEventListener) on(darkMq, "change", paint)

    // ---- Questions ----
    var items = []
    var signature = null
    var made = [] // elements added to the page, removed again at the end
    var release = function () {
        made.forEach(function (n) { n.remove() })
        made = []
        items.forEach(function (it) {
            clearTimeout(it.timer)
            if (!it.own) return
            ;[it.qEl, it.aEl].forEach(function (n) {
                n.removeAttribute("slot")
                n.removeAttribute("data-cyc-faq")
                n.removeAttribute("hidden")
            })
        })
    }
    var slotted = function (tag, nodes) {
        var n = document.createElement(tag)
        nodes.forEach(function (x) { n.appendChild(typeof x === "string" ? document.createTextNode(x) : x.cloneNode(true)) })
        host.appendChild(n)
        made.push(n)
        return n
    }
    var refresh = function () {
        var found = c.read().filter(function (f) { return f.qEl || f.q })
        var sig = JSON.stringify(found.map(function (f) {
            return [f.q || f.qEl.textContent, f.category, f.id, f.aEl ? f.aEl.innerHTML : f.nodes.map(function (n) { return n.outerHTML || n.textContent }).join("")]
        }))
        if (sig === signature) return
        var first = signature === null || !items.length
        signature = sig
        release()
        var used = {}
        items = found.map(function (f, i) {
            var it = { own: !!f.qEl, category: (f.category || "").trim(), i: i, open: false }
            it.qEl = f.qEl || slotted("span", [f.q])
            it.aEl = f.aEl || slotted("div", f.nodes)
            it.text = it.qEl.textContent.replace(/\s+/g, " ").trim()
            it.id = f.id || slug(it.text)
            while (used[it.id]) it.id = it.id.replace(/(-\d+)?$/, "-" + ++used[it.id])
            used[it.id] = used[it.id] || 1
            it.qWords = words(it.text)
            it.aWords = words(textWithSpaces(it.aEl))
            it.kWords = words((f.keywords || "") + " " + it.category)
            it.qEl.slot = uid + "q" + i
            it.aEl.slot = uid + "a" + i
            it.aEl.setAttribute("data-cyc-faq", uid)
            it.aEl.setAttribute("hidden", "until-found")
            var el = document.createElement("div")
            el.className = "r"
            el.innerHTML =
                '<div role="heading" aria-level="' + (c.headingLevel || 3) + '"><button type="button" class="h" aria-expanded="false" aria-controls="' + uid + "-" + i + '"><span class="t"><slot name="' + uid + "q" + i + '"></slot></span><span class="i"></span></button></div>' +
                '<div class="a" id="' + uid + "-" + i + '"><div class="ai"><div class="ac"><slot name="' + uid + "a" + i + '"></slot>' +
                (c.copyText ? '<button type="button" class="cp">' + LINK + "<span>" + esc(c.copyText) + "</span></button>" : "") + "</div></div></div>"
            it.el = el
            it.btn = el.querySelector(".h")
            if (c.questionFont) Object.assign(it.btn.style, c.questionFont)
            it.btn._it = it
            it.btn.addEventListener("click", function () { toggle(it) })
            var cp = el.querySelector(".cp")
            if (cp) cp.addEventListener("click", function () { copy(it, cp) })
            // Found with the browser's own "find on page"
            it.aEl.addEventListener("beforematch", it.match = function () { set(it, true, true) })
            return it
        })
        list.textContent = ""
        items.forEach(function (it) { list.appendChild(it.el) })
        if (first && !state.open) state.open = items[c.open - 1] ? [items[c.open - 1].id] : []
        buildCats()
        still(function () {
            items.forEach(function (it) { if (state.open.indexOf(it.id) !== -1) mark(it, true) })
            apply(true)
        })
        if (pending) fromLink(pending)
    }
    // "<p>One</p><p>Two</p>" is two words, not one
    var textWithSpaces = function (el) {
        var out = [], tw = document.createTreeWalker(el, 4), n
        while ((n = tw.nextNode())) out.push(n.nodeValue)
        return out.join(" ")
    }
    var still = function (fn) {
        w.classList.add("nt")
        fn()
        void w.offsetWidth
        w.classList.remove("nt")
    }

    // ---- Open and close ----
    var mark = function (it, open) {
        clearTimeout(it.timer)
        it.open = open
        it.el.classList.toggle("o", open)
        it.btn.setAttribute("aria-expanded", open ? "true" : "false")
        if (open) it.aEl.removeAttribute("hidden")
        else it.timer = setTimeout(function () { it.aEl.setAttribute("hidden", "until-found") }, moving() ? c.speed * 1000 + 50 : 0)
    }
    var remember = function () {
        state.open = items.filter(function (it) { return it.open }).map(function (it) { return it.id })
    }
    // Which rows start and end a joined block
    var shown = []
    var edges = function () {
        shown.forEach(function (it, i) {
            var top = it.open || !i || shown[i - 1].open
            it.el.classList.toggle("f", top)
            it.el.classList.toggle("g", top && i > 0)
            it.el.classList.toggle("e", it.open || i === shown.length - 1 || shown[i + 1].open)
        })
    }
    var set = function (it, open, instant) {
        var closed = []
        var run = function () {
            if (open && !c.multiple) items.forEach(function (o) { if (o !== it && o.open) { mark(o, false); closed.push(o) } })
            mark(it, open)
            edges()
        }
        var above = open && !c.multiple && !instant ? shown.filter(function (o) { return o.open && shown.indexOf(o) < shown.indexOf(it) }) : []
        var lost = above.reduce(function (n, o) { return n + o.el.querySelector(".a").offsetHeight + c.gap }, 0)
        var top = it.btn.getBoundingClientRect().top
        if (instant) still(run)
        else run()
        // An open answer above would close and pull this question off the screen: hold it in place
        if (lost && top - lost < c.scrollOffset) hold(it, top)
        remember()
        auto = null
        if (open) tell("faq-open", { question: it.text, id: it.id })
    }
    var holding = 0
    var hold = function (it, top) {
        var me = ++holding, until = performance.now() + (moving() ? c.speed * 1000 + 60 : 0)
        var step = function (now) {
            if (me !== holding) return
            var d = it.btn.getBoundingClientRect().top - top
            if (Math.abs(d) > 0.5) window.scrollBy({ top: d, behavior: "instant" })
            if (now < until) requestAnimationFrame(step)
        }
        step(performance.now())
    }
    ;["wheel", "touchstart", "keydown"].forEach(function (t) { on(window, t, function () { holding++ }, { passive: true }) })
    var toggle = function (it) { set(it, !it.open) }

    on(list, "keydown", function (e) {
        var it = e.target._it
        if (!it) return
        var i = shown.indexOf(it), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: shown.length - 1 }[e.key]
        if (to == null) return
        e.preventDefault()
        if (to < 0 && input) input.focus()
        else if (shown[to]) shown[to].btn.focus()
    })

    // ---- Search ----
    var score = function (it, terms) {
        var hits = 0, total = 0
        terms.forEach(function (t) {
            var best = 0
            it.qWords.forEach(function (x) { best = Math.max(best, wordScore(x, t) * 3) })
            it.kWords.forEach(function (x) { best = Math.max(best, wordScore(x, t) * 2) })
            it.aWords.forEach(function (x) { best = Math.max(best, wordScore(x, t)) })
            if (best) hits++
            total += best
        })
        return { hits: hits, total: total }
    }
    var termsOf = function (q) {
        var all = words(q), good = all.filter(function (x) { return FILLER.indexOf(" " + x + " ") === -1 })
        return good.length ? good : all
    }
    var search = function (terms) {
        if (!terms.length) return items.slice()
        var rows = items.map(function (it) { return { it: it, s: score(it, terms) } })
        var most = rows.reduce(function (n, r) { return Math.max(n, r.s.hits) }, 0)
        if (most < terms.length / 2) return []
        return rows.filter(function (r) { return r.s.hits === most }).sort(function (a, b) { return b.s.total - a.s.total || a.it.i - b.it.i }).map(function (r) { return r.it })
    }
    var marks = window.CSS && CSS.highlights && window.Highlight
    var highlight = function (terms) {
        if (!marks) return
        CSS.highlights.delete(uid)
        if (!terms.length) return
        var ranges = []
        shown.forEach(function (it) {
            ;[it.qEl, it.aEl].forEach(function (el) {
                var tw = document.createTreeWalker(el, 4), n
                while ((n = tw.nextNode())) {
                    var re = /[\p{L}\p{N}'’]+/gu, m
                    while ((m = re.exec(n.nodeValue))) {
                        var word = norm(m[0])
                        var term = terms.find(function (t) { return wordScore(word, t) })
                        if (!term) continue
                        var r = document.createRange()
                        r.setStart(n, m.index)
                        // Only the typed part of a longer word
                        r.setEnd(n, m.index + (word.indexOf(term) === 0 && word.length === m[0].length ? term.length : m[0].length))
                        ranges.push(r)
                    }
                }
            })
        })
        if (ranges.length) CSS.highlights.set(uid, new (Function.prototype.bind.apply(Highlight, [null].concat(ranges)))())
    }

    // ---- Draw ----
    var auto = null // the answer the search opened, with what was open before
    var apply = function (instant) {
        var terms = termsOf(state.q || "")
        var found = search(terms)
        cats.querySelectorAll("button").forEach(function (b) {
            b.classList.toggle("z", b._cat !== "" && !found.some(function (it) { return it.category === b._cat }))
        })
        if (state.cat) found = found.filter(function (it) { return it.category === state.cat })
        var move = !instant && moving()
        var before = new Map(), h0 = move ? list.offsetHeight : 0
        if (move) shown.forEach(function (it) { before.set(it, it.el.offsetTop) })

        w.classList.add("nt")
        shown = found
        var rest = items.filter(function (it) { return found.indexOf(it) === -1 })
        var order = found.concat(rest)
        order.forEach(function (it, i) {
            it.el.hidden = i >= found.length
            if (list.children[i] !== it.el) list.insertBefore(it.el, list.children[i] || null)
        })
        // The best answer opens while searching; clearing the search puts things back
        if (terms.length && c.openBest && (state.q || "").trim().length > 1) {
            if (!auto) auto = { before: state.open }
            items.forEach(function (it) { mark(it, it === found[0]) })
        } else if (auto) {
            items.forEach(function (it) { mark(it, auto.before.indexOf(it.id) !== -1) })
            auto = null
        }
        edges()
        var none = !found.length
        help.hidden = !none && !c.contact
        help.classList.toggle("no", none)
        help.style.marginTop = none && !c.search && cats.hidden ? "0" : ""
        help.querySelector("b").textContent = none && terms.length ? fill(c.emptyTitle, { query: state.q.trim() }) : c.contactTitle
        help.querySelector("p").textContent = c.contactText
        help.querySelector("p").hidden = !c.contactText
        clearBtn.hidden = !none || !items.length
        if (contact) {
            contact.textContent = c.contactButton
            contact.setAttribute("href", fill(c.contactLink, { query: encodeURIComponent((state.q || "").trim()) }) || "#")
            if (c.contactNewTab) { contact.target = "_blank"; contact.rel = "noopener" }
        }
        var text = terms.length ? (found.length === 1 ? c.countOneText : fill(c.countText, { count: found.length })) : ""
        if (num) num.textContent = text
        if (wipe) wipe.hidden = !state.q
        live.textContent = text
        highlight(terms)
        void w.offsetWidth
        w.classList.remove("nt")

        if (move) {
            shown.forEach(function (it) {
                var from = before.get(it), to = it.el.offsetTop
                if (from == null) animate(it.el, [{ opacity: 0 }, { opacity: 1 }], 350, { easing: "ease" })
                else if (from !== to) animate(it.el, [{ transform: "translateY(" + (from - to) + "px)" }, { transform: "none" }], 450)
            })
            var h1 = list.offsetHeight
            if (h0 !== h1 && !none) animate(list, [{ height: h0 + "px" }, { height: h1 + "px" }], 450)
            if (none) animate(help, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 400)
        }
    }
    var told = 0
    var typed = function () {
        state.q = input.value
        // A search looks everywhere, not only in the chosen category
        if (state.cat && state.q) pick("", true)
        apply()
        clearTimeout(told)
        if (state.q.trim()) told = setTimeout(function () { tell("faq-search", { query: state.q.trim(), count: shown.length }) }, 900)
    }
    var clearAll = function () {
        state.q = ""
        if (input) input.value = ""
        pick("", true)
        apply()
        if (input) input.focus({ preventScroll: true })
    }
    var wait = 0
    if (input) {
        input.value = state.q || ""
        input.addEventListener("input", function () {
            wipe.hidden = !input.value
            clearTimeout(wait)
            wait = setTimeout(typed, input.value ? 140 : 0)
        })
        input.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && input.value) {
                e.preventDefault()
                clearAll()
            } else if ((e.key === "ArrowDown" || e.key === "Enter") && shown[0]) {
                e.preventDefault()
                shown[0].btn.focus()
            }
        })
        wipe.addEventListener("click", clearAll)
    }
    clearBtn.addEventListener("click", clearAll)

    // ---- Categories ----
    var glide = function (jump) {
        var b = Array.prototype.find.call(cats.querySelectorAll("button"), function (x) { return x._cat === (state.cat || "") })
        var hl = cats.querySelector(".hl")
        if (!b || !hl) return
        if (jump) hl.style.transition = "none"
        hl.style.width = b.offsetWidth + "px"
        hl.style.transform = "translate(" + b.offsetLeft + "px," + (b.offsetTop - hl.offsetTop) + "px)"
        if (jump) { void hl.offsetWidth; hl.style.transition = "" }
        cats.classList.toggle("more", cats.scrollLeft + cats.clientWidth < cats.scrollWidth - 8)
        if (!jump && cats.scrollWidth > cats.clientWidth) cats.scrollTo({ left: b.offsetLeft - 40, behavior: moving() ? "smooth" : "auto" })
    }
    var pick = function (cat, quiet) {
        state.cat = cat
        cats.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b._cat === cat ? "true" : "false") })
        glide()
        if (!quiet) apply()
    }
    var buildCats = function () {
        var names = []
        items.forEach(function (it) { if (it.category && names.indexOf(it.category) === -1) names.push(it.category) })
        if (state.cat && names.indexOf(state.cat) === -1) state.cat = ""
        cats.hidden = !c.categories || names.length < 2
        cats.innerHTML = '<span class="hl"></span>'
        ;[""].concat(names).forEach(function (n) {
            var b = document.createElement("button")
            b.type = "button"
            b._cat = n
            b.textContent = n || c.allLabel
            b.setAttribute("aria-pressed", n === (state.cat || "") ? "true" : "false")
            b.addEventListener("click", function () { pick(n) })
            cats.appendChild(b)
        })
        glide(true)
    }
    on(cats, "scroll", function () { cats.classList.toggle("more", cats.scrollLeft + cats.clientWidth < cats.scrollWidth - 8) }, { passive: true })
    if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { glide(true) })
        ro.observe(cats)
        off.push(function () { ro.disconnect() })
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { glide(true) })

    // ---- A link to every answer ----
    var copy = function (it, btn) {
        var url = location.href.split("#")[0] + "#" + encodeURIComponent(it.id)
        var done = function () {
            btn.classList.add("ok")
            btn.innerHTML = TICK + "<span>" + esc(c.copiedText) + "</span>"
            live.textContent = c.copiedText
            clearTimeout(btn._t)
            btn._t = setTimeout(function () {
                btn.classList.remove("ok")
                btn.innerHTML = LINK + "<span>" + esc(c.copyText) + "</span>"
            }, 1800)
        }
        var old = function () {
            var t = document.createElement("textarea")
            t.value = url
            t.style.cssText = "position:fixed;opacity:0"
            document.body.appendChild(t)
            t.select()
            var ok = false
            try { ok = document.execCommand("copy") } catch (e) {}
            t.remove()
            btn.focus({ preventScroll: true })
            if (ok) done()
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, old)
        else old()
    }
    var pending = null
    var idIn = function (hash) {
        try { return decodeURIComponent(String(hash || "").replace(/^#/, "")) } catch (e) { return "" }
    }
    var fromLink = function (id, smooth) {
        var it = items.find(function (x) { return x.id === id })
        if (!it) return false
        pending = null
        if (state.q || state.cat) {
            state.q = ""
            if (input) input.value = ""
            pick("", true)
            apply(true)
        }
        set(it, true, true)
        var go = function (how) {
            window.scrollTo({ top: Math.max(0, it.el.getBoundingClientRect().top + window.scrollY - c.scrollOffset), behavior: how })
        }
        requestAnimationFrame(function () { go(smooth && moving() ? "smooth" : "instant") })
        // Images above may still be loading and push the answer down
        if (!smooth && document.readyState !== "complete") on(window, "load", function () { go("instant") }, { once: true })
        return true
    }
    if (!c.preview) {
        pending = idIn(location.hash) || null
        on(window, "hashchange", function () { fromLink(idIn(location.hash), true) })
        // Links to an answer from anywhere on the same page
        on(document, "click", function (e) {
            var a = e.target.closest && e.target.closest("a[href*='#']")
            if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || a.pathname !== location.pathname || a.host !== location.host) return
            if (fromLink(idIn(a.hash), true)) {
                e.preventDefault()
                history.replaceState(history.state, "", a.hash)
            }
        })
    }

    refresh()
    return {
        refresh: refresh,
        destroy: function () {
            holding++
            clearTimeout(wait)
            clearTimeout(told)
            off.forEach(function (f) { f() })
            items.forEach(function (it) { it.aEl.removeEventListener("beforematch", it.match) })
            release()
            if (marks) CSS.highlights.delete(uid)
            sheet.remove()
            root.textContent = ""
        },
    }
}

// A CMS list somewhere else on the page: read it, hide it, and follow its changes
function pageSource(sel, parts, changed) {
    var HIDE = "data-cyc-faq-source"
    var style = document.createElement("style")
    style.textContent = "[" + HIDE + "]{display:none!important}"
    document.head.appendChild(style)
    var all = function () {
        try { return Array.prototype.slice.call(document.querySelectorAll(sel)) } catch (e) { return [] }
    }
    var one = function (el, s) {
        try { return s ? el.querySelector(s) : null } catch (e) { return null }
    }
    var textOf = function (el) { return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "" }
    // CMS editors often leave empty lines behind
    var filled = function (n) {
        return (n.textContent || "").trim() || (n.nodeType === 1 && (n.matches("img,video,iframe,hr") || n.querySelector("img,video,iframe,svg,input")))
    }
    var timer = 0
    var mo = new MutationObserver(function () {
        clearTimeout(timer)
        timer = setTimeout(changed, 120)
    })
    mo.observe(document.body, { childList: true, subtree: true, characterData: true })
    return {
        read: function () {
            var els = all()
            if (els.length) {
                // Hide the whole list, not just its items, so it leaves no empty space
                var box = els[0].parentElement
                while (box && !els.every(function (e) { return box.contains(e) })) box = box.parentElement
                if (!box || box === document.body || box.querySelector("[data-cyc-faq-host]")) els.forEach(function (e) { e.setAttribute(HIDE, "") })
                else box.setAttribute(HIDE, "")
            }
            return els.map(function (el) {
                var a = one(el, parts.a)
                return { q: textOf(one(el, parts.q)), nodes: a ? Array.prototype.filter.call(a.childNodes, filled) : [], category: textOf(one(el, parts.c)), id: el.getAttribute("data-id") || "" }
            })
        },
        stop: function () {
            clearTimeout(timer)
            mo.disconnect()
            style.remove()
            document.querySelectorAll("[" + HIDE + "]").forEach(function (e) { e.removeAttribute(HIDE) })
        },
    }
}
// ===== ENGINE END =====

const layer = (name) => '[data-framer-name="' + String(name || "").replace(/["\\]/g, "\\$&") + '"]'

// **bold**, [text](link), and lines that start with "- " become a list
const inline = (text) =>
    String(text)
        .split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)\s]+\))/g)
        .map((part, i) => {
            const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
            if (link) return /^\s*javascript:/i.test(link[2]) ? link[1] : <a key={i} href={link[2]}>{link[1]}</a>
            return /^\*\*.+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part
        })
const paragraphs = (text) => {
    const out = []
    String(text || "").split(/\n+/).forEach((line) => {
        const t = line.trim()
        if (!t) return
        const last = out[out.length - 1]
        if (/^[-•] /.test(t)) {
            if (Array.isArray(last)) last.push(t.slice(2))
            else out.push([t.slice(2)])
        } else out.push(t)
    })
    return out.map((b, i) => (Array.isArray(b) ? <ul key={i}>{b.map((l, j) => <li key={j}>{inline(l)}</li>)}</ul> : <p key={i}>{inline(b)}</p>))
}

/**
 * FAQ Help Center
 *
 * @framerDisableUnlink
 * @framerIntrinsicWidth 760
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function FAQHelpCenter(props) {
    const { source, items, cms, show, opening, theme, colors, questionFont, answerFont, layout, contact, text, scrollOffset, canvas, animate, style } = props
    const ref = useRef(null)
    const state = useRef({ q: "", cat: "" })
    const uid = "cyc" + useId().replace(/[^a-zA-Z0-9]/g, "")
    const still = RenderTarget.current() === RenderTarget.canvas || RenderTarget.current() === RenderTarget.export
    // The canvas shows the typed questions as a sample; the live page reads the CMS list
    const fromCMS = source === "cms" && !still
    const rows = fromCMS ? [] : (items || []).filter((it) => it && it.question)
    const openAt = opening.first ? 1 : 0

    const settings = JSON.stringify([source, items, cms, show, opening, theme, colors, questionFont, answerFont, layout, contact, text, scrollOffset, still && canvas, animate, still])
    useEffect(() => {
        const host = ref.current
        if (!host) return
        const root = host.shadowRoot || host.attachShadow({ mode: "open" })
        host.setAttribute("data-cyc-faq-host", "")
        let ui = null
        const page = fromCMS ? pageSource(layer(cms.item), { q: layer(cms.question), a: layer(cms.answer), c: cms.category ? layer(cms.category) : "" }, () => ui && ui.refresh()) : null
        const read = () => {
            const q = Array.from(host.querySelectorAll(":scope > [data-q]"))
            const a = Array.from(host.querySelectorAll(":scope > [data-a]"))
            return rows.map((it, i) => ({ qEl: q[i], aEl: a[i], category: it.category, keywords: it.keywords, id: it.link ? slug(it.link) : "" }))
        }
        ui = mount(
            host,
            root,
            {
                read: page ? page.read : read,
                open: openAt,
                padding: layout.padding, radius: layout.radius, gap: layout.gap, speed: layout.speed, shadow: layout.shadow,
                questionFont, questionSize: questionFont?.fontSize || 17, answerSize: "inherit", answerLine: answerFont?.lineHeight, fontFamily: "inherit",
                headingLevel: 3, scrollOffset,
                search: show.search, categories: show.categories, contact: show.contact, multiple: opening.multiple, openBest: opening.best,
                placeholder: text.placeholder, allLabel: text.all, countText: text.count, countOneText: text.countOne,
                copyText: show.copy ? text.copy : "", copiedText: text.copied, emptyTitle: text.empty, clearText: text.clear,
                contactTitle: contact.title, contactText: contact.text, contactButton: contact.link || still ? contact.button : "",
                contactLink: String(contact.link || "").replace(/%7Bquery%7D/gi, "{query}"), contactNewTab: contact.newTab,
                theme: theme === "custom" ? "light" : theme,
                colors: theme === "custom" ? colors : {},
                animate: animate && !still,
                preview: still,
            },
            still ? { q: canvas.search || "", cat: "" } : state.current
        )
        return () => {
            ui.destroy()
            if (page) page.stop()
        }
    }, [settings])

    // How the questions look in the first moment, before the script runs
    const pre = "#" + uid + ":not([data-cyc-faq-host])"
    const c = theme === "custom" ? colors : THEMES[theme === "dark" ? "dark" : "light"]
    const top = (show.search ? 80 : 0) + (show.categories && rows.some((r) => r.category) ? 52 : 0)
    const css =
        `${pre}{padding-top:${top}px;color:${c.q}}${pre}>[data-q]{box-sizing:border-box;padding:18px ${layout.padding}px;min-height:64px;background:${c.row}}${pre}>[data-a]{display:none}` +
        (openAt ? `${pre}>[data-a="0"]{display:block;padding:0 ${layout.padding}px ${layout.padding}px;color:${c.a}}` : "") +
        `#${uid}>[data-q]{margin:0;font:inherit;letter-spacing:inherit}` +
        (fromCMS ? `${layer(cms.item)}{display:none!important}` : "")

    return (
        <div ref={ref} id={uid} style={{ ...answerFont, textAlign: "left", ...style, position: "relative", width: "100%" }}>
            <style dangerouslySetInnerHTML={{ __html: css.replace(/</g, "") }} />
            {rows.map((it, i) => [
                <h3 key={"q" + i} data-q={i}>{it.question}</h3>,
                <div key={"a" + i} data-a={i}>{paragraphs(it.answer)}</div>,
            ])}
        </div>
    )
}

FAQHelpCenter.displayName = "FAQ Help Center"

const D = {
    source: "typed",
    items: [
        { question: "Can I get a refund?", answer: "Yes. If it’s not right for you, ask within 30 days of your purchase and we’ll refund the full amount.\nThe money goes back to the card you paid with, usually within five working days.", category: "Billing", keywords: "money back, return", link: "refunds" },
        { question: "How do I cancel my plan?", answer: "Open **Settings → Plan** and choose **Cancel plan**. You keep access until the end of the month you paid for.", category: "Billing", keywords: "stop subscription", link: "" },
        { question: "How long does delivery take?", answer: "Orders leave our studio within one working day. After that:\n- Europe: 2 to 4 days\n- North America: 4 to 6 days\n- Everywhere else: 6 to 10 days", category: "Shipping", keywords: "arrive, parcel, package", link: "" },
        { question: "How do I track my order?", answer: "We email a tracking link as soon as your order ships. You can also find it under **Orders** in your account.", category: "Shipping", keywords: "where is my package", link: "" },
        { question: "I forgot my password. What now?", answer: "Choose **Forgot password** on the sign-in page and we’ll email you a link to set a new one. It works for one hour.", category: "Account", keywords: "login, reset", link: "" },
        { question: "Can I share my account with my team?", answer: "Yes. Invite up to five people from **Settings → Team**. Everyone gets their own sign-in, and you choose what they can change.", category: "Account", keywords: "users, members, invite", link: "" },
    ],
    cms: { item: "FAQ Item", question: "Question", answer: "Answer", category: "Category" },
    show: { search: true, categories: true, copy: true, contact: true },
    opening: { first: true, multiple: false, best: true },
    theme: "light",
    colors: { row: "#F5F5F7", card: "#FFFFFF", q: "#1D1D1F", a: "#6E6E73", line: "rgba(0, 0, 0, 0.08)", btn: "#1D1D1F", btnText: "#FFFFFF", mark: "rgba(255, 204, 0, 0.4)" },
    questionFont: { fontSize: 17, lineHeight: "1.4em", letterSpacing: "-0.01em" },
    answerFont: { fontSize: 16, lineHeight: "1.6em" },
    layout: { padding: 24, radius: 20, gap: 12, speed: 0.5, shadow: true },
    contact: { title: "Still need help?", text: "Send us a message and we’ll get back to you.", button: "Contact us", link: "", newTab: false },
    text: { placeholder: "Search for an answer", all: "All", count: "{count} answers", countOne: "1 answer", copy: "Copy link", copied: "Link copied", empty: "No answer for “{query}”", clear: "Clear search" },
    scrollOffset: 100,
    canvas: { search: "" },
    animate: true,
}
FAQHelpCenter.defaultProps = D

const str = (title, defaultValue, more) => ({ type: ControlType.String, title, defaultValue, ...more })
const bool = (title, defaultValue, more) => ({ type: ControlType.Boolean, title, defaultValue, ...more })
const num = (title, defaultValue, min, max, more) => ({ type: ControlType.Number, title, defaultValue, min, max, displayStepper: true, ...more })
const color = (title, defaultValue) => ({ type: ControlType.Color, title, defaultValue })

addPropertyControls(FAQHelpCenter, {
    source: { type: ControlType.Enum, title: "Questions", options: ["typed", "cms"], optionTitles: ["Typed", "CMS"], displaySegmentedControl: true, defaultValue: D.source },
    items: {
        type: ControlType.Array,
        title: "Items",
        maxCount: 100,
        defaultValue: D.items,
        hidden: (p) => p.source === "cms",
        control: {
            type: ControlType.Object,
            controls: {
                question: str("Question", "What would you like to know?"),
                answer: str("Answer", "Write the answer here.", { displayTextArea: true, description: "**bold**, [text](link), and “- ” at the start of a line for a list." }),
                category: str("Category", "", { placeholder: "None" }),
                keywords: str("Keywords", "", { placeholder: "money back, return", description: "Other words people may search for." }),
                link: str("Link Name", "", { placeholder: "Automatic", description: "yoursite.com/help#refunds" }),
            },
        },
    },
    cms: {
        type: ControlType.Object,
        title: "CMS Layers",
        hidden: (p) => p.source !== "cms",
        description: "Put a Collection List on this page and name its layers like this. The list is hidden on the live site.",
        controls: {
            item: str("Item", D.cms.item),
            question: str("Question", D.cms.question),
            answer: str("Answer", D.cms.answer),
            category: str("Category", D.cms.category, { placeholder: "None" }),
        },
    },
    show: {
        type: ControlType.Object,
        title: "Show",
        controls: { search: bool("Search", true), categories: bool("Categories", true), copy: bool("Copy Link", true), contact: bool("Contact Row", true) },
    },
    opening: {
        type: ControlType.Object,
        title: "Opening",
        controls: {
            first: bool("First Open", true),
            multiple: { type: ControlType.Boolean, title: "At Once", defaultValue: false, enabledTitle: "Several", disabledTitle: "One" },
            best: bool("Best Match", true, { description: "Opens the best answer while searching." }),
        },
    },
    contact: {
        type: ControlType.Object,
        title: "Contact",
        controls: {
            title: str("Title", D.contact.title),
            text: str("Text", D.contact.text, { displayTextArea: true }),
            button: str("Button", D.contact.button, { placeholder: "No button", description: "Shows on the live site once it has a link." }),
            link: { type: ControlType.Link, title: "Link" },
            newTab: bool("New Tab", false, { description: "Also shown when a search finds nothing." }),
        },
    },
    theme: { type: ControlType.Enum, title: "Theme", options: ["light", "dark", "auto", "custom"], optionTitles: ["Light", "Dark", "Auto", "Custom"], defaultValue: D.theme },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        hidden: (p) => p.theme !== "custom",
        controls: {
            row: color("Rows", D.colors.row),
            card: color("Open Card", D.colors.card),
            q: color("Question", D.colors.q),
            a: color("Answer", D.colors.a),
            line: color("Lines", D.colors.line),
            btn: color("Button", D.colors.btn),
            btnText: color("Button Text", D.colors.btnText),
            mark: color("Highlight", D.colors.mark),
        },
    },
    questionFont: { type: ControlType.Font, title: "Question Font", controls: "extended", defaultFontType: "sans-serif", defaultValue: { variant: "Medium", fontSize: 17, lineHeight: "1.4em", letterSpacing: "-0.01em" } },
    answerFont: { type: ControlType.Font, title: "Answer Font", controls: "extended", defaultFontType: "sans-serif", defaultValue: { variant: "Regular", fontSize: 16, lineHeight: "1.6em" } },
    layout: {
        type: ControlType.Object,
        title: "Card",
        controls: { padding: num("Padding", 24, 12, 48), radius: num("Radius", 20, 0, 40), gap: num("Gap", 12, 0, 40), speed: num("Speed", 0.5, 0.1, 1.5, { step: 0.05, unit: "s" }), shadow: bool("Shadow", true) },
    },
    text: {
        type: ControlType.Object,
        title: "Text",
        controls: {
            placeholder: str("Search", D.text.placeholder),
            all: str("All", D.text.all),
            count: str("Results", D.text.count, { description: "{count} is replaced." }),
            countOne: str("One Result", D.text.countOne),
            copy: str("Copy Link", D.text.copy),
            copied: str("Copied", D.text.copied),
            empty: str("No Results", D.text.empty, { description: "{query} is replaced." }),
            clear: str("Clear", D.text.clear),
        },
    },
    scrollOffset: num("Link Offset", 100, 0, 300, { description: "Free space above an answer opened from a link. Use the height of your navbar." }),
    canvas: { type: ControlType.Object, title: "Canvas Preview", controls: { search: str("Search", "", { placeholder: "refund", description: "Only for the canvas: see how a search looks." }) } },
    animate: bool("Animate", true, { description: "Created by [Cycloto](https://cycloto.com)" }),
})
