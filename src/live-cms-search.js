/*!
 * Live CMS Search — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A search bar and category filter for any list of cards on your page:
 * a blog, portfolio, resource library, job board or directory. Visitors
 * type and the list filters instantly, with the matching words highlighted.
 * Category pills are built from the cards themselves, so new items and new
 * categories show up on their own. It shows a result count, a friendly
 * "no results" message, and keeps the search in the page address (?q= and
 * ?tag=) so a filtered list can be shared.
 * Mark each card with data-search-item (or name a CSS class in "items") and
 * its category text with data-search-category. It works with CMS lists from
 * Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML, and the
 * cards stay normal page content that Google can read. No libraries needed.
 *
 * Keyboard: press / or Ctrl K to jump to the search, Escape to clear it.
 * The result count is announced to screen readers as it changes.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("live-cms-search")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "height": 56, // px height of the search box
        "radius": 100, // px rounded corners of the search box (100 = pill)
        "font-size": 16, // px size of the search text
        "small-font-size": 14, // px size of the pills, count and messages
        "pill-height": 36, // px height of the category pills
        "pill-padding": 16, // px space left and right inside a pill
        "pill-radius": 100, // px rounded corners of the pills
        "pill-gap": 8, // px space between the pills
        "gap": 20, // px space between the search box, pills and messages
        "max-width": 640, // px width of the search box when align="center"
        "empty-radius": 20, // px rounded corners of the "no results" box
    }
    var STR = {
        "items": "[data-search-item]", // CSS selector of each card to filter, e.g. ".blog-card"
        "category": "[data-search-category]", // CSS selector of the category text inside a card; its words become the pills
        "search-in": "", // optional CSS selectors inside a card to search, separated by commas (empty = all text)
        "placeholder": "Search projects…",
        "match": "all", // all (every word must match) or any (one word is enough)
        "align": "left", // left or center
        "pill-sort": "count", // count (most used first), az (A to Z) or order (page order)
        "pill-overflow": "auto", // auto (wrap on wide screens, swipe in one row on phones), wrap or scroll
        "all-label": "All", // first pill that shows everything
        "group-label": "Filter by category", // read out by screen readers
        "result-text": "Showing {count} of {total}", // {count} and {total} are replaced
        "result-all-text": "{total} items", // when nothing is filtered
        "empty-title": "No results for “{query}”", // {query} is replaced
        "empty-title-no-query": "Nothing here yet", // when a pill has no items
        "empty-text": "Try a different word, or browse all categories.",
        "empty-button": "Clear search", // empty = no button
        "clear-label": "Clear search", // read out by screen readers for the × button
        "background": "#FFFFFF", // search box
        "text-color": "#141414",
        "placeholder-color": "#9A968E",
        "icon-color": "#8A8780",
        "border-color": "rgba(0, 0, 0, 0.08)",
        "focus-border-color": "rgba(0, 0, 0, 0.28)",
        "focus-glow": "rgba(0, 0, 0, 0.06)",
        "clear-color": "rgba(0, 0, 0, 0.06)", // × button
        "clear-hover-color": "rgba(0, 0, 0, 0.12)",
        "highlight-color": "rgba(255, 196, 0, 0.35)", // marks the matching words in the cards
        "pill-color": "#FFFFFF",
        "pill-hover-color": "#ECEAE4",
        "pill-border-color": "rgba(0, 0, 0, 0.06)",
        "pill-text-color": "#3A3833",
        "active-pill-color": "#141414",
        "active-pill-text-color": "#FFFFFF",
        "muted-color": "#8A8780", // result count and message text
        "empty-background": "rgba(255, 255, 255, 0.5)",
        "empty-border-color": "rgba(0, 0, 0, 0.12)",
        "font-family": "inherit",
    }
    var BOOL = {
        "shortcut": true, // press / or Ctrl K to search
        "save-in-url": true, // keep ?q= and ?tag= in the address so searches can be shared
        "highlight": true, // mark the matching words in the cards
        "pills": true, // show the category pills
        "show-counts": false, // show how many items each pill has
        "result-count": true, // show "Showing 4 of 12"
        "no-results": true, // show a message when nothing matches
        "shadow": true, // soft shadow under the search box
        "animate": true, // cards fade in as they come back, the active pill slides
    }

    var EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
    var uid = 0

    var CSS_TEXT = [
        ":host{display:block}",
        ":host([hidden]){display:none}",
        "*{box-sizing:border-box}",
        ".w{display:flex;flex-direction:column;align-items:stretch;gap:var(--gap);width:100%;font-family:var(--ff)}",
        ".center.w{align-items:center}",
        ".box{position:relative;display:flex;align-items:center;gap:12px;width:100%;height:var(--h);padding:0 var(--pr) 0 var(--pl);border-radius:var(--r);background:var(--bg);box-shadow:inset 0 0 0 1px var(--bd),0 0 0 0 var(--ring) var(--sh);transition:box-shadow .25s ease;cursor:text}",
        ".center .box{max-width:var(--mw)}",
        ".box.f{box-shadow:inset 0 0 0 1px var(--fbd),0 0 0 4px var(--ring) var(--sh)}",
        ".ic{display:flex;color:var(--icon);transition:color .25s ease}",
        ".f .ic{color:var(--tx)}",
        "input{flex:1 1 0px;min-width:0;height:100%;border:0;outline:0;background:transparent;padding:0;margin:0;color:var(--tx);font:inherit;font-size:var(--fs);line-height:1.4;-webkit-appearance:none;appearance:none}",
        "input::placeholder{color:var(--ph);opacity:1}",
        ".clr{flex:none;width:28px;height:28px;border-radius:100px;border:0;padding:0;display:flex;align-items:center;justify-content:center;background:var(--cf);color:var(--tx);cursor:pointer;transition:background .2s ease;animation:pop .2s " + EASE + "}",
        ".clr:hover{background:var(--ch)}",
        ".kbd{flex:none;min-width:24px;height:24px;padding:0 7px;border-radius:7px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px var(--bd);color:var(--icon);font:inherit;font-size:12px;line-height:1;animation:fade .2s ease}",
        ".clr[hidden],.kbd[hidden],.empty[hidden],.row[hidden],.pills[hidden],.meta[hidden]{display:none}",
        ".row{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;width:100%;min-width:0}",
        ".center .row,.narrow .row{flex-direction:column;flex-wrap:nowrap}",
        ".center .row{align-items:center;justify-content:center}",
        ".narrow:not(.center) .row{align-items:flex-start}",
        ".pills{position:relative;isolation:isolate;display:flex;flex-wrap:wrap;justify-content:flex-start;gap:var(--pg);min-width:0;max-width:100%;flex:1 1 0px;width:100%;scrollbar-width:none}",
        ".pills::-webkit-scrollbar{display:none}",
        ".center .pills{flex:0 1 auto;width:auto;justify-content:center}",
        ".narrow .pills{flex:0 0 auto}",
        ".scroll .pills{flex-wrap:nowrap;overflow-x:auto;padding-right:32px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent)}",
        ".p{position:relative;flex:none;height:var(--ph2);padding:0 var(--pp);border:0;border-radius:var(--prad);background:var(--pf);box-shadow:inset 0 0 0 1px var(--pb);cursor:pointer;color:var(--pt);white-space:nowrap;font:inherit;font-size:var(--sfs);line-height:1.4;transition:color .3s ease,background .2s ease;-webkit-tap-highlight-color:transparent}",
        ".p:hover{background:var(--phv)}",
        ".p[aria-pressed=true]{color:var(--pat)}",
        ".p>span{position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px}",
        ".p small{opacity:.5;font-size:.85em;font-variant-numeric:tabular-nums}",
        ".ind{position:absolute;z-index:1;left:0;top:0;border-radius:var(--prad);background:var(--paf);pointer-events:none}",
        ".anim .ind{transition:transform .4s " + EASE + ",width .4s " + EASE + ",height .4s " + EASE + "}",
        ".meta{flex:none;color:var(--mt);white-space:nowrap;font-size:var(--sfs);line-height:1.4;font-variant-numeric:tabular-nums}",
        ".empty{width:100%;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:56px 24px;border-radius:var(--er);background:var(--ebg);border:1px dashed var(--ebd);animation:rise .4s " + EASE + "}",
        ".eic{width:44px;height:44px;border-radius:100px;display:flex;align-items:center;justify-content:center;background:var(--pf);box-shadow:inset 0 0 0 1px var(--pb);color:var(--icon);margin-bottom:10px}",
        ".et{color:var(--tx);font-size:var(--fs);line-height:1.4;font-weight:500}",
        ".ex{color:var(--mt);font-size:var(--sfs);line-height:1.4;max-width:360px}",
        ".eb{margin-top:14px;height:var(--ph2);padding:0 calc(var(--pp) + 4px);border:0;border-radius:var(--prad);background:var(--paf);color:var(--pat);cursor:pointer;font:inherit;font-size:var(--sfs)}",
        "button:focus-visible{outline:2px solid var(--fbd);outline-offset:2px}",
        "@keyframes pop{from{opacity:0;transform:scale(.6)}}",
        "@keyframes fade{from{opacity:0}}",
        "@keyframes rise{from{opacity:0;transform:translateY(8px)}}",
        "@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}",
    ].join("\n")

    var SEARCH_ICON = function (size) {
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
    }
    var CLOSE_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:block"><path d="M6 6l12 12M18 6 6 18"/></svg>'

    // Lower case, no accents, single spaces: "Café  Déco" → "cafe deco"
    var norm = function (s) {
        return String(s || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ")
            .trim()
    }
    var fill = function (tpl, vars) {
        return String(tpl || "").replace(/\{(\w+)\}/g, function (m, k) {
            return k in vars ? String(vars[k]) : m
        })
    }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
        })
    }
    var qsa = function (root, sel) {
        try {
            return Array.prototype.slice.call(root.querySelectorAll(sel))
        } catch (e) {
            return [] // an invalid selector filters nothing instead of breaking the page
        }
    }
    var reduceMotion = function () {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    }

    // Text ranges of every search word inside the given elements (for highlighting)
    function collectRanges(roots, terms, out) {
        if (!terms.length) return
        roots.forEach(function (root) {
            var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
            var node = walker.nextNode()
            while (node) {
                var lower = node.data.toLowerCase()
                terms.forEach(function (t) {
                    var i = lower.indexOf(t)
                    while (i !== -1) {
                        var r = document.createRange()
                        r.setStart(node, i)
                        r.setEnd(node, i + t.length)
                        out.push(r)
                        i = lower.indexOf(t, i + t.length)
                    }
                })
                node = walker.nextNode()
            }
        })
    }

    class LiveCmsSearch extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._off = []
            this._query = ""
            this._tag = null
            this._hl = "cyc-hl-" + ++uid
        }
        connectedCallback() {
            // Read ?q= and ?tag= from the address once
            if (!this._readUrl) {
                this._readUrl = true
                var c = this._cfg()
                if (c["save-in-url"]) {
                    try {
                        var p = new URLSearchParams(window.location.search)
                        this._query = p.get("q") || ""
                        this._tag = p.get("tag") || null
                    } catch (e) {}
                }
            }
            this._render()
        }
        disconnectedCallback() {
            this._cleanup()
            // Put every card back
            qsa(document, "[data-cyc-hidden]").forEach(function (el) {
                el.style.display = ""
                el.removeAttribute("data-cyc-hidden")
            })
            try {
                if (window.CSS && CSS.highlights) CSS.highlights.delete(this._hl)
            } catch (e) {}
            if (this._hlStyle && this._hlStyle.parentNode) this._hlStyle.parentNode.removeChild(this._hlStyle)
            this._hlStyle = null
        }
        attributeChangedCallback() {
            if (this.isConnected && this._ready) this._render()
        }
        _cfg() {
            var c = {}
            var self = this
            Object.keys(NUM).forEach(function (k) {
                var v = parseFloat(self.getAttribute(k))
                c[k] = isFinite(v) ? v : NUM[k]
            })
            Object.keys(STR).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? STR[k] : v
            })
            Object.keys(BOOL).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? BOOL[k] : v !== "false"
            })
            return c
        }
        _on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts)
            this._off.push(function () {
                el.removeEventListener(type, fn, opts)
            })
        }
        _cleanup() {
            this._off.forEach(function (f) {
                f()
            })
            this._off = []
        }
        _render() {
            this._cleanup()
            this._ready = true
            var c = (this._c = this._cfg())
            var self = this
            var h = c.height
            var padL = Math.round(h * 0.34)
            var padR = Math.round(h * 0.2)
            var canHover = !!(window.matchMedia && window.matchMedia("(hover: hover)").matches)

            // Highlight colour: the marked words are page text, so this rule goes in the page's <head>
            if (!this._hlStyle) {
                this._hlStyle = document.createElement("style")
                document.head.appendChild(this._hlStyle)
            }
            this._hlStyle.textContent = "::highlight(" + this._hl + "){background-color:" + c["highlight-color"] + "}"

            var vars = [
                "--ff:" + c["font-family"], "--gap:" + c.gap + "px", "--h:" + h + "px", "--pl:" + padL + "px", "--pr:" + padR + "px",
                "--r:" + c.radius + "px", "--bg:" + c.background, "--bd:" + c["border-color"], "--fbd:" + c["focus-border-color"],
                "--ring:" + c["focus-glow"], "--sh:" + (c.shadow ? ",0 1px 2px rgba(0,0,0,0.04),0 12px 32px -16px rgba(0,0,0,0.18)" : " "),
                "--mw:" + c["max-width"] + "px", "--icon:" + c["icon-color"], "--tx:" + c["text-color"], "--ph:" + c["placeholder-color"],
                "--fs:" + c["font-size"] + "px", "--sfs:" + c["small-font-size"] + "px", "--cf:" + c["clear-color"], "--ch:" + c["clear-hover-color"],
                "--pg:" + c["pill-gap"] + "px", "--ph2:" + c["pill-height"] + "px", "--pp:" + c["pill-padding"] + "px", "--prad:" + c["pill-radius"] + "px",
                "--pf:" + c["pill-color"], "--pb:" + c["pill-border-color"], "--pt:" + c["pill-text-color"], "--phv:" + c["pill-hover-color"],
                "--paf:" + c["active-pill-color"], "--pat:" + c["active-pill-text-color"], "--mt:" + c["muted-color"],
                "--er:" + c["empty-radius"] + "px", "--ebg:" + c["empty-background"], "--ebd:" + c["empty-border-color"],
            ].join(";")

            this.shadowRoot.innerHTML =
                "<style>" + CSS_TEXT + "</style>" +
                '<div class="w' + (c.align === "center" ? " center" : "") + (c.animate ? " anim" : "") + '" style="' + esc(vars) + '">' +
                '<div class="box" role="search">' +
                '<span class="ic">' + SEARCH_ICON(Math.round(h * 0.33)) + "</span>" +
                '<input type="text" role="searchbox" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="' + esc(c.placeholder) + '" placeholder="' + esc(c.placeholder) + '">' +
                '<button type="button" class="clr" aria-label="' + esc(c["clear-label"]) + '" hidden>' + CLOSE_ICON + "</button>" +
                '<kbd class="kbd" aria-hidden="true" style="margin-right:' + Math.max(0, padL - padR - 4) + 'px" hidden>/</kbd>' +
                "</div>" +
                '<div class="row">' +
                '<div class="pills" role="group" aria-label="' + esc(c["group-label"]) + '" hidden><span class="ind" aria-hidden="true"></span></div>' +
                '<div class="meta" aria-live="polite"' + (c["result-count"] ? "" : " hidden") + "></div>" +
                "</div>" +
                '<div class="empty" hidden><span class="eic">' + SEARCH_ICON(18) + '</span><div class="et"></div>' +
                '<div class="ex">' + esc(c["empty-text"]) + "</div>" +
                (c["empty-button"] ? '<button type="button" class="eb">' + esc(c["empty-button"]) + "</button>" : "") +
                "</div></div>"

            var sr = this.shadowRoot
            var w = sr.querySelector(".w")
            var box = sr.querySelector(".box")
            var input = sr.querySelector("input")
            var clr = sr.querySelector(".clr")
            var kbd = sr.querySelector(".kbd")
            var row = sr.querySelector(".row")
            var pillsEl = sr.querySelector(".pills")
            var ind = sr.querySelector(".ind")
            var meta = sr.querySelector(".meta")
            var empty = sr.querySelector(".empty")
            var et = sr.querySelector(".et")
            var eb = sr.querySelector(".eb")
            input.value = this._query
            var focused = false
            var tagsKey = ""

            // ---- Search box ----
            var syncBox = function () {
                box.classList.toggle("f", focused)
                clr.hidden = !self._query
                kbd.hidden = !(c.shortcut && canHover && !focused && !self._query)
            }
            this._on(box, "mousedown", function (e) {
                if (e.target !== input) {
                    e.preventDefault()
                    input.focus()
                }
            })
            this._on(input, "focus", function () { focused = true; syncBox() })
            this._on(input, "blur", function () { focused = false; syncBox() })
            this._on(input, "input", function () { setQuery(input.value) })
            this._on(input, "keydown", function (e) {
                if (e.key === "Escape") {
                    if (self._query) setQuery("")
                    else input.blur()
                }
                if (e.key === "Enter") input.blur()
            })
            this._on(clr, "mousedown", function (e) { e.preventDefault() })
            this._on(clr, "click", function () {
                setQuery("")
                input.focus()
            })
            if (eb)
                this._on(eb, "click", function () {
                    self._tag = null
                    setQuery("")
                    input.focus()
                })

            // "/" or Cmd/Ctrl + K focuses the search
            if (c.shortcut)
                this._on(window, "keydown", function (e) {
                    var t = e.composedPath ? e.composedPath()[0] : e.target
                    var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)
                    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K"))) {
                        e.preventDefault()
                        input.focus()
                    }
                })

            // ---- Address (?q= and ?tag=): no reload, no extra history entries ----
            var urlTimer = 0
            var syncUrl = function () {
                if (!c["save-in-url"]) return
                clearTimeout(urlTimer)
                urlTimer = setTimeout(function () {
                    try {
                        var url = new URL(window.location.href)
                        if (self._query.trim()) url.searchParams.set("q", self._query.trim())
                        else url.searchParams.delete("q")
                        if (self._tag) url.searchParams.set("tag", self._tag)
                        else url.searchParams.delete("tag")
                        if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url.href)
                    } catch (e) {}
                }, 250)
            }
            this._off.push(function () { clearTimeout(urlTimer) })

            var setQuery = function (q) {
                self._query = q
                if (input.value !== q) input.value = q
                syncBox()
                syncUrl()
                schedule()
            }
            var setTag = function (t) {
                self._tag = t
                syncUrl()
                schedule()
            }

            // ---- Pills ----
            var placed = false
            var placeInd = function (instant) {
                var on = pillsEl.querySelector('.p[aria-pressed="true"]')
                if (!on || !on.offsetWidth) {
                    ind.style.opacity = "0"
                    placed = false
                    return
                }
                // The first placement never slides in from the corner
                if (!placed) instant = true
                placed = true
                if (instant) w.classList.remove("anim")
                ind.style.opacity = "1"
                ind.style.width = on.offsetWidth + "px"
                ind.style.height = on.offsetHeight + "px"
                ind.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)"
                // In the one-row swipe layout, bring the selected pill into view
                if (pillsEl.scrollWidth > pillsEl.clientWidth) {
                    var l = on.offsetLeft, r = l + on.offsetWidth + 32
                    if (l < pillsEl.scrollLeft) pillsEl.scrollLeft = Math.max(0, l - 16)
                    else if (r > pillsEl.scrollLeft + pillsEl.clientWidth) pillsEl.scrollLeft = r - pillsEl.clientWidth
                }
                if (instant && c.animate) {
                    void ind.offsetWidth
                    w.classList.add("anim")
                }
            }
            var renderPills = function (list, total) {
                var all = [{ label: c["all-label"], count: total, all: true }].concat(list)
                Array.prototype.slice.call(pillsEl.querySelectorAll(".p")).forEach(function (b) { b.remove() })
                all.forEach(function (t) {
                    var b = document.createElement("button")
                    b.type = "button"
                    b.className = "p"
                    if (!t.all) b.setAttribute("data-tag", t.label)
                    b.innerHTML = "<span>" + esc(t.label) + (c["show-counts"] ? "<small>" + t.count + "</small>" : "") + "</span>"
                    self._on(b, "click", function () {
                        var active = b.getAttribute("aria-pressed") === "true"
                        setTag(t.all || active ? null : t.label)
                    })
                    pillsEl.appendChild(b)
                })
            }
            var markPills = function () {
                var tagN = self._tag ? norm(self._tag) : ""
                Array.prototype.forEach.call(pillsEl.querySelectorAll(".p"), function (b) {
                    var label = b.getAttribute("data-tag")
                    var active = label == null ? !tagN : norm(label) === tagN
                    b.setAttribute("aria-pressed", active ? "true" : "false")
                })
                placeInd(false)
            }

            // ---- Narrow layout (phones), measured on the search bar itself ----
            var layoutWidth = function () {
                var narrow = self.offsetWidth < 600
                w.classList.toggle("narrow", narrow)
                w.classList.toggle("scroll", c["pill-overflow"] === "scroll" || (c["pill-overflow"] === "auto" && narrow))
                placeInd(true)
            }
            if (window.ResizeObserver) {
                var ro = new ResizeObserver(layoutWidth)
                ro.observe(this)
                this._off.push(function () { ro.disconnect() })
            }

            // ---- The filter: shows or hides every card on the page ----
            var fields = c["search-in"].split(",").map(function (s) { return s.trim() }).filter(Boolean)
            var hlReg = c.highlight && window.CSS && CSS.highlights && typeof window.Highlight === "function" ? CSS.highlights : null
            if (!hlReg) {
                try {
                    if (window.CSS && CSS.highlights) CSS.highlights.delete(this._hl)
                } catch (e) {}
            }
            var raf = 0
            var run = function () {
                raf = 0
                var q = self._query
                var terms = norm(q).split(" ").filter(Boolean)
                var rawTerms = q.toLowerCase().split(/\s+/).filter(Boolean)
                var tagN = self._tag ? norm(self._tag) : ""
                var found = qsa(document, c.items).filter(function (el) {
                    return !self.contains(el)
                })
                // Only the outermost match counts as a card
                var items = found.filter(function (el) {
                    return !found.some(function (o) { return o !== el && o.contains(el) })
                })
                var counts = new Map()
                var ranges = []
                var shown = 0
                var animate = c.animate && !reduceMotion()
                items.forEach(function (el, i) {
                    var labels = qsa(el, c.category)
                        .map(function (t) { return (t.textContent || "").trim() })
                        .filter(Boolean)
                    labels.forEach(function (label) {
                        var k = norm(label)
                        var e = counts.get(k)
                        if (e) e.count++
                        else counts.set(k, { label: label, count: 1, first: i })
                    })
                    var roots = fields.length
                        ? fields.reduce(function (a, s) { return a.concat(qsa(el, s)) }, [])
                        : [el]
                    var text = norm(roots.map(function (r) { return r.textContent || "" }).join(" "))
                    var tagOk = !tagN || labels.some(function (t) { return norm(t) === tagN })
                    var textOk = !terms.length || (c.match === "any"
                        ? terms.some(function (t) { return text.indexOf(t) !== -1 })
                        : terms.every(function (t) { return text.indexOf(t) !== -1 }))
                    var hidden = el.getAttribute("data-cyc-hidden") === "1"
                    if (tagOk && textOk) {
                        shown++
                        if (hidden) {
                            el.style.display = ""
                            el.removeAttribute("data-cyc-hidden")
                            if (animate && el.animate)
                                el.animate(
                                    [{ opacity: 0, transform: "translateY(12px) scale(0.98)" }, { opacity: 1, transform: "none" }],
                                    { duration: 450, easing: EASE }
                                )
                        }
                        if (hlReg) collectRanges(roots, rawTerms, ranges)
                    } else if (!hidden) {
                        el.style.display = "none"
                        el.setAttribute("data-cyc-hidden", "1")
                    }
                })
                if (hlReg) {
                    if (ranges.length) {
                        var hl = new window.Highlight()
                        ranges.forEach(function (r) { hl.add(r) })
                        hlReg.set(self._hl, hl)
                    } else hlReg.delete(self._hl)
                }

                // Pills from the categories, most used first (or A to Z / page order)
                var list = Array.from(counts.values())
                if (c["pill-sort"] === "az") list.sort(function (a, b) { return a.label.localeCompare(b.label) })
                else if (c["pill-sort"] === "order") list.sort(function (a, b) { return a.first - b.first })
                else list.sort(function (a, b) { return b.count - a.count || a.first - b.first })
                var key = JSON.stringify([items.length, list.map(function (t) { return [t.label, t.count] })])
                if (key !== tagsKey) {
                    tagsKey = key
                    renderPills(list, items.length)
                }
                pillsEl.hidden = !c.pills || !list.length
                row.hidden = pillsEl.hidden && !c["result-count"]
                markPills()

                // Result count
                var total = items.length
                meta.textContent = shown === total && !q.trim() && !self._tag
                    ? fill(c["result-all-text"], { count: shown, total: total })
                    : fill(c["result-text"], { count: shown, total: total })

                // No results
                var isEmpty = c["no-results"] && total > 0 && shown === 0
                if (isEmpty) et.textContent = q.trim() ? fill(c["empty-title"], { query: q.trim() }) : c["empty-title-no-query"]
                empty.hidden = !isEmpty
            }
            var schedule = function () {
                if (!raf) raf = requestAnimationFrame(run)
            }
            this._off.push(function () { cancelAnimationFrame(raf) })

            // New cards (CMS paging, "load more", late content) are picked up on their own
            if (window.MutationObserver) {
                var mo = new MutationObserver(schedule)
                mo.observe(document.body, { childList: true, subtree: true })
                this._off.push(function () { mo.disconnect() })
            }
            if (document.readyState === "loading") this._on(document, "DOMContentLoaded", schedule)

            syncBox()
            layoutWidth()
            run()
        }
    }

    customElements.define("live-cms-search", LiveCmsSearch)
})()
