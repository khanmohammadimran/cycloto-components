/*!
 * Spotlight Overlay — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A cursor spotlight for any section. The section is covered in shade and a
 * soft light follows the mouse, so visitors discover what is underneath.
 * Wrap your section in the tag, or place the empty tag inside a section and it
 * covers that section. Text, images, buttons and links stay normal page content
 * and stay clickable. Size, soft edge, blur in the dark, brightness, colour tint
 * and a custom cursor are all settings. On phones the light moves by itself and
 * follows a finger. Works on any website: Webflow, WordPress, Shopify,
 * Squarespace or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("spotlight-overlay")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "size": 220, // px radius of the light
        "spread": 30, // % of the light that is fully clear
        "fade": 90, // % length of the soft edge (0 = hard edge)
        "intensity": 100, // % how clear the middle of the light is
        "smoothness": 60, // 0 = sticks to the cursor, 100 = follows lazily
        "phone-size": 70, // % size of the light when the section is narrow
        "blur": 0, // px blur outside the light
        "boost": 15, // % brighter inside the light, in the section's own colours
        "tint-amount": 0, // % of the tint colour (0 = none)
        "glow-size": 110, // % size of the brighter area
        "cursor-size": 28, // px
        "cursor-on-links": 150, // % size of the cursor over links and buttons
        "layer": 5, // stacking order (z-index) of the shade above the section
    }
    var STR = {
        "cover": "", // only for an empty tag: a CSS selector of the section to cover, e.g. ".hero". Empty = the section around the tag
        "on-leave": "center", // when the mouse leaves: center, stay, open (show the whole section) or close (all dark)
        "shade-color": "rgba(6, 6, 6, 0.86)", // use transparency to let some content show in the dark
        "tint-color": "#FFE6C7", // used when tint-amount is above 0
        "cursor": "crosshair", // crosshair, ring, dot, image or off
        "cursor-image": "", // image link for cursor="image"
        "cursor-color": "#FFFFFF",
        "touch": "auto", // phones: auto (moves by itself and follows a finger), finger or off (no shade)
    }
    var BOOL = {
        "cursor-outline": true, // thin dark edge so the cursor shows on light and dark areas
    }

    // ---------- Small helpers ----------
    function clamp01(v) {
        return Math.min(1, Math.max(0, v))
    }
    function smooth(t) {
        return t * t * (3 - 2 * t)
    }
    function media(q) {
        return window.matchMedia ? window.matchMedia(q) : { matches: false }
    }
    function listen(mq, on, fn) {
        if (mq.addEventListener) mq[on ? "addEventListener" : "removeEventListener"]("change", fn)
    }

    // Hides the normal cursor while the custom one shows, inside the overlay's own
    // section only. Several overlays can share a page, so remember who hides it
    // where. The mark and the style leave the page when no overlay needs them.
    var HIDE = "data-spotlight-cursor"
    var hiding = new Map()
    var hideStyle = null
    function hideCursor(who, section) {
        var before = hiding.get(who) || null
        if (before === section) return
        if (section) hiding.set(who, section)
        else hiding.delete(who)
        if (before && Array.from(hiding.values()).indexOf(before) < 0) before.removeAttribute(HIDE)
        if (section) section.setAttribute(HIDE, "")
        if (hiding.size > 0 && !hideStyle) {
            hideStyle = document.createElement("style")
            hideStyle.textContent = "[" + HIDE + "],[" + HIDE + "] *{cursor:none!important}"
            document.head.appendChild(hideStyle)
        } else if (hiding.size === 0 && hideStyle) {
            hideStyle.remove()
            hideStyle = null
        }
    }

    // ---------- Styles inside the component ----------
    var LAYER_CSS =
        ".root{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}" +
        ".root div{pointer-events:none}" +
        ".l{position:absolute;inset:0}" +
        ".boost,.tint{opacity:0}" +
        ".cur{position:absolute;left:0;top:0;opacity:0;transition:opacity .2s ease}" +
        ".cur>div{transform:translate(-50%,-50%);transition:transform .25s cubic-bezier(.3,.7,.2,1)}" +
        ".cur svg,.cur img,.cur span{display:block;overflow:visible}" +
        ".cur span{border-radius:50%}"
    var LAYER_HTML =
        '<div class="root" part="overlay" aria-hidden="true">' +
        '<div class="l boost"></div><div class="l tint"></div><div class="l shade"></div>' +
        '<div class="cur"><div></div></div></div>'

    // ---------- The component ----------
    class SpotlightOverlay extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._step = this._step.bind(this)
            this._wake = this._wake.bind(this)
            this._move = this._move.bind(this)
            this._scroll = this._scroll.bind(this)
            this._out = this._out.bind(this)
            this._touch = this._touch.bind(this)
            this._touchEnd = this._touchEnd.bind(this)
            this._start = this._start.bind(this)
        }

        // Read one setting, falling back to its default.
        _num(name) {
            var v = parseFloat(this.getAttribute(name))
            return isFinite(v) ? v : NUM[name]
        }
        _str(name) {
            var v = this.getAttribute(name)
            return v === null ? STR[name] : v.trim()
        }
        _bool(name) {
            var v = this.getAttribute(name)
            return v === null ? BOOL[name] : v !== "false"
        }

        connectedCallback() {
            // The content inside the tag may still be loading
            if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", this._start, { once: true })
            else this._start()
        }

        disconnectedCallback() {
            document.removeEventListener("DOMContentLoaded", this._start)
            this._stop()
        }

        attributeChangedCallback(name) {
            if (!this._root) return
            if (name === "cover") {
                this._stop()
                this._start()
                return
            }
            this._apply()
            this._wake()
        }

        // The section an empty tag should cover: the "cover" setting, or the
        // closest box around the tag that holds something else too. (Website
        // builders often put an embed inside a wrapper of its own.)
        _section() {
            var sel = this._str("cover")
            if (sel) {
                try {
                    return this.closest(sel) || document.querySelector(sel)
                } catch (e) {
                    return null
                }
            }
            var box = this.parentElement
            var inner = this
            while (box && box !== document.body) {
                var more = Array.prototype.some.call(box.childNodes, function (n) {
                    if (n === inner) return false
                    if (n.nodeType === 3) return n.textContent.trim()
                    return n.nodeType === 1 && !/^(STYLE|SCRIPT|LINK|META|TEMPLATE|NOSCRIPT)$/.test(n.tagName)
                })
                if (more) return box
                inner = box
                box = box.parentElement
            }
            return null
        }

        _start() {
            if (!this.isConnected || this._root) return
            var shadow = this.shadowRoot
            var wraps = this.children.length > 0
            if (wraps) {
                shadow.innerHTML =
                    "<style>:host{display:block;position:relative}" + LAYER_CSS + "</style><slot></slot>" + LAYER_HTML
                this._root = shadow.querySelector(".root")
            } else {
                shadow.innerHTML = "<style>:host{display:none}</style>"
                var section = this._section()
                if (!section) return
                // The section must be the box the shade is measured from
                if (getComputedStyle(section).position === "static") {
                    this._fixed = { el: section, was: section.style.position }
                    section.style.position = "relative"
                }
                var holder = document.createElement("div")
                holder.setAttribute("data-spotlight-layer", "")
                holder.style.cssText = "position:absolute;inset:0;margin:0;padding:0;border-radius:inherit;pointer-events:none"
                holder.attachShadow({ mode: "open" }).innerHTML = "<style>" + LAYER_CSS + "</style>" + LAYER_HTML
                section.appendChild(holder)
                this._holder = holder
                this._root = holder.shadowRoot.querySelector(".root")
            }
            var root = this._root
            this._shade = root.querySelector(".shade")
            this._boost = root.querySelector(".boost")
            this._tint = root.querySelector(".tint")
            this._cur = root.querySelector(".cur")
            this._reduce = media("(prefers-reduced-motion: reduce)")
            this._hoverQ = media("(hover: hover) and (pointer: fine)")
            this._s = {
                x: -1, y: -1, // where the light is
                tx: -1, ty: -1, // where it is going
                cx: 0, cy: 0, // the custom cursor
                presence: 1, // how open the light is (0 = closed)
                cover: 1, // how strong the shade is (0 = section fully visible)
                active: false, hover: false, overLink: false,
            }
            // "open" and "no shade" start as they rest, without a dark flash
            if (this._str("on-leave") === "open" || this._noShade()) this._s.cover = 0
            if (this._str("on-leave") === "close") this._s.presence = 0
            this._raf = 0
            this._last = 0
            this._touchUntil = 0
            this._px = this._py = -1
            this._t0 = performance.now()
            this._visible = true
            this._apply()
            this._paint()

            window.addEventListener("pointermove", this._move, { passive: true })
            window.addEventListener("scroll", this._scroll, { passive: true, capture: true })
            document.documentElement.addEventListener("pointerleave", this._out)
            window.addEventListener("blur", this._out)
            window.addEventListener("touchstart", this._touch, { passive: true })
            window.addEventListener("touchmove", this._touch, { passive: true })
            window.addEventListener("touchend", this._touchEnd, { passive: true })
            window.addEventListener("touchcancel", this._touchEnd, { passive: true })
            listen(this._reduce, true, this._wake)
            listen(this._hoverQ, true, this._wake)

            var self = this
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(function (entries) {
                    self._visible = entries[entries.length - 1].isIntersecting
                    if (self._visible) self._wake()
                    else {
                        cancelAnimationFrame(self._raf)
                        self._raf = self._last = 0
                    }
                })
                this._io.observe(root)
            }
            if (window.ResizeObserver) {
                this._ro = new ResizeObserver(this._wake)
                this._ro.observe(root)
            }
            this._wake()
        }

        _stop() {
            if (!this._root) return
            cancelAnimationFrame(this._raf)
            this._raf = 0
            hideCursor(this, null)
            window.removeEventListener("pointermove", this._move)
            window.removeEventListener("scroll", this._scroll, { capture: true })
            document.documentElement.removeEventListener("pointerleave", this._out)
            window.removeEventListener("blur", this._out)
            window.removeEventListener("touchstart", this._touch)
            window.removeEventListener("touchmove", this._touch)
            window.removeEventListener("touchend", this._touchEnd)
            window.removeEventListener("touchcancel", this._touchEnd)
            listen(this._reduce, false, this._wake)
            listen(this._hoverQ, false, this._wake)
            if (this._io) this._io.disconnect()
            if (this._ro) this._ro.disconnect()
            if (this._holder) this._holder.remove()
            if (this._fixed) this._fixed.el.style.position = this._fixed.was
            this._root = this._holder = this._fixed = this._io = this._ro = null
        }

        // Copy the settings into the layers and build the cursor.
        _apply() {
            var blur = Math.max(0, this._num("blur"))
            var set = function (el, filter) {
                el.style.webkitBackdropFilter = filter
                el.style.backdropFilter = filter
            }
            ;(this._holder || this._root).style.zIndex = String(Math.round(this._num("layer")))
            this._shade.style.background = this._str("shade-color")
            set(this._shade, blur ? "blur(" + blur + "px)" : "")
            // Brightness only: more saturation would push bright brand colours to neon
            var boost = Math.max(0, this._num("boost"))
            this._boost.style.display = boost ? "" : "none"
            set(this._boost, boost ? "brightness(" + (1 + boost / 100).toFixed(2) + ")" : "")
            this._tint.style.display = this._num("tint-amount") > 0 ? "" : "none"
            this._tint.style.background = this._str("tint-color")

            var box = this._cur.firstChild
            var size = Math.max(4, this._num("cursor-size"))
            var type = this._str("cursor")
            var color = this._str("cursor-color")
            var el = null
            box.textContent = ""
            if (type === "image") {
                if (this._str("cursor-image")) {
                    el = document.createElement("img")
                    el.alt = ""
                    el.src = this._str("cursor-image")
                    el.style.objectFit = "contain"
                }
            } else if (type === "ring" || type === "dot") {
                el = document.createElement("span")
                if (type === "dot") el.style.background = color
                else el.style.boxShadow = "inset 0 0 0 1.5px " + color
            } else if (type !== "off") {
                var h = size / 2
                var g = size * 0.15
                box.innerHTML =
                    '<svg viewBox="0 0 ' + size + " " + size + '" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M' +
                    h + " 0V" + (h - g) + "M" + h + " " + (h + g) + "V" + size + "M0 " + h + "H" + (h - g) + "M" + (h + g) + " " + h + "H" + size +
                    '"/><circle cx="' + h + '" cy="' + h + '" r="1.6" fill="currentColor" stroke="none"/></svg>'
                el = box.firstChild
                el.style.color = color
            }
            if (el) {
                el.style.width = el.style.height = size + "px"
                if (!el.parentNode) box.appendChild(el)
            }
            this._hasCursor = !!el
            this._cur.style.filter = this._bool("cursor-outline")
                ? "drop-shadow(0 0 1px rgba(0,0,0,.85)) drop-shadow(0 0 3px rgba(0,0,0,.35))"
                : "none"
            if (!el) {
                this._s.hover = false
                hideCursor(this, null)
            }
            this._paintCursor()
        }

        // Draw the shade and the light at the current position.
        _paint() {
            var s = this._s
            var w = this._root.clientWidth
            var h = this._root.clientHeight
            if (!w || !h) return
            if (s.x < 0) {
                s.x = s.tx = w / 2
                s.y = s.ty = h / 2
            }
            // Narrow sections (phones) get a smaller light
            var ps = this._num("phone-size")
            var k = w < 560 ? ps / 100 : w < 900 ? 0.5 + ps / 200 : 1
            var R = Math.max(10, this._num("size") * k)
            var inner = R * clamp01(this._num("spread") / 100)
            var outer = Math.max(inner + 1, R * (1 + Math.max(0, this._num("fade")) / 100))
            var I = clamp01(this._num("intensity") / 100) * s.presence
            var at = "radial-gradient(circle at " + s.x.toFixed(1) + "px " + s.y.toFixed(1) + "px"
            var i, t

            // Shade: see-through in the middle of the light, solid outside it
            var g = at + ",rgba(0,0,0," + (1 - I).toFixed(3) + ") " + inner.toFixed(1) + "px"
            for (i = 1; i <= 6; i++) {
                t = i / 6
                g += ",rgba(0,0,0," + (1 - I * (1 - smooth(t))).toFixed(3) + ") " + (inner + (outer - inner) * t).toFixed(1) + "px"
            }
            g += ")"
            this._shade.style.webkitMaskImage = g
            this._shade.style.maskImage = g
            this._shade.style.opacity = String(clamp01(s.cover))

            // Brighter area and tint: strongest in the middle, fading out
            var gR = outer * Math.max(0.2, this._num("glow-size") / 100)
            var l = at + ",#000 0px"
            for (i = 1; i <= 6; i++) {
                t = i / 6
                l += ",rgba(0,0,0," + (1 - smooth(t)).toFixed(3) + ") " + (gR * t).toFixed(1) + "px"
            }
            l += ")"
            var amount = s.presence * clamp01(s.cover)
            this._boost.style.webkitMaskImage = this._tint.style.webkitMaskImage = l
            this._boost.style.maskImage = this._tint.style.maskImage = l
            this._boost.style.opacity = String(amount)
            this._tint.style.opacity = String(amount * clamp01(this._num("tint-amount") / 100))
        }

        _paintCursor() {
            var s = this._s
            this._cur.style.transform = "translate3d(" + s.cx.toFixed(1) + "px," + s.cy.toFixed(1) + "px,0)"
            this._cur.style.opacity = s.hover ? "1" : "0"
            this._cur.firstChild.style.transform =
                "translate(-50%,-50%) scale(" + (s.overLink ? this._num("cursor-on-links") / 100 : 1) + ")"
        }

        _noShade() {
            return !this._hoverQ.matches && this._str("touch") === "off"
        }

        _wake() {
            if (this._root && !this._raf && this._visible) this._raf = requestAnimationFrame(this._step)
        }

        _step(now) {
            this._raf = 0
            if (!this._root) return
            var s = this._s
            var dt = Math.min(0.05, this._last ? (now - this._last) / 1000 : 1 / 60)
            this._last = now
            var still = this._reduce.matches
            var leave = this._str("on-leave")
            var w = this._root.clientWidth
            var h = this._root.clientHeight
            var auto = !still && !this._hoverQ.matches && this._str("touch") === "auto"
            if (auto && now > this._touchUntil) {
                var tt = (now - this._t0) / 1000
                s.tx = w * (0.5 + 0.34 * Math.sin(tt * 0.42))
                s.ty = h * (0.5 + 0.3 * Math.sin(tt * 0.29 + 1.3))
                s.active = true
            }
            if (!s.active && leave === "center") {
                s.tx = w / 2
                s.ty = h / 2
            }
            var speed = 2 + (1 - clamp01(this._num("smoothness") / 100)) * 30
            var a = still ? 1 : 1 - Math.exp(-dt * speed)
            var b = still ? 1 : 1 - Math.exp(-dt * 5)
            s.x += (s.tx - s.x) * a
            s.y += (s.ty - s.y) * a
            // Reduced motion on a phone: nothing can open the light, so keep it open
            var presT = s.active || leave !== "close" || (still && !this._hoverQ.matches) ? 1 : 0
            var covT = this._noShade() ? 0 : s.active || leave !== "open" ? 1 : 0
            s.presence += (presT - s.presence) * b
            s.cover += (covT - s.cover) * b
            var moving =
                Math.abs(s.tx - s.x) > 0.2 ||
                Math.abs(s.ty - s.y) > 0.2 ||
                Math.abs(presT - s.presence) > 0.002 ||
                Math.abs(covT - s.cover) > 0.002
            if (!moving) {
                s.x = s.tx
                s.y = s.ty
                s.presence = presT
                s.cover = covT
            }
            this._paint()
            if (this._visible && (moving || auto)) this._raf = requestAnimationFrame(this._step)
            else this._last = 0
        }

        // A point on the screen → a point in the section; null when outside.
        _local(x, y) {
            var r = this._root.getBoundingClientRect()
            if (!r.width || !r.height || x < r.left || x > r.right || y < r.top || y > r.bottom) return null
            return [((x - r.left) * this._root.clientWidth) / r.width, ((y - r.top) * this._root.clientHeight) / r.height]
        }

        _track(x, y, target) {
            var s = this._s
            var p = this._local(x, y)
            if (p) {
                // A closed light opens where the mouse is, instead of flying in
                if (s.presence < 0.05 || s.cover < 0.05) {
                    s.x = p[0]
                    s.y = p[1]
                }
                s.tx = s.cx = p[0]
                s.ty = s.cy = p[1]
                s.active = true
                // Not over things on top of the section, like a fixed navbar
                var section = this._holder ? this._holder.parentNode : this
                s.hover = !!(this._hasCursor && this._hoverQ.matches && section && target && section.contains(target))
                s.overLink = !!(target && target.closest && target.closest("a,button,[role=button],input,select,textarea,label,summary"))
                hideCursor(this, s.hover ? section : null)
            } else if (s.active || s.hover) {
                s.active = s.hover = s.overLink = false
                hideCursor(this, null)
            } else return
            this._paintCursor()
            this._wake()
        }

        _move(e) {
            if (e.pointerType === "touch") return
            this._px = e.clientX
            this._py = e.clientY
            this._track(e.clientX, e.clientY, e.target)
        }

        // Scrolling moves the section under a still mouse: follow it.
        _scroll() {
            if (this._px >= 0 && this._hoverQ.matches) this._track(this._px, this._py, document.elementFromPoint(this._px, this._py))
        }

        _out() {
            var s = this._s
            this._px = this._py = -1
            if (!s.active && !s.hover) return
            s.active = s.hover = s.overLink = false
            hideCursor(this, null)
            this._paintCursor()
            this._wake()
        }

        _touch(e) {
            if (this._str("touch") === "off" || this._reduce.matches || !e.touches[0]) return
            var p = this._local(e.touches[0].clientX, e.touches[0].clientY)
            if (!p) return
            this._s.tx = p[0]
            this._s.ty = p[1]
            this._s.active = true
            this._touchUntil = performance.now() + 1800
            this._wake()
        }

        _touchEnd() {
            if (this._str("touch") === "finger" || this._hoverQ.matches) this._s.active = false
            this._touchUntil = performance.now() + 1800
            this._wake()
        }
    }

    customElements.define("spotlight-overlay", SpotlightOverlay)
})()
