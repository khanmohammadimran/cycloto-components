/*!
 * FAQ Help Center — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * An FAQ that helps people find the answer. Questions sit together as one smooth
 * block; the one you open separates into its own floating card. Visitors can
 * search in their own words (small typos are fine), the best answer opens and
 * the words they typed are highlighted. Every answer has its own link: send it
 * and the page opens with that question already open. Categories are built from
 * your questions, and when nothing matches visitors see your contact button
 * instead of a dead end.
 * Write the questions as normal HTML, or point "source" at a CMS list from
 * Webflow, WordPress, Shopify, Squarespace or Framer. The questions stay normal
 * page content that Google can read. No libraries needed.
 *
 * Keyboard: Tab, Enter, Space, arrow keys, Home, End. Escape clears the search.
 * Events: "faq-open" (detail: question, id) and "faq-search" (detail: query, count).
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("faq-help-center")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "open": 1, // question that starts open (0 = none)
        "padding": 24, // px space inside each row
        "radius": 20, // px rounded corners
        "gap": 12, // px space around the open card
        "question-size": 17, // px size of the questions
        "answer-size": 16, // px size of the answers
        "speed": 0.5, // seconds the card takes to separate
        "scroll-offset": 100, // px kept free above an answer opened from a link (height of a sticky navbar)
        "heading-level": 3, // heading level of the questions for screen readers
    }
    var STR = {
        "source": "", // empty = the questions inside the tag. Or a CSS selector of each item in a CMS list elsewhere on the page, e.g. ".faq-item". That list is then hidden
        "source-question": "[data-question]", // where the question is inside each CMS item
        "source-answer": "[data-answer]", // where the answer is
        "source-category": "[data-category]", // where the category is (optional)
        "placeholder": "Search for an answer",
        "all-label": "All", // first category
        "count-text": "{count} answers", // shown while searching
        "count-one-text": "1 answer",
        "copy-text": "Copy link", // under every open answer. Empty = no button
        "copied-text": "Link copied",
        "contact-title": "Still need help?",
        "contact-text": "Send us a message and we’ll get back to you.",
        "contact-button": "Contact us", // empty = no button
        "contact-link": "/contact", // a page, or mailto:you@site.com. {query} is replaced with what the visitor searched for
        "empty-title": "No answer for “{query}”", // when nothing matches
        "clear-text": "Clear search",
        "theme": "light", // light, dark or auto (follows the visitor's device)
        "row-color": "", // colours are optional: empty = the theme's own colour
        "open-color": "", // the open card
        "question-color": "",
        "answer-color": "",
        "line-color": "", // thin lines between the rows
        "button-color": "", // contact button and selected category
        "button-text-color": "",
        "highlight-color": "", // behind the words that match the search
        "font-family": "inherit",
    }
    var BOOL = {
        "search": true, // show the search field
        "categories": true, // show the category buttons
        "multiple": false, // several answers can be open at once
        "open-best": true, // open the best answer while searching
        "contact": true, // show the contact row under the questions (it always shows when nothing matches)
        "shadow": true, // soft shadow under the open card
        "animate": true,
    }

    // ===== ENGINE START (the Framer version uses this same block) =====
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

    var ALL = Object.assign({}, NUM, STR, BOOL)

    class FaqHelpCenter extends HTMLElement {
        static get observedAttributes() { return Object.keys(ALL) }
        connectedCallback() {
            this._state = this._state || { q: "", cat: "" }
            if (!this.shadowRoot) this.attachShadow({ mode: "open" })
            var self = this
            // The questions inside the tag may still be loading
            if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this._go = function () { self._start() }, { once: true })
            else this._start()
        }
        disconnectedCallback() {
            document.removeEventListener("DOMContentLoaded", this._go)
            this._stop()
        }
        attributeChangedCallback(name, a, b) {
            if (!this._ui || a === b) return
            if (name === "open") this._state.open = null
            this._stop()
            this._start()
        }
        _stop() {
            if (this._mo) this._mo.disconnect()
            if (this._ui) this._ui.destroy()
            if (this._src) this._src.stop()
            this._mo = this._ui = this._src = null
        }
        _start() {
            if (!this.isConnected || this._ui) return
            var self = this
            var n = function (k) { var v = parseFloat(self.getAttribute(k)); return isNaN(v) ? NUM[k] : v }
            var s = function (k) { var v = self.getAttribute(k); return v == null ? STR[k] : v }
            var b = function (k) { var v = self.getAttribute(k); return v == null ? BOOL[k] : v !== "false" && v !== "0" }
            this.setAttribute("data-cyc-faq-host", "")
            var read
            if (s("source")) {
                this._src = pageSource(s("source"), { q: s("source-question"), a: s("source-answer"), c: s("source-category") }, function () { self._ui && self._ui.refresh() })
                read = this._src.read
            } else {
                // <details><summary>Question</summary>Answer</details>, or any element whose first child is the question
                read = function () {
                    return Array.prototype.filter.call(self.children, function (el) { return el.tagName === "DETAILS" || el.hasAttribute("data-faq") }).map(function (el) {
                        var q = el.querySelector("summary") || el.firstElementChild
                        return {
                            q: q ? q.textContent.replace(/\s+/g, " ").trim() : "",
                            nodes: Array.prototype.filter.call(el.childNodes, function (x) { return x !== q && (x.nodeType === 1 || (x.nodeType === 3 && x.nodeValue.trim())) }),
                            category: el.getAttribute("data-category") || "", id: el.id || el.getAttribute("data-id") || "", keywords: el.getAttribute("data-keywords") || "",
                        }
                    })
                }
                var timer = 0
                this._mo = new MutationObserver(function () {
                    clearTimeout(timer)
                    timer = setTimeout(function () { self._ui && self._ui.refresh() }, 60)
                })
            }
            this._ui = mount(this, this.shadowRoot, {
                read: read,
                open: n("open"), padding: n("padding"), radius: n("radius"), gap: n("gap"), questionSize: n("question-size"), answerSize: n("answer-size"),
                speed: n("speed"), scrollOffset: n("scroll-offset"), headingLevel: n("heading-level"),
                search: b("search"), categories: b("categories"), multiple: b("multiple"), openBest: b("open-best"), contact: b("contact"), shadow: b("shadow"), animate: b("animate"),
                placeholder: s("placeholder"), allLabel: s("all-label"), countText: s("count-text"), countOneText: s("count-one-text"), copyText: s("copy-text"), copiedText: s("copied-text"),
                contactTitle: s("contact-title"), contactText: s("contact-text"), contactButton: s("contact-button"), contactLink: s("contact-link"), emptyTitle: s("empty-title"), clearText: s("clear-text"),
                theme: s("theme"), fontFamily: s("font-family"),
                colors: { row: s("row-color"), card: s("open-color"), q: s("question-color"), a: s("answer-color"), line: s("line-color"), btn: s("button-color"), btnText: s("button-text-color"), mark: s("highlight-color") },
            }, this._state)
            if (this._mo) this._mo.observe(this, { childList: true, subtree: true, characterData: true })
        }
    }
    customElements.define("faq-help-center", FaqHelpCenter)
})()
