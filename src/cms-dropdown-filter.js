/*!
 * CMS Dropdown Filter — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * Minimal dropdown menus that filter and sort any list of cards on your page:
 * a portfolio, blog, shop, directory or resource library. Mark each card with
 * data-filter-item and the texts inside it with data-filter="Category",
 * data-filter="Year" and so on. Every name becomes its own dropdown, and its
 * options are built from the cards, so new items and new categories show up on
 * their own. Visitors can pick one or several options, see how many items each
 * one has, sort the list and clear everything with one click. The cards glide
 * into their new places, and the choice is kept in the page address so a
 * filtered list can be shared.
 * On phones the menu becomes a sheet that slides up from the bottom; swipe it
 * down to close. It works with CMS lists from Webflow, WordPress, Shopify,
 * Squarespace, Framer or plain HTML, and together with Live CMS Search.
 * The cards stay normal page content that Google can read. No libraries needed.
 *
 * Keyboard: arrow keys, Home, End, Enter, Space, Escape, or type the first
 * letters of an option. The number of results is announced to screen readers.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("cms-dropdown-filter")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "height": 40, // px height of the dropdown buttons
        "padding": 16, // px space left and right inside a button
        "radius": 100, // px rounded corners of the buttons (100 = pill)
        "gap": 8, // px space between the buttons
        "font-size": 15, // px size of the text
        "menu-width": 220, // px smallest width of the open menu
        "menu-height": 360, // px tallest the menu gets before it scrolls
        "menu-radius": 18, // px rounded corners of the menu
        "menu-blur": 30, // px frosted glass blur behind the menu
        "sheet-below": 640, // px screen width below which the menu opens as a bottom sheet (0 = never)
    }
    var STR = {
        "items": "[data-filter-item]", // CSS selector of each card, e.g. ".blog-card"
        "filters": "", // empty = one dropdown per data-filter name. Or choose them: "Category, Year", or with your own classes: "Category=.post-tag, Year=.post-year"
        "multiple": "all", // all (pick several options), none (pick one), or the names of the dropdowns that allow several: "Category, Tag"
        "option-sort": "auto", // auto (numbers high to low, words A to Z), az, count (most used first) or order (page order)
        "separator": "", // set to "," when one text holds several values, like "Wood, Stone"
        "sort": "Default, A to Z=title, Z to A=-title", // choices of the sort menu, Name=field. A minus sign reverses it. A field is a data-filter or data-sort name, a CSS selector, or title. Empty = no sort menu
        "sort-label": "Sort", // read out by screen readers
        "all-label": "All", // first option of every menu
        "clear-text": "Clear", // clears every filter. Empty = no button
        "result-text": "{count} of {total} items", // {count} and {total} are replaced
        "result-all-text": "{total} items", // when nothing is filtered
        "sheet-button": "Show {count} of {total}", // button at the bottom of the phone sheet
        "empty-title": "Nothing matches",
        "empty-text": "Try removing one of the filters.",
        "empty-button": "Clear filters", // empty = no button
        "theme": "light", // light, dark or auto (follows the visitor's device)
        "button-color": "", // colours are optional: empty = the theme's own colour
        "button-hover-color": "",
        "text-color": "",
        "muted-color": "", // counts, arrows and messages
        "active-color": "", // button with a choice made
        "active-text-color": "",
        "menu-color": "", // use a see-through colour to keep the frosted glass
        "menu-border-color": "",
        "highlight-color": "", // glides behind the option you point at
        "font-family": "inherit",
    }
    var BOOL = {
        "counts": true, // show how many items each option has
        "result-count": true, // show "4 of 12 items"
        "no-results": true, // show a message when nothing matches
        "save-in-url": true, // keep the choice in the address so it can be shared
        "shadow": true, // soft shadow under the menu
        "animate": true, // menu grows from its button, cards glide into place
    }

    // ===== ENGINE START (the Framer version uses this same block) =====
    var EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
    var OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
    var FILTERED = "data-cyc-filtered"
    var THEMES = {
        light: {
            btn: "rgba(120,120,128,0.12)", btnHover: "rgba(120,120,128,0.2)", text: "#1D1D1F", muted: "#6E6E73",
            active: "#1D1D1F", activeText: "#FFFFFF", menu: "rgba(255,255,255,0.8)", sheet: "rgba(255,255,255,0.94)", menuBorder: "rgba(0,0,0,0.08)",
            highlight: "rgba(0,0,0,0.06)", shadow: "0 16px 48px rgba(0,0,0,0.14),0 2px 8px rgba(0,0,0,0.05)", scrim: "rgba(0,0,0,0.28)",
        },
        dark: {
            btn: "rgba(120,120,128,0.24)", btnHover: "rgba(120,120,128,0.36)", text: "#F5F5F7", muted: "#A1A1A6",
            active: "#F5F5F7", activeText: "#1D1D1F", menu: "rgba(38,38,42,0.8)", sheet: "rgba(38,38,42,0.94)", menuBorder: "rgba(255,255,255,0.12)",
            highlight: "rgba(255,255,255,0.1)", shadow: "0 16px 48px rgba(0,0,0,0.5),0 2px 8px rgba(0,0,0,0.3)", scrim: "rgba(0,0,0,0.5)",
        },
    }
    var CSS_TEXT = [
        ":host{display:block}",
        ":host([hidden]){display:none}",
        "*{box-sizing:border-box}",
        "[hidden]{display:none!important}",
        "button{font:inherit;color:inherit;border:0;margin:0;-webkit-tap-highlight-color:transparent;cursor:pointer}",
        ".w{font-family:var(--ff);font-size:var(--fs);line-height:1.4;color:var(--tx);width:100%}",
        ".bar{display:flex;align-items:center;justify-content:space-between;gap:12px 24px}",
        ".fs{display:flex;flex-wrap:wrap;align-items:center;gap:var(--g);min-width:0}",
        ".side{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto}",
        ".n .bar{flex-direction:column;align-items:stretch}",
        ".n .side{width:100%;margin:0;min-height:var(--h)}",
        ".n .side .b{margin-left:auto;margin-right:calc(var(--p)*-1 + 2px)}",
        // Phones: one row that swipes sideways, with room for the focus ring
        ".n .fs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:-4px;padding:4px}",
        ".n .fs::-webkit-scrollbar{display:none}",
        ".n .fs.more{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent)}",
        ".b{flex:none;display:inline-flex;align-items:center;justify-content:space-between;gap:8px;height:var(--h);padding:0 calc(var(--p) - 2px) 0 var(--p);border-radius:var(--r);background:var(--bt);font-weight:500;white-space:nowrap;overflow:hidden;transition:background .25s ease,color .25s ease,transform .25s " + OUT + "}",
        ".b:active{transform:scale(.97)}",
        ".b .l{flex:none;overflow:hidden;text-overflow:ellipsis;max-width:200px}",
        ".b .ch{flex:none;display:block;color:var(--mt);transition:transform .35s " + EASE + ",color .25s ease}",
        ".b[aria-expanded=true] .ch{transform:rotate(180deg)}",
        ".b[aria-expanded=true]{background:var(--bh)}",
        ".b.on{background:var(--ac);color:var(--at)}",
        ".b.on .ch{color:inherit;opacity:.7}",
        ".b .m{opacity:.7;font-variant-numeric:tabular-nums}",
        ".b.s{background:transparent}",
        ".b.s[aria-expanded=true]{background:var(--bt)}",
        ".c{flex:none;height:var(--h);padding:0 12px;background:none;border-radius:var(--r);color:var(--mt);white-space:nowrap;transition:color .2s ease}",
        ".ct{color:var(--mt);white-space:nowrap;font-variant-numeric:tabular-nums}",
        "@media (hover:hover){.b:hover{background:var(--bh)}.b.on:hover{background:var(--ac)}.b.s:hover{background:var(--bt)}.c:hover{color:var(--tx)}}",
        ":focus{outline:none}",
        ".b:focus-visible,.c:focus-visible,.eb:focus-visible,.go:focus-visible,.rs:focus-visible{outline:2px solid var(--mt);outline-offset:2px}",
        // The menu lives in the browser's top layer, so nothing on the page can cut it off
        ".ly{position:absolute;inset:auto;margin:0;padding:0;border:0;background:none;color:inherit;overflow:visible;width:max-content;height:auto;max-width:none;max-height:none;z-index:2147483000}",
        ".ly::backdrop{display:none}",
        ".sc{display:none}",
        ".pn{position:relative;display:flex;flex-direction:column;min-width:var(--mw);max-width:min(340px,calc(100vw - 24px));max-height:var(--mh);border-radius:var(--mr);background:var(--mn);-webkit-backdrop-filter:blur(var(--bl)) saturate(180%);backdrop-filter:blur(var(--bl)) saturate(180%);box-shadow:var(--sh);overflow:hidden}",
        ".pn::after{content:'';position:absolute;inset:0;border-radius:inherit;border:1px solid var(--mb);pointer-events:none}",
        ".hd,.ft{display:none}",
        ".ls{position:relative;padding:6px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--hl) transparent;flex:0 1 auto;min-height:0}",
        ".hl{position:absolute;left:0;top:0;border-radius:calc(var(--mr) - 6px);background:var(--hl);opacity:0;pointer-events:none}",
        ".an .hl{transition:transform .22s " + OUT + ",height .22s " + OUT + ",opacity .15s ease}",
        ".o{position:relative;display:flex;align-items:center;gap:8px;min-height:38px;padding:6px 14px 6px 10px;border-radius:calc(var(--mr) - 6px);cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:opacity .2s ease}",
        ".o .ck{flex:none;width:16px;height:16px}",
        ".o .ck path{stroke-dasharray:16;stroke-dashoffset:16}",
        ".an .o .ck path{transition:stroke-dashoffset .25s " + OUT + "}",
        ".o[aria-selected=true] .ck path{stroke-dashoffset:0}",
        ".o .t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        ".o .k{flex:none;margin-left:20px;color:var(--mt);font-size:.87em;font-variant-numeric:tabular-nums}",
        ".o[aria-disabled=true]{opacity:.4;cursor:default}",
        // Bottom sheet
        ".ly.sheet{position:fixed;inset:0;width:100%;height:100%}",
        ".sheet .sc{display:block;position:absolute;inset:0;background:var(--sm);touch-action:none}",
        ".sheet .pn{position:absolute;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));max-width:none;max-height:min(76%,620px);border-radius:28px;background:var(--ms);touch-action:none}",
        ".sheet .hd{display:flex;align-items:center;justify-content:space-between;position:relative;flex:none;min-height:60px;padding:16px 22px 4px;font-weight:600;font-size:17px;cursor:grab}",
        ".sheet .hd::before{content:'';position:absolute;top:8px;left:50%;width:36px;height:5px;margin-left:-18px;border-radius:5px;background:var(--mt);opacity:.4}",
        ".rs{background:none;padding:8px 0 8px 16px;font-size:15px;font-weight:400;color:var(--mt)}",
        ".sheet .ls{padding:4px 8px 10px;touch-action:pan-y}",
        ".sheet .o{min-height:48px;font-size:17px;padding:8px 14px;border-radius:16px;gap:12px}",
        ".sheet .o .ck{order:3;width:20px;height:20px;margin-left:4px}",
        ".sheet .hl{display:none}",
        ".sheet .o:active{background:var(--hl)}",
        ".sheet .ft.y{display:block;flex:none;padding:6px 12px 12px}",
        ".go{width:100%;height:50px;border-radius:18px;background:var(--ac);color:var(--at);font-weight:600;font-size:16px;font-variant-numeric:tabular-nums}",
        // Nothing found
        ".e{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:72px 24px 64px}",
        ".e b{font-weight:600;font-size:1.2em}",
        ".e span{color:var(--mt)}",
        ".eb{height:var(--h);padding:0 var(--p);margin-top:16px;border-radius:var(--r);background:var(--ac);color:var(--at);font-weight:500}",
        "@media (prefers-reduced-motion:reduce){*{transition:none!important}}",
    ].join("")

    var CHEVRON = '<svg class="ch" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>'
    var CHECK = '<svg class="ck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.6 6.4 12 13 4.6"/></svg>'

    function norm(s) {
        return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim()
    }
    function slug(s) {
        return norm(s).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "filter"
    }
    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] })
    }
    function fill(t, v) {
        return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m })
    }
    function qsa(root, s) {
        try {
            return s ? Array.prototype.slice.call(root.querySelectorAll(s)) : []
        } catch (e) {
            return []
        }
    }
    function textOf(el) {
        var v = el.getAttribute("data-filter-value")
        return (v == null ? el.textContent || "" : v).replace(/\s+/g, " ").trim()
    }
    function toNumber(s) {
        return /^[^\p{L}\d]{0,4}\d[\d.,]*[^\d]{0,14}$/u.test(s) ? parseFloat(s.replace(/^[^\d-]+/, "").replace(/,/g, "")) : NaN
    }
    // Numbers sort as numbers, dates as dates, everything else as words
    function sortKeys(values) {
        var full = values.filter(Boolean)
        if (!full.length) return values
        if (full.every(function (v) { return !isNaN(toNumber(v)) })) return values.map(function (v) { return v ? toNumber(v) : "" })
        if (full.every(function (v) { return /\d{4}/.test(v) && !isNaN(Date.parse(v)) })) return values.map(function (v) { return v ? Date.parse(v) : "" })
        return values.map(norm)
    }
    function compare(a, b) {
        return typeof a === "number" ? a - b : String(a).localeCompare(String(b), undefined, { numeric: true })
    }
    function media(q) {
        return window.matchMedia ? window.matchMedia(q) : { matches: false }
    }

    // host: the element on the page · root: where the buttons are drawn · c: settings
    // Returns a function that removes everything and puts the cards back.
    function mount(host, root, c, state) {
        var off = []
        var on = function (t, type, fn, opt) {
            t.addEventListener(type, fn, opt)
            off.push(function () { t.removeEventListener(type, fn, opt) })
        }
        var id = "f" + Math.random().toString(36).slice(2, 8)
        var moving = function () { return c.animate && !media("(prefers-reduced-motion: reduce)").matches }
        var animate = function (el, frames, ms, ease, opt) {
            if (!moving() || !el.animate) return null
            return el.animate(frames, Object.assign({ duration: ms, easing: ease || EASE }, opt))
        }

        root.innerHTML =
            "<style>" + CSS_TEXT + "</style>" +
            '<div class="w' + (c.animate ? " an" : "") + '"><div class="bar"><div class="fs" role="group" aria-label="Filters"></div>' +
            '<div class="side"><div class="ct" role="status"></div></div></div>' +
            '<div class="e" hidden><b>' + esc(c.emptyTitle) + "</b><span>" + esc(c.emptyText) + "</span>" +
            (c.emptyButton ? '<button type="button" class="eb">' + esc(c.emptyButton) + "</button>" : "") + "</div>" +
            '<div class="ly" hidden data-lenis-prevent><div class="sc"></div><div class="pn"><div class="hd"><span></span><button type="button" class="rs">' + esc(c.clearText || "Clear") + "</button></div>" +
            '<div class="ls" role="listbox" tabindex="-1" id="' + id + '"></div>' +
            '<div class="ft"><button type="button" class="go"></button></div></div></div></div>'
        var $ = function (s) { return root.querySelector(s) }
        var w = $(".w"), bar = $(".fs"), side = $(".side"), meta = $(".ct"), empty = $(".e")
        var layer = $(".ly"), scrim = $(".sc"), panel = $(".pn"), head = $(".hd span"), reset = $(".rs"), list = $(".ls"), foot = $(".ft"), go = $(".go")
        meta.hidden = !c.resultCount

        // ---- Colours ----
        var darkMq = media("(prefers-color-scheme: dark)")
        var paint = function () {
            var t = THEMES[c.theme === "dark" || (c.theme === "auto" && darkMq.matches) ? "dark" : "light"]
            var o = c.colors || {}
            var v = {
                h: c.height + "px", p: c.padding + "px", r: c.radius + "px", g: c.gap + "px", fs: c.fontSize ? c.fontSize + "px" : "inherit", ff: c.fontFamily || "inherit",
                mw: c.menuWidth + "px", mh: c.menuHeight + "px", mr: c.menuRadius + "px", bl: c.menuBlur + "px",
                bt: o.btn || t.btn, bh: o.btnHover || t.btnHover, tx: o.text || t.text, mt: o.muted || t.muted, ac: o.active || t.active, at: o.activeText || t.activeText,
                mn: o.menu || t.menu, ms: o.menu || t.sheet, mb: o.menuBorder || t.menuBorder, hl: o.highlight || t.highlight, sh: c.shadow ? t.shadow : "none", sm: t.scrim,
            }
            for (var k in v) w.style.setProperty("--" + k, v[k])
        }
        paint()
        if (c.theme === "auto" && darkMq.addEventListener) on(darkMq, "change", paint)

        // ---- Buttons ----
        var filters = [] // { label, key, get(el), multiple, btn, options }
        var filterKey = null
        var makeButton = function (cls, label) {
            var b = document.createElement("button")
            b.type = "button"
            b.className = "b " + cls
            b.setAttribute("aria-haspopup", "listbox")
            b.setAttribute("aria-expanded", "false")
            b.setAttribute("aria-controls", id)
            b.innerHTML = '<span class="l"></span>' + CHEVRON
            b._name = label
            if (c.buttonFont) Object.assign(b.style, c.buttonFont)
            return b
        }
        var setLabel = function (b, text, more, active) {
            var html = esc(text) + (more ? ' <span class="m">+' + more + "</span>" : "")
            if (b._html === html) return
            var from = b._html != null ? b.offsetWidth : 0
            b._html = html
            b.firstChild.innerHTML = html
            b.classList.toggle("on", !!active)
            b.setAttribute("aria-label", b._name + (text !== b._name ? ": " + text + (more ? " +" + more : "") : ""))
            if (from) animate(b, [{ width: from + "px" }, { width: b.offsetWidth + "px" }], 320, EASE)
        }
        var clear = null
        if (c.clearText) {
            clear = document.createElement("button")
            clear.type = "button"
            clear.className = "c"
            clear.textContent = c.clearText
            clear.hidden = true
        }
        var sorter = null
        if (c.sorts && c.sorts.length > 1) {
            sorter = { sort: true, label: c.sortLabel, btn: makeButton("s", c.sortLabel) }
            side.appendChild(sorter.btn)
        }
        var buildButtons = function (defs) {
            close(true)
            filters.forEach(function (f) { f.btn.remove() })
            filters = defs.map(function (d) {
                var f = Object.assign({ options: [], btn: makeButton("", d.label) }, d)
                bar.insertBefore(f.btn, clear && clear.parentNode === bar ? clear : null)
                wire(f)
                return f
            })
            putClear()
        }
        // Phones: "Clear" sits next to the count, where it is always in view
        var putClear = function () {
            if (!clear) return
            if (narrow) side.insertBefore(clear, meta.nextSibling)
            else bar.appendChild(clear)
        }
        var wire = function (f) {
            f.btn.addEventListener("click", function () { open === f ? close() : show(f) })
            f.btn.addEventListener("keydown", function (e) {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault()
                    if (open !== f) show(f, true)
                }
            })
        }
        var clearAll = function () {
            state.sel = {}
            changed()
        }
        if (clear)
            clear.addEventListener("click", function () {
                clearAll()
                if (filters[0]) filters[0].btn.focus({ preventScroll: true })
            })
        if ($(".eb")) $(".eb").addEventListener("click", clearAll)

        // ---- Menu ----
        var open = null
        var active = -1
        var isSheet = false
        var closing = null
        var typed = "", typedAt = 0
        var opts = function () { return Array.prototype.slice.call(list.querySelectorAll(".o")) }
        var rowsOf = function (f) {
            if (f.sort) return c.sorts.map(function (s, i) { return { label: s.label, value: i, on: state.sort === i } })
            var sel = state.sel[f.key] || []
            var rows = f.options.map(function (o) {
                var picked = sel.indexOf(o.value) !== -1
                return { label: o.label, value: o.value, count: o.count, on: picked, dead: !o.count && !picked }
            })
            return [{ label: c.allLabel, value: null, on: !sel.length }].concat(rows)
        }
        var drawnKey = ""
        var drawList = function () {
            if (!open) return
            var rows = rowsOf(open)
            var key = JSON.stringify([open.label, rows.map(function (r) { return r.label })])
            if (key !== drawnKey) {
                drawnKey = key
                list.innerHTML = '<div class="hl"></div>' + rows.map(function (r, i) {
                    return '<div class="o" role="option" id="' + id + "-" + i + '">' + CHECK + '<span class="t">' + esc(r.label) + "</span>" +
                        (c.counts && r.count != null ? '<span class="k"></span>' : "") + "</div>"
                }).join("")
            }
            opts().forEach(function (el, i) {
                var r = rows[i], k = el.querySelector(".k")
                el._row = r
                el.setAttribute("aria-selected", r.on ? "true" : "false")
                if (r.dead) el.setAttribute("aria-disabled", "true")
                else el.removeAttribute("aria-disabled")
                if (k) k.textContent = r.count
            })
            reset.hidden = open.sort || !(state.sel[open.key] || []).length
        }
        var point = function (i, jump) {
            var all = opts(), hl = list.querySelector(".hl"), el = all[i]
            active = el ? i : -1
            if (!hl) return
            if (!el) {
                hl.style.opacity = "0"
                list.removeAttribute("aria-activedescendant")
                return
            }
            var first = hl.style.opacity !== "1"
            if (first || jump) hl.style.transition = "none"
            hl.style.width = el.offsetWidth + "px"
            hl.style.height = el.offsetHeight + "px"
            hl.style.transform = "translate(" + el.offsetLeft + "px," + el.offsetTop + "px)"
            if (first || jump) void hl.offsetWidth
            hl.style.transition = ""
            hl.style.opacity = "1"
            list.setAttribute("aria-activedescendant", el.id)
        }
        var reveal = function () {
            var el = opts()[active]
            if (!el) return
            if (el.offsetTop - 6 < list.scrollTop) list.scrollTop = el.offsetTop - 6
            else if (el.offsetTop + el.offsetHeight + 6 > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight + 6 - list.clientHeight
        }
        var place = function () {
            if (!open || isSheet || closing) return
            var r = open.btn.getBoundingClientRect()
            var vw = document.documentElement.clientWidth, vh = window.innerHeight
            if (r.bottom < 0 || r.top > vh) return close()
            panel.style.maxHeight = ""
            var gap = 8, pad = 12
            var below = vh - r.bottom - gap - pad, above = r.top - gap - pad
            var h = panel.offsetHeight
            var up = h > below && above > below
            var room = Math.max(120, up ? above : below)
            if (h > room) {
                panel.style.maxHeight = room + "px"
                h = room
            }
            var mw = panel.offsetWidth
            var x = open.sort ? r.right - mw : r.left
            x = Math.max(pad, Math.min(x, vw - mw - pad))
            var y = up ? r.top - gap - h : r.bottom + gap
            var sx = topLayer ? window.scrollX : 0, sy = topLayer ? window.scrollY : 0
            layer.style.position = topLayer ? "absolute" : "fixed"
            layer.style.left = x + sx + "px"
            layer.style.top = y + sy + "px"
            panel.style.transformOrigin = Math.round(r.left + r.width / 2 - x) + "px " + (up ? "100%" : "0%")
        }
        var topLayer = typeof layer.showPopover === "function"
        if (topLayer) layer.setAttribute("popover", "manual")

        var finishClose = function () {
            closing = null
            if (topLayer) try { layer.hidePopover() } catch (e) {}
            layer.hidden = true
            layer.getAnimations && panel.getAnimations().concat(scrim.getAnimations()).forEach(function (a) { a.cancel() })
            panel.style.transform = ""
            scrim.style.opacity = ""
        }
        var close = function (instant, refocus) {
            if (!open) return
            var btn = open.btn
            btn.setAttribute("aria-expanded", "false")
            open = null
            active = -1
            if (refocus) btn.focus({ preventScroll: true })
            var a = null
            if (!instant) {
                if (isSheet) {
                    a = animate(panel, [{ transform: "translateY(calc(100% + 24px))" }], 320, EASE, { fill: "forwards" })
                    animate(scrim, [{ opacity: 0 }], 280, "ease", { fill: "forwards" })
                } else a = animate(panel, [{ opacity: 0, transform: "scale(0.96)" }], 160, "ease", { fill: "forwards" })
            }
            if (!a) return finishClose()
            closing = a
            var done = function () { if (closing === a) finishClose() }
            a.onfinish = done
            setTimeout(done, isSheet ? 380 : 220)
        }
        var show = function (f, byKey) {
            if (closing) finishClose()
            close(true)
            open = f
            drawnKey = ""
            isSheet = window.innerWidth < c.sheetBelow
            layer.classList.toggle("sheet", isSheet)
            layer.removeAttribute("style")
            head.textContent = f.label
            foot.classList.toggle("y", !!f.multiple)
            list.setAttribute("aria-label", f.label)
            if (f.multiple) list.setAttribute("aria-multiselectable", "true")
            else list.removeAttribute("aria-multiselectable")
            f.btn.setAttribute("aria-expanded", "true")
            drawList()
            layer.hidden = false
            if (topLayer) try { layer.showPopover() } catch (e) {}
            list.scrollTop = 0
            place()
            if (isSheet) {
                animate(panel, [{ transform: "translateY(calc(100% + 24px))" }, { transform: "none" }], 460, EASE)
                animate(scrim, [{ opacity: 0 }, { opacity: 1 }], 300, "ease")
            } else {
                animate(panel, [{ transform: "scale(0.9)" }, { transform: "none" }], 340, EASE)
                animate(panel, [{ opacity: 0 }, { opacity: 1 }], 160, "ease")
            }
            list.focus({ preventScroll: true })
            var rows = rowsOf(f), first = 0
            rows.some(function (r, i) { return r.on && ((first = i), true) })
            if (byKey) point(first, true)
            else active = -1
            if (first) {
                var keep = active
                active = first
                reveal()
                active = keep
            }
        }
        var pick = function (i, byKey) {
            var el = opts()[i], f = open
            if (!el || !f || el._row.dead) return
            var r = el._row
            if (f.sort) state.sort = r.value
            else if (r.value == null) state.sel[f.key] = []
            else {
                var sel = state.sel[f.key] || []
                var had = sel.indexOf(r.value) !== -1
                state.sel[f.key] = f.multiple ? (had ? sel.filter(function (v) { return v !== r.value }) : sel.concat(r.value)) : had ? [] : [r.value]
            }
            changed()
            // One choice: show the tick for a moment, then close
            if (!f.multiple) {
                var t = setTimeout(function () { if (open === f) close(false, true) }, moving() ? 140 : 0)
                off.push(function () { clearTimeout(t) })
            } else if (byKey) point(i)
        }

        on(list, "click", function (e) {
            var el = e.target.closest(".o")
            if (el && !dragged) pick(opts().indexOf(el))
        })
        on(list, "pointermove", function (e) {
            if (isSheet || e.pointerType === "touch") return
            var el = e.target.closest(".o")
            var i = el && !el._row.dead ? opts().indexOf(el) : -1
            if (el && i !== active) point(i)
        })
        on(list, "pointerleave", function () { point(-1) })
        on(list, "keydown", function (e) {
            var all = opts(), n = all.length, k = e.key
            var step = function (from, d) {
                for (var j = 0, i = from; j < n; j++) {
                    i = (i + d + n) % n
                    if (!all[i]._row.dead) return i
                }
                return from
            }
            var to = null
            if (k === "ArrowDown") to = step(active, 1)
            else if (k === "ArrowUp") to = step(active < 0 ? 0 : active, -1)
            else if (k === "Home") to = step(-1, 1)
            else if (k === "End") to = step(0, -1)
            else if (k === "Enter" || (k === " " && !typed)) {
                e.preventDefault()
                if (active >= 0) pick(active, true)
                return
            } else if (k === "Tab") {
                if (!isSheet) close(false, true)
                return
            } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                var now = Date.now()
                typed = now - typedAt > 700 ? k : typed + k
                typedAt = now
                var q = norm(typed)
                // The same letter again jumps to the next match
                var again = typed.length > 1 && typed.split("").every(function (ch) { return ch === typed[0] })
                if (again) q = norm(k)
                all.some(function (_, j) {
                    var i = again ? (active + 1 + j) % n : j
                    return !all[i]._row.dead && norm(all[i]._row.label).indexOf(q) === 0 && ((to = i), true)
                })
                setTimeout(function () { if (Date.now() - typedAt >= 700) typed = "" }, 720)
            }
            if (to == null) return
            e.preventDefault()
            point(to)
            reveal()
        })
        on(layer, "keydown", function (e) {
            if (e.key !== "Escape") return
            e.preventDefault()
            e.stopPropagation()
            close(false, true)
        })
        on(document, "pointerdown", function (e) {
            if (!open || isSheet) return
            var path = e.composedPath()
            if (path.indexOf(layer) === -1 && path.indexOf(open.btn) === -1) close()
        }, true)
        on(scrim, "click", function () { close(false, true) })
        on(go, "click", function () { close(false, true) })
        on(reset, "click", function () {
            if (!open) return
            state.sel[open.key] = []
            changed()
            list.focus({ preventScroll: true })
        })

        // ---- Swipe the sheet down to close (finger, mouse or pen) ----
        var drag = null, dragged = false
        on(panel, "pointerdown", function (e) {
            dragged = false
            if (!isSheet || !open || e.button > 0 || (e.target.closest && e.target.closest("button"))) return
            drag = { y: e.clientY, x: e.clientX, t: e.timeStamp, last: e.clientY, v: 0, on: false, id: e.pointerId, free: !list.contains(e.target) || list.scrollTop <= 0 }
        })
        on(panel, "pointermove", function (e) {
            if (!drag || e.pointerId !== drag.id) return
            var dy = e.clientY - drag.y
            if (!drag.on) {
                if (Math.abs(dy) < 6) return
                if (dy < 0 || !drag.free) return void (drag = null)
                drag.on = dragged = true
                try { panel.setPointerCapture(e.pointerId) } catch (x) {}
            }
            var dt = Math.max(1, e.timeStamp - drag.t)
            drag.v = drag.v * 0.6 + ((e.clientY - drag.last) / dt) * 0.4
            drag.last = e.clientY
            drag.t = e.timeStamp
            dy = Math.max(0, dy)
            panel.style.transform = "translateY(" + dy + "px)"
            scrim.style.opacity = String(Math.max(0, 1 - dy / panel.offsetHeight))
        })
        var drop = function (e) {
            var d = drag
            drag = null
            if (!d || !d.on || !open) return
            var dy = Math.max(0, d.last - d.y)
            if (e.type === "pointerup" && (dy > panel.offsetHeight * 0.3 || d.v > 0.5)) return close(false, true)
            var from = panel.style.transform, fade = scrim.style.opacity
            panel.style.transform = ""
            scrim.style.opacity = ""
            animate(panel, [{ transform: from }, { transform: "none" }], 360, EASE)
            animate(scrim, [{ opacity: fade }, { opacity: 1 }], 300, "ease")
        }
        on(panel, "pointerup", drop)
        on(panel, "pointercancel", drop)
        var startY = 0
        on(layer, "touchstart", function (e) { startY = e.touches[0].clientY }, { passive: true })
        on(layer, "touchmove", function (e) {
            if (!isSheet || !e.cancelable) return
            var scrolls = list.contains(e.target) && list.scrollHeight > list.clientHeight
            // Keep the page behind still; let a long list scroll
            if (!scrolls || (drag && drag.on) || (list.scrollTop <= 0 && e.touches[0].clientY > startY)) e.preventDefault()
        }, { passive: false })
        on(layer, "wheel", function (e) {
            if (isSheet && !(list.contains(e.target) && list.scrollHeight > list.clientHeight)) e.preventDefault()
        }, { passive: false })

        // ---- Layout ----
        var narrow = null
        var edge = function () { bar.classList.toggle("more", bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 6) }
        var layout = function () {
            var n = host.offsetWidth > 0 && host.offsetWidth < 600
            if (n !== narrow) {
                w.classList.toggle("n", (narrow = n))
                putClear()
            }
            edge()
            if (open && !c.sample && isSheet !== window.innerWidth < c.sheetBelow) close(true)
            else place()
        }
        on(bar, "scroll", edge, { passive: true })
        if (window.ResizeObserver) {
            var ro = new ResizeObserver(layout)
            ro.observe(host)
            off.push(function () { ro.disconnect() })
        }
        if (sorter) wire(sorter)

        // ---- Design-tool preview: sample data, no cards touched ----
        if (c.sample) {
            buildButtons(c.sample.filters.map(function (f, i) { return { label: f.label, key: "s" + i, multiple: true, options: f.options } }))
            filters.forEach(function (f) { setLabel(f.btn, f.label) })
            if (sorter) setLabel(sorter.btn, c.sorts[0].label)
            meta.textContent = fill(c.sample.empty ? c.resultText : c.resultAllText, { count: c.sample.empty ? 0 : c.sample.total, total: c.sample.total })
            layout()
            if (c.sample.empty) empty.hidden = false
            if (c.sample.open && filters[0]) {
                open = filters[0]
                state.sel = {}
                state.sel[open.key] = open.options[1] ? [open.options[1].value] : []
                setLabel(open.btn, open.options[1] ? open.options[1].label : open.label, 0, true)
                open.btn.setAttribute("aria-expanded", "true")
                layer.removeAttribute("popover")
                layer.hidden = false
                w.style.position = "relative"
                layer.style.left = open.btn.offsetLeft - w.offsetLeft + "px"
                layer.style.top = c.height + 8 + "px"
                drawList()
                point(2, true)
                open = null
            }
            return function () {
                off.forEach(function (f) { f() })
                root.innerHTML = ""
            }
        }

        on(window, "scroll", place, { passive: true, capture: true })
        on(window, "resize", layout)

        // ---- Address: ?category=Interior&year=2026&sort=a-to-z ----
        var urlTimer = 0
        var readUrl = function () {
            if (!c.saveInUrl || state.read) return
            state.read = true
            try {
                var p = new URLSearchParams(window.location.search)
                filters.forEach(function (f) {
                    var v = p.getAll(f.key).map(norm).filter(Boolean)
                    if (v.length) state.sel[f.key] = f.multiple ? v : v.slice(0, 1)
                })
                var s = p.get("sort")
                if (s && c.sorts) c.sorts.some(function (o, i) { return slug(o.label) === s && ((state.sort = i), true) })
            } catch (e) {}
        }
        var writeUrl = function () {
            if (!c.saveInUrl) return
            clearTimeout(urlTimer)
            urlTimer = setTimeout(function () {
                try {
                    var url = new URL(window.location.href)
                    filters.forEach(function (f) {
                        url.searchParams.delete(f.key)
                        ;(state.sel[f.key] || []).forEach(function (v) { url.searchParams.append(f.key, v) })
                    })
                    if (state.sort && c.sorts) url.searchParams.set("sort", slug(c.sorts[state.sort].label))
                    else if (sorter) url.searchParams.delete("sort")
                    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url.href)
                } catch (e) {}
            }, 250)
        }
        off.push(function () { clearTimeout(urlTimer) })

        // ---- The cards ----
        // An own attribute hides cards, so it never fights with Live CMS Search
        if (!document.getElementById("cyc-filter-css")) {
            var st = document.createElement("style")
            st.id = "cyc-filter-css"
            st.textContent = "[" + FILTERED + "]{display:none!important}"
            document.head.appendChild(st)
        }
        var seen = state.seen || (state.seen = new WeakMap())
        var touched = new Set()
        var job = 0
        var running = []
        var firstRun = true

        // The box that takes part in the list's layout (builders often wrap each card)
        var boxesOf = function (items) {
            var box = items[0].parentElement
            while (box && !items.every(function (el) { return box.contains(el) })) box = box.parentElement
            var boxes = items.map(function (el) {
                var best = el, p = el.parentElement
                while (p && p !== box) {
                    if (window.getComputedStyle(p).display !== "contents") best = p
                    p = p.parentElement
                }
                return best
            })
            var uses = new Map()
            boxes.forEach(function (b) { uses.set(b, (uses.get(b) || 0) + 1) })
            return { parent: box, list: boxes.map(function (b, i) { return uses.get(b) > 1 ? items[i] : b }) }
        }
        var valuesOf = function (f, el) {
            var out = []
            f.get(el).forEach(function (t) {
                ;(c.separator ? t.split(c.separator) : [t]).forEach(function (s) {
                    s = s.trim()
                    if (s) out.push({ label: s, value: norm(s) })
                })
            })
            return out
        }
        var update = function () {
            raf = 0
            var found = qsa(document, c.items).filter(function (el) { return !host.contains(el) })
            var items = found.filter(function (el) { return !found.some(function (o) { return o !== el && o.contains(el) }) })
            items.forEach(function (el) { if (!seen.has(el)) seen.set(el, (state.n = (state.n || 0) + 1)) })
            items.sort(function (a, b) { return seen.get(a) - seen.get(b) })

            var defs = c.getFilters(items)
            var key = JSON.stringify(defs.map(function (d) { return [d.label, d.multiple] }))
            if (key !== filterKey) {
                filterKey = key
                defs.forEach(function (d) { d.key = slug(d.label) })
                buildButtons(defs)
                if (defs.length) readUrl()
            } else defs.forEach(function (d, i) { filters[i].get = d.get })

            // Cards hidden by Live CMS Search do not count
            var pool = items.filter(function (el) { return !el.closest("[data-cyc-hidden]") })
            var data = pool.map(function (el) { return filters.map(function (f) { return valuesOf(f, el) }) })
            var passes = function (vals, skip) {
                return filters.every(function (f, i) {
                    var sel = state.sel[f.key]
                    return i === skip || !sel || !sel.length || vals[i].some(function (v) { return sel.indexOf(v.value) !== -1 })
                })
            }
            // Counts follow the other dropdowns: they show what you would get
            filters.forEach(function (f, i) {
                var map = new Map()
                data.forEach(function (vals) {
                    var ok = passes(vals, i), once = {}
                    vals[i].forEach(function (v) {
                        if (once[v.value]) return
                        once[v.value] = 1
                        var o = map.get(v.value)
                        if (!o) map.set(v.value, (o = { label: v.label, value: v.value, count: 0, total: 0 }))
                        o.total++
                        if (ok) o.count++
                    })
                })
                var arr = Array.from(map.values()), mode = f.optionSort || c.optionSort
                if (mode === "count") arr.sort(function (a, b) { return b.total - a.total })
                else if (mode !== "order") {
                    var nums = mode === "auto" && arr.length && arr.every(function (o) { return /^\d+([.,]\d+)?$/.test(o.label) })
                    arr.sort(function (a, b) { return nums ? toNumber(b.label) - toNumber(a.label) : a.label.localeCompare(b.label, undefined, { numeric: true }) })
                }
                f.options = arr
                f.btn.hidden = !arr.length
                var sel = state.sel[f.key] || []
                var hit = arr.filter(function (o) { return sel.indexOf(o.value) !== -1 })[0]
                setLabel(f.btn, sel.length ? (hit ? hit.label : sel[0]) : f.label, sel.length > 1 ? sel.length - 1 : 0, sel.length)
            })
            if (sorter) {
                setLabel(sorter.btn, c.sorts[state.sort || 0].label)
                sorter.btn.hidden = !items.length
            }
            var any = filters.some(function (f) { return (state.sel[f.key] || []).length })
            if (clear && clear.hidden === any) {
                clear.hidden = !any
                if (any) animate(clear, [{ opacity: 0, transform: "translateX(-6px)" }, { opacity: 1, transform: "none" }], 300, OUT)
            }
            drawList()
            edge()

            var keep = new Set(pool.filter(function (el, i) { return passes(data[i], -1) }))
            var numbers = { count: keep.size, total: pool.length }
            var text = items.length ? fill(keep.size === pool.length ? c.resultAllText : c.resultText, numbers) : ""
            if (meta.textContent !== text) meta.textContent = text
            go.textContent = fill(c.sheetButton, numbers)
            if (items.length) apply(items, keep, pool.length)
            else empty.hidden = true
        }

        var apply = function (items, keep, poolSize) {
            var mine = ++job
            var b = boxesOf(items), boxes = b.list
            var rank = items.map(function (_, i) { return i })
            var s = c.sorts && c.sorts[state.sort || 0]
            var sorted = !!(s && s.get)
            if (sorted) {
                var keys = sortKeys(items.map(s.get))
                rank.sort(function (x, y) {
                    var p = keys[x], q = keys[y]
                    if (p === "" || q === "") return p === q ? x - y : p === "" ? 1 : -1
                    return (s.desc ? -1 : 1) * compare(p, q) || x - y
                })
            }
            var hides = items.map(function (el) { return !keep.has(el) && !el.closest("[data-cyc-hidden]") })
            var commit = function () {
                if (mine !== job) return
                var live = moving() && !firstRun
                var vh = window.innerHeight
                var near = function (r) { return r.width && r.bottom > -vh * 0.5 && r.top < vh * 1.5 }
                var before = live ? boxes.map(function (el) { return el.getBoundingClientRect() }) : null
                running.forEach(function (a) { a.cancel() })
                running = []
                boxes.forEach(function (el, i) {
                    touched.add(el)
                    if (hides[i]) el.setAttribute(FILTERED, "")
                    else el.removeAttribute(FILTERED)
                })
                // Flex and grid lists: change the order only. Plain lists: move the cards.
                var kind = window.getComputedStyle(b.parent).display
                var css = /flex|grid/.test(kind)
                if (css)
                    rank.forEach(function (i, pos) {
                        if (sorted) boxes[i].style.order = String(pos)
                        else if (boxes[i].style.order && state.ordered) boxes[i].style.order = ""
                    })
                else if (c.canMove && (sorted || state.moved)) {
                    var now = rank.map(function (i) { return boxes[i] })
                    var same = now.every(function (el, i) { return !i || !!(now[i - 1].compareDocumentPosition(el) & 4) })
                    if (!same && now.every(function (el) { return el.parentNode === b.parent })) now.forEach(function (el) { b.parent.appendChild(el) })
                    state.moved = true
                }
                if (sorted) state.ordered = true
                empty.hidden = !(c.noResults && poolSize > 0 && !keep.size)
                firstRun = false
                if (!live) return
                boxes.forEach(function (el, i) {
                    if (hides[i]) return
                    var r = el.getBoundingClientRect(), o = before[i]
                    if (!near(r) && !near(o)) return
                    var a = null
                    if (!o.width) a = animate(el, [{ opacity: 0, transform: "scale(0.96)", offset: 0 }], 420, OUT)
                    else {
                        var dx = o.left - r.left, dy = o.top - r.top
                        if (Math.abs(dx) > 1 || Math.abs(dy) > 1)
                            a = animate(el, [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(0px,0px)" }], 520, EASE, { composite: "add" })
                    }
                    if (a) running.push(a)
                })
            }
            // Cards that leave fade out first, then the others glide into place
            var leaving = boxes.filter(function (el, i) { return hides[i] && !el.hasAttribute(FILTERED) })
            if (firstRun || !leaving.length || !moving()) return commit()
            leaving.forEach(function (el) {
                var a = animate(el, [{ opacity: 0, transform: "scale(0.97)" }], 150, "ease", { fill: "forwards" })
                if (a) running.push(a)
            })
            var t = setTimeout(commit, 150)
            off.push(function () { clearTimeout(t) })
        }

        var raf = 0
        var schedule = function () { if (!raf) raf = requestAnimationFrame(update) }
        var changed = function () {
            writeUrl()
            update()
        }
        off.push(function () { cancelAnimationFrame(raf) })
        // New cards (paging, "load more", late content) are picked up on their own
        var mo = new MutationObserver(function (all) {
            if (all.some(function (m) { return !host.contains(m.target) })) schedule()
        })
        mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-cyc-hidden"] })
        off.push(function () { mo.disconnect() })

        layout()
        update()

        return function () {
            close(true)
            job++
            off.forEach(function (f) { f() })
            running.forEach(function (a) { a.cancel() })
            touched.forEach(function (el) {
                el.removeAttribute(FILTERED)
                if (state.ordered) el.style.order = ""
            })
            root.innerHTML = ""
        }
    }
    // ===== ENGINE END =====

    // "Category=.tag, Year" → [{ name, value }]
    function pairs(s) {
        return String(s || "").split(",").map(function (p) {
            var i = p.indexOf("=")
            return i < 0 ? { name: p.trim(), value: "" } : { name: p.slice(0, i).trim(), value: p.slice(i + 1).trim() }
        }).filter(function (p) { return p.name })
    }
    function byName(el, attr, name) {
        return qsa(el, "[" + attr + "]").filter(function (n) { return norm(n.getAttribute(attr)) === norm(name) })
    }

    class CmsDropdownFilter extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._state = { sel: {}, sort: 0 }
        }
        connectedCallback() {
            this._start()
        }
        disconnectedCallback() {
            this._stop()
        }
        attributeChangedCallback(n, a, b) {
            if (!this._end || a === b || this._soon) return
            var self = this
            this._soon = requestAnimationFrame(function () {
                self._soon = 0
                if (self.isConnected) self._start()
            })
        }
        _stop() {
            if (this._end) this._end()
            this._end = null
        }
        _start() {
            this._stop()
            var self = this
            var num = function (k) {
                var v = parseFloat(self.getAttribute(k))
                return isNaN(v) ? NUM[k] : v
            }
            var str = function (k) {
                var v = self.getAttribute(k)
                return v == null ? STR[k] : v
            }
            var bool = function (k) {
                var v = self.getAttribute(k)
                return v == null ? BOOL[k] : !/^(false|0|no|off)$/i.test(v)
            }
            var multi = norm(str("multiple"))
            var names = pairs(str("multiple")).map(function (p) { return norm(p.name) })
            var isMulti = function (n) { return multi === "all" || multi === "true" || (multi !== "none" && names.indexOf(norm(n)) !== -1) }
            var chosen = pairs(str("filters"))
            var sorts = pairs(str("sort")).map(function (p) {
                var desc = p.value.charAt(0) === "-"
                var f = desc ? p.value.slice(1).trim() : p.value
                return {
                    label: p.name,
                    desc: desc,
                    get: f && function (el) {
                        var n = /^[.#\[]/.test(f)
                            ? qsa(el, f)[0]
                            : byName(el, "data-sort", f)[0] || byName(el, "data-filter", f)[0] || (norm(f) === "title" ? qsa(el, "h1,h2,h3,h4,h5,h6")[0] : null)
                        return n ? textOf(n) : ""
                    },
                }
            })
            if (this._state.sort >= sorts.length) this._state.sort = 0
            this._end = mount(this, this.shadowRoot, {
                items: str("items"),
                getFilters: function (items) {
                    var defs = chosen
                    if (!defs.length) {
                        var have = {}
                        defs = []
                        items.forEach(function (el) {
                            qsa(el, "[data-filter]").forEach(function (n) {
                                var name = n.getAttribute("data-filter").trim()
                                if (name && !have[norm(name)]) defs.push({ name: (have[norm(name)] = name), value: "" })
                            })
                        })
                    }
                    return defs.map(function (d) {
                        return {
                            label: d.name,
                            multiple: isMulti(d.name),
                            get: function (el) { return (d.value ? qsa(el, d.value) : byName(el, "data-filter", d.name)).map(textOf) },
                        }
                    })
                },
                sorts: sorts,
                canMove: true,
                separator: str("separator"),
                optionSort: str("option-sort"),
                height: num("height"), padding: num("padding"), radius: num("radius"), gap: num("gap"), fontSize: num("font-size"), fontFamily: str("font-family"),
                menuWidth: num("menu-width"), menuHeight: num("menu-height"), menuRadius: num("menu-radius"), menuBlur: num("menu-blur"), sheetBelow: num("sheet-below"),
                sortLabel: str("sort-label"), allLabel: str("all-label"), clearText: str("clear-text"),
                resultText: str("result-text"), resultAllText: str("result-all-text"), sheetButton: str("sheet-button"),
                emptyTitle: str("empty-title"), emptyText: str("empty-text"), emptyButton: str("empty-button"),
                theme: str("theme"),
                colors: {
                    btn: str("button-color"), btnHover: str("button-hover-color"), text: str("text-color"), muted: str("muted-color"), active: str("active-color"), activeText: str("active-text-color"),
                    menu: str("menu-color"), menuBorder: str("menu-border-color"), highlight: str("highlight-color"),
                },
                counts: bool("counts"), resultCount: bool("result-count"), noResults: bool("no-results"), saveInUrl: bool("save-in-url"), shadow: bool("shadow"), animate: bool("animate"),
            }, this._state)
        }
    }

    customElements.define("cms-dropdown-filter", CmsDropdownFilter)
})()
