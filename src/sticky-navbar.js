/*!
 * Sticky Navbar — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A sticky navigation bar that changes style on scroll. At the top of the
 * page it is a see-through, full-width bar; after a short scroll it turns
 * into a floating, blurred bar ("on-scroll": float) or a solid full-width
 * bar with a thin line under it ("on-scroll": bar). It can also hide while
 * you scroll down and come back when you scroll up ("hide-on-scroll").
 * On phones and tablets the links fold into a menu button that opens a
 * full-screen menu (closes on a tap, the close button or Escape).
 * The links are plain <a> tags inside the element, so Google can read them.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * Accessibility: a real <nav> with a labelled menu button; the open menu
 * locks the page and takes keyboard focus. With "Reduce motion" turned on,
 * the changes happen without animation.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("sticky-navbar")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "logo-size": 20, // px height of the logo image, or size of the logo text
        "link-gap": 32, // px space between the links
        "height": 72, // px height at the top of the page
        "scrolled-height": 56, // px height after scrolling
        "max-width": 1200, // px width of the content at the top of the page
        "float-width": 760, // px width of the floating bar
        "top-gap": 12, // px space above the floating bar
        "padding": 24, // px space left and right inside the bar
        "radius": 999, // px rounded corners of the floating bar (999 = pill)
        "blur": 16, // px background blur after scrolling (0 = none)
        "scroll-start": 40, // px scrolled before the style changes
        "menu-below": 810, // px below this width the links fold into the menu button
        "duration": 450, // ms speed of the change
    }
    var STR = {
        "logo-text": "Studio", // logo as text (also the image's alt text)
        "logo-image": "", // logo image address; empty = use the logo text
        "logo-link": "/", // where the logo links to
        "button-text": "Get started", // empty = no button
        "button-link": "#",
        "on-scroll": "float", // float (floating rounded bar) or bar (full width)
        "position": "fixed", // fixed (stays at the top) or static (stays where you put it)
        "text-color": "#FFFFFF",
        "background": "rgba(0, 0, 0, 0)", // at the top of the page
        "scrolled-text-color": "#FFFFFF",
        "scrolled-background": "rgba(17, 17, 19, 0.72)",
        "border-color": "rgba(255, 255, 255, 0.12)", // outline after scrolling, lines in the menu
        "button-color": "#FFFFFF",
        "button-text-color": "#000000",
        "menu-background": "#000000", // full-screen phone menu
        "menu-text-color": "#FFFFFF",
        "font-family": "inherit",
    }
    var BOOL = {
        "hide-on-scroll": false, // hide while scrolling down, show when scrolling up
        "shadow": true, // soft shadow under the floating bar
    }

    var E = "cubic-bezier(.2,.8,.2,1)"

    function css(bp) {
        return [
            ":host{display:block;position:fixed;top:0;left:0;right:0;z-index:1000;pointer-events:none;transition:transform var(--d) " + E + "}",
            ':host([position="static"]){position:relative}',
            "*{box-sizing:border-box}",
            ".w{font-family:var(--ff);font-size:15px;font-weight:500;letter-spacing:-.01em;line-height:1}",
            ".root{container-type:inline-size;display:flex;justify-content:center;transition:padding var(--d) " + E + "}",
            ".f.root{padding-top:var(--tg)}",
            ".bar{pointer-events:auto;display:flex;justify-content:center;width:100%;max-width:100%;height:var(--h);color:var(--fg);background:var(--bg);border-radius:0;box-shadow:none;",
            "  transition:width var(--d) " + E + ",height var(--d) " + E + ",border-radius var(--d) " + E + ",background-color var(--d) ease,color var(--d) ease,box-shadow var(--d) ease,-webkit-backdrop-filter var(--d) ease,backdrop-filter var(--d) ease}",
            ".s .bar{height:var(--hs);color:var(--sfg);background:var(--sbg);-webkit-backdrop-filter:var(--bf);backdrop-filter:var(--bf);box-shadow:inset 0 -1px 0 var(--bd)}",
            ".f .bar{border-radius:var(--rad);box-shadow:var(--fsh)}",
            ".in{display:flex;align-items:center;gap:24px;width:100%;max-width:var(--mw);height:100%;padding:0 var(--px)}",
            ".f .in{max-width:none}",
            ".lg{flex:1 1 0;min-width:0;display:flex;align-items:center}",
            ".lg a{display:inline-flex;align-items:center;min-width:0;color:inherit;text-decoration:none}",
            ".lt{font-size:var(--ls);font-weight:600;letter-spacing:-.02em;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            ".li{display:block;height:var(--ls);width:auto;max-width:160px;object-fit:contain}",
            ".nl{display:flex;align-items:center;gap:var(--gap);list-style:none;margin:0;padding:0}",
            ".nl a{color:inherit;text-decoration:none;opacity:.72;white-space:nowrap;transition:opacity .2s ease}",
            ".nl a:hover,.nl a:focus-visible{opacity:1}",
            ".ac{flex:1 1 0;display:flex;align-items:center;justify-content:flex-end;gap:8px}",
            ".bt{display:inline-flex;align-items:center;justify-content:center;height:var(--bh);padding:0 18px;border-radius:999px;background:var(--bc);color:var(--bfg);text-decoration:none;font-weight:500;white-space:nowrap;transition:opacity .2s ease,height var(--d) " + E + "}",
            ".s .bt{height:var(--bhs)}",
            ".bt:hover{opacity:.85}",
            ".tg{display:none;flex-direction:column;align-items:center;justify-content:center;gap:5px;width:40px;height:40px;margin-right:-8px;padding:0;border:0;background:transparent;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
            ".tg span{display:block;width:18px;height:1.5px;border-radius:2px;background:currentColor}",
            "a:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:8px}",
            // phones and tablets: the links fold into the menu button
            "@container (max-width:" + Math.max(0, bp - 1) + "px){.nl{display:none}.tg{display:inline-flex}.lg,.ac{flex:1 1 auto}}",
            "@container (max-width:479px){.ac .bt{display:none}}",
            // full-screen menu
            ".menu{pointer-events:auto;position:fixed;inset:0;z-index:1;display:flex;flex-direction:column;padding:0 var(--px) max(32px,env(safe-area-inset-bottom));overflow-y:auto;",
            "  background:var(--mbg);color:var(--mfg);opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}",
            ".menu.open{opacity:1;visibility:visible;transition:opacity .3s ease}",
            ".mh{flex:none;display:flex;align-items:center;justify-content:space-between;gap:16px;height:var(--h)}",
            ".x{position:relative;flex:none;width:40px;height:40px;margin-right:-8px;padding:0;border:0;background:transparent;color:inherit;cursor:pointer}",
            ".x span{position:absolute;left:11px;top:19px;width:18px;height:1.5px;border-radius:2px;background:currentColor}",
            ".x span:first-child{transform:rotate(45deg)}.x span:last-child{transform:rotate(-45deg)}",
            ".menu ul{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column}",
            ".menu li{border-bottom:1px solid var(--bd)}",
            ".menu ul a{display:block;padding:16px 0;font-size:28px;font-weight:500;letter-spacing:-.02em;line-height:1.2;color:inherit;text-decoration:none}",
            ".menu li,.mb{opacity:0;transform:translateY(12px);transition:opacity .4s ease,transform .5s " + E + "}",
            ".menu.open li,.menu.open .mb{opacity:1;transform:none}",
            ".mb{margin-top:auto;padding-top:32px}",
            ".mb a{display:flex;align-items:center;justify-content:center;height:52px;border-radius:999px;background:var(--bc);color:var(--bfg);text-decoration:none;font-weight:500}",
            // reduce motion: no animation
            "@media (prefers-reduced-motion:reduce){:host,*{transition-duration:0s!important;transition-delay:0s!important}}",
        ].join("\n")
    }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
        })
    }
    function safeLink(u) {
        u = String(u || "").trim()
        return /^\s*(javascript|data|vbscript):/i.test(u) ? "" : u
    }

    class StickyNavbar extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._off = []
            this._open = false
            this._hidden = false
            this._scrolled = false
            this._w = 0
        }
        connectedCallback() {
            this._render()
            // Re-render when the links inside are changed
            var self = this
            if (!this._mo && window.MutationObserver) {
                this._mo = new MutationObserver(function () {
                    self._render()
                })
                this._mo.observe(this, { childList: true, subtree: true, characterData: true })
            }
        }
        disconnectedCallback() {
            this._cleanup()
            if (this._mo) this._mo.disconnect()
            this._mo = null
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
        _cleanup() {
            this._lock(false)
            this._open = false
            this._off.forEach(function (f) {
                f()
            })
            this._off = []
        }
        _on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts)
            this._off.push(function () {
                el.removeEventListener(type, fn, opts)
            })
        }
        _lock(on) {
            var html = document.documentElement
            if (on && !this._locked) {
                this._prevOverflow = html.style.overflow
                html.style.overflow = "hidden"
                this._locked = true
            } else if (!on && this._locked) {
                html.style.overflow = this._prevOverflow || ""
                this._locked = false
            }
        }
        _render() {
            this._cleanup()
            this._ready = true
            var c = (this._c = this._cfg())
            var self = this

            // Links: the <a> tags written inside <sticky-navbar>
            var links = Array.prototype.filter
                .call(this.children, function (el) {
                    return el.tagName === "A"
                })
                .map(function (a) {
                    return {
                        label: (a.textContent || "").trim(),
                        href: safeLink(a.getAttribute("href")) || "#",
                        blank: a.getAttribute("target") === "_blank",
                    }
                })
                .filter(function (l) {
                    return l.label
                })
            var link = function (l, cls) {
                return '<a href="' + esc(l.href) + '"' + (cls ? ' class="' + cls + '"' : "") + (l.blank ? ' target="_blank" rel="noopener"' : "") + ">" + esc(l.label) + "</a>"
            }

            var img = safeLink(c["logo-image"])
            var logo =
                '<div class="lg"><a href="' + esc(safeLink(c["logo-link"]) || "/") + '"' + (img || c["logo-text"] ? "" : ' aria-label="Home"') + ">" +
                (img ? '<img class="li" src="' + esc(img) + '" alt="' + esc(c["logo-text"] || "Logo") + '">' : '<span class="lt">' + esc(c["logo-text"]) + "</span>") +
                "</a></div>"
            var btn = c["button-text"] ? { label: c["button-text"], href: safeLink(c["button-link"]) || "#" } : null
            var h = c.height, hs = c["scrolled-height"]
            var vars = [
                "--d:" + c.duration + "ms", "--h:" + h + "px", "--hs:" + hs + "px",
                "--fg:" + c["text-color"], "--bg:" + c.background,
                "--sfg:" + c["scrolled-text-color"], "--sbg:" + c["scrolled-background"], "--bd:" + c["border-color"],
                "--bf:" + (c.blur > 0 ? "blur(" + c.blur + "px)" : "none"), "--rad:" + c.radius + "px",
                "--fsh:inset 0 0 0 1px " + c["border-color"] + (c.shadow ? ", 0 8px 32px rgba(0, 0, 0, 0.24)" : ""),
                "--mw:" + c["max-width"] + "px", "--px:" + c.padding + "px", "--ls:" + c["logo-size"] + "px",
                "--gap:" + c["link-gap"] + "px", "--tg:" + c["top-gap"] + "px",
                "--bh:" + Math.max(28, Math.min(40, h - 16)) + "px", "--bhs:" + Math.max(28, Math.min(40, hs - 16)) + "px",
                "--bc:" + c["button-color"], "--bfg:" + c["button-text-color"],
                "--mbg:" + c["menu-background"], "--mfg:" + c["menu-text-color"], "--ff:" + c["font-family"],
            ].join(";")

            this.shadowRoot.innerHTML =
                "<style>" + css(c["menu-below"]) + "</style>" +
                '<div class="w" style="' + esc(vars) + '">' +
                '<div class="root"><nav class="bar" aria-label="Main"><div class="in">' +
                logo +
                (links.length ? '<ul class="nl">' + links.map(function (l) { return "<li>" + link(l) + "</li>" }).join("") + "</ul>" : "") +
                '<div class="ac">' +
                (btn ? link(btn, "bt") : "") +
                (links.length || btn ? '<button type="button" class="tg" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>' : "") +
                "</div></div></nav></div>" +
                '<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu">' +
                '<div class="mh">' + logo + '<button type="button" class="x" aria-label="Close menu"><span></span><span></span></button></div>' +
                "<ul>" + links.map(function (l, i) { return '<li style="--i:' + i + '">' + link(l) + "</li>" }).join("") + "</ul>" +
                (btn ? '<div class="mb">' + link(btn) + "</div>" : "") +
                "</div></div>"

            var sr = this.shadowRoot
            var root = sr.querySelector(".root")
            var bar = sr.querySelector(".bar")
            var menu = sr.querySelector(".menu")
            var tg = sr.querySelector(".tg")
            var items = menu.querySelectorAll("li, .mb")
            this._els = { root: root, bar: bar, menu: menu, tg: tg }

            // Menu
            var setOpen = function (v) {
                self._open = v
                menu.classList.toggle("open", v)
                // links appear one after another
                for (var i = 0; i < items.length; i++) items[i].style.transitionDelay = v ? 60 + i * 40 + "ms" : "0ms"
                if (tg) tg.setAttribute("aria-expanded", v ? "true" : "false")
                self._lock(v)
                self._update()
                if (v) {
                    var first = menu.querySelector("ul a")
                    setTimeout(function () {
                        if (self._open && first) first.focus()
                    }, 60)
                } else if (tg && sr.activeElement && menu.contains(sr.activeElement)) tg.focus()
            }
            this._setOpen = setOpen
            if (tg) this._on(tg, "click", function () { setOpen(true) })
            this._on(sr.querySelector(".x"), "click", function () { setOpen(false) })
            Array.prototype.forEach.call(menu.querySelectorAll("a"), function (a) {
                self._on(a, "click", function () { setOpen(false) })
            })
            this._on(document, "keydown", function (e) {
                if (e.key === "Escape" && self._open) setOpen(false)
            })

            // Width: the floating bar animates between real pixel widths
            if (window.ResizeObserver) {
                var ro = new ResizeObserver(function (entries) {
                    self._w = entries[0].contentRect.width
                    if (self._open && self._w >= c["menu-below"]) setOpen(false)
                    self._update()
                })
                ro.observe(this)
                this._off.push(function () { ro.disconnect() })
            }

            // Scroll: change style past "scroll-start"; optionally hide while scrolling down
            var anchor = window.scrollY
            var raf = 0
            var run = function () {
                raf = 0
                var y = Math.max(0, window.scrollY)
                self._scrolled = y > c["scroll-start"]
                if (!c["hide-on-scroll"] || y <= c["scroll-start"]) {
                    self._hidden = false
                    anchor = y
                } else {
                    var d = y - anchor
                    if (Math.abs(d) >= 8) {
                        self._hidden = d > 0 && y > Math.max(c["scroll-start"], h * 2)
                        anchor = y
                    }
                }
                self._update()
            }
            this._on(window, "scroll", function () {
                if (!raf) raf = requestAnimationFrame(run)
            }, { passive: true })
            this._off.push(function () { cancelAnimationFrame(raf) })
            run()
        }
        _update() {
            var els = this._els, c = this._c
            if (!els) return
            var s = this._scrolled
            var f = s && c["on-scroll"] !== "bar"
            els.root.classList.toggle("s", s)
            els.root.classList.toggle("f", f)
            var w = this._w || this.getBoundingClientRect().width
            els.bar.style.width = w ? (f ? Math.max(0, Math.min(c["float-width"], w - c["top-gap"] * 2)) : w) + "px" : "100%"
            this.style.transform = this._hidden && !this._open ? "translateY(calc(-100% - 8px))" : ""
        }
    }

    customElements.define("sticky-navbar", StickyNavbar)
})()
