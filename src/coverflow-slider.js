/*!
 * 3D Coverflow Slider — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A row of image cards you scroll through like flipping records: the card
 * in the middle faces you, the cards on each side turn away in 3D, fade to
 * grey and sink into the dark. Scrolls natively (trackpad, touch swipe,
 * mouse drag) and snaps each card into the centre. Optional mirror
 * reflection, captions, arrows, dots and autoplay.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or
 * plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("coverflow-slider")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 420, // px, widest a card can be
        "card-ratio": 0.8, // width ÷ height: 0.8 portrait, 1 square, 1.5 landscape
        "max-card-height": 74, // %, tallest a card can be compared to the slider height
        "radius": 16, // px rounded corners
        "tilt": 58, // degrees the side cards turn away
        "depth": 240, // px how far the side cards sink back
        "side-spacing": 34, // %, distance between side cards (of the card width)
        "center-gap": 36, // px space between the middle card and its neighbours
        "side-shade": 55, // %, how much darker the side cards get
        "side-grey": 80, // %, how grey the side cards get (0 = full colour)
        "side-fade": 10, // %, fades the far left and right into the background
        "start-image": 0, // which image starts in the middle (0 = the middle one)
        "pause": 3, // s, how long each image stays in the middle (autoplay)
        "slide-time": 0.75, // s, how long a slide takes
        "phone-breakpoint": 810 // px, below this width the cards get smaller
    }
    var BOOL = {
        "reflection": true, // soft mirror image under the cards
        "captions": true, // title under the middle card (from data-title)
        "arrows": true,
        "dots": true,
        "autoplay": false,
        "hover-pause": true, // autoplay stops while the mouse is over it
        "drag": true // drag with the mouse (touch and trackpad always work)
    }
    var TEXT = {
        "height": "640", // any CSS height (e.g. 100vh), or a number in px
        "background": "#0F1013", // any CSS colour, or "transparent"
        "ui-color": "#FFFFFF", // arrows, dots, captions and focus ring
        "label": "Image cover flow" // name read out by screen readers
    }
    var ATTRS = Object.keys(NUM).concat(Object.keys(BOOL), Object.keys(TEXT))

    // Free photos used when no <img> is placed inside the tag
    var IMG = "https://images.unsplash.com/photo-"
    var Q = "?w=900&q=80&auto=format&fit=crop"
    var DEFAULT_IMAGES = [
        { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Pink and teal liquid paint swirl", title: "Liquid Colour", link: "" },
        { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall", title: "Vintage Road Bike", link: "" },
        { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk", title: "Night Drive", link: "" },
        { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave", title: "Violet Wave", link: "" },
        { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing", title: "The Peloton", link: "" },
        { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light", title: "Golden Hour", link: "" }
    ]

    function readConfig(el) {
        var c = {}
        Object.keys(NUM).forEach(function (k) {
            var v = parseFloat(el.getAttribute(k))
            c[k] = isFinite(v) ? v : NUM[k]
        })
        Object.keys(BOOL).forEach(function (k) {
            var v = el.getAttribute(k)
            c[k] = v === null ? BOOL[k] : v !== "false" && v !== "0" && v !== "off"
        })
        Object.keys(TEXT).forEach(function (k) {
            var v = el.getAttribute(k)
            c[k] = v === null || v.trim() === "" ? TEXT[k] : v.trim()
        })
        if (/^[\d.]+$/.test(c.height)) c.height += "px"
        c["card-width"] = Math.max(60, c["card-width"])
        c["card-ratio"] = clamp(c["card-ratio"] || 0.8, 0.2, 5)
        c["max-card-height"] = clamp(c["max-card-height"], 10, 100)
        c.tilt = clamp(c.tilt, 0, 85)
        c.depth = Math.max(0, c.depth)
        c["side-spacing"] = clamp(c["side-spacing"], 5, 150)
        c["side-shade"] = clamp(c["side-shade"], 0, 100)
        c["side-grey"] = clamp(c["side-grey"], 0, 100)
        c["side-fade"] = clamp(c["side-fade"], 0, 45)
        c.pause = Math.max(0.3, c.pause)
        c["slide-time"] = Math.max(0.05, c["slide-time"])
        return c
    }

    function clamp(v, lo, hi) {
        return Math.min(hi, Math.max(lo, v))
    }

    // Smooth in-out curve for each slide: cubic-bezier(0.65, 0, 0.35, 1)
    function bezier(x1, y1, x2, y2) {
        function f(a, b, t) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t }
        function df(a, b, t) { return 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t }
        return function (x) {
            if (x <= 0) return 0
            if (x >= 1) return 1
            var t = x
            for (var k = 0; k < 8; k++) {
                var e = f(x1, x2, t) - x
                var d = df(x1, x2, t)
                if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break
                t -= e / d
            }
            return f(y1, y2, t)
        }
    }
    var EASE = bezier(0.65, 0, 0.35, 1)

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]
        })
    }

    // Show the focus ring only for keyboard users. Older browsers without
    // :focus-visible get a plain :focus ring instead (checked, not guessed).
    var FOCUS =
        window.CSS && CSS.supports && CSS.supports("selector(:focus-visible)") ? ":focus-visible" : ":focus"

    var CSS_TEXT =
        ":host{display:block;position:relative;width:100%;min-height:240px;contain:content;overflow:hidden}" +
        ".wrap{position:absolute;inset:0;display:flex;flex-direction:column}" +
        // The scroller: real native scrolling with snap points, scrollbar hidden.
        ".track{position:relative;flex:1 1 auto;min-height:0;display:flex;overflow-x:auto;overflow-y:hidden;" +
        "scroll-snap-type:x mandatory;scrollbar-width:none;-ms-overflow-style:none;outline:none;" +
        "overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}" +
        ".track::-webkit-scrollbar{display:none}" +
        ".track.free{scroll-snap-type:none}" +
        ".track.can-drag{cursor:grab}.track.dragging{cursor:grabbing;user-select:none;-webkit-user-select:none}" +
        ".pad{flex:0 0 auto}" +
        ".slide{position:relative;flex:0 0 auto;height:100%;scroll-snap-align:center;scroll-snap-stop:always}" +
        // A card is a button; the 3D transform is set from the script.
        ".card{position:absolute;left:50%;top:50%;padding:0;margin:0;border:0;background:transparent;" +
        "cursor:pointer;transform-origin:50% 50%;-webkit-tap-highlight-color:transparent}" +
        ".face{position:absolute;inset:0;overflow:hidden;background:#1b1d22}" +
        ".face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;" +
        "pointer-events:none;-webkit-user-drag:none;opacity:0;transition:opacity .45s}" +
        // Pictures fade in once loaded (this also makes every browser redraw
        // a tilted card as soon as its picture arrives).
        ".face img.on,.refl img.on{opacity:1}" +
        ".shade{position:absolute;inset:0;background:#000;pointer-events:none;transition:opacity .25s}" +
        ".card.side:hover .shade{opacity:var(--hover-shade)!important}" +
        ".refl{position:absolute;left:0;right:0;top:100%;margin-top:8px;height:42%;overflow:hidden;pointer-events:none;" +
        "-webkit-mask-image:linear-gradient(to bottom,rgba(0,0,0,.32),transparent 88%);" +
        "mask-image:linear-gradient(to bottom,rgba(0,0,0,.32),transparent 88%)}" +
        ".refl img{position:absolute;left:0;bottom:0;width:100%;object-fit:cover;transform:scaleY(-1);display:block;opacity:0;transition:opacity .45s}" +
        ".refl .shade{transition:none}" +
        ".bar{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:0 16px 26px}" +
        ".cap{min-height:1.4em;font:500 15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
        "letter-spacing:.01em;text-align:center;transition:opacity .3s,transform .3s}" +
        ".cap.out{opacity:0;transform:translateY(6px)}" +
        ".nav{display:flex;align-items:center;gap:16px}" +
        ".arrow{width:40px;height:40px;border-radius:999px;background:transparent;display:flex;align-items:center;" +
        "justify-content:center;cursor:pointer;padding:0;opacity:.8;transition:opacity .2s,transform .2s}" +
        ".arrow:hover{opacity:1;transform:scale(1.06)}" +
        ".arrow[disabled]{opacity:.25;cursor:default;transform:none}" +
        ".dots{display:flex;gap:6px;align-items:center}" +
        ".dot{height:6px;width:6px;border-radius:999px;border:none;padding:0;cursor:pointer;opacity:.35;" +
        "transition:width .3s,opacity .3s}" +
        ".dot:hover{opacity:.7}" +
        ".dot[aria-current]{width:20px;opacity:.95}" +
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"

    var CHEVRON_L = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    var CHEVRON_R = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

    class CoverflowSlider extends HTMLElement {
        static get observedAttributes() {
            return ATTRS
        }

        constructor() {
            super()
            this._shadow = this.attachShadow({ mode: "open" })
            this._shadow.innerHTML =
                '<style class="base"></style><style class="vars"></style>' +
                '<div class="wrap" role="region" aria-roledescription="carousel">' +
                '<div class="track"></div><div class="bar"></div>' +
                '<div class="sr" aria-live="polite"></div></div>'
            this._shadow.querySelector(".base").textContent = CSS_TEXT
            this._vars = this._shadow.querySelector(".vars")
            this._wrap = this._shadow.querySelector(".wrap")
            this._track = this._shadow.querySelector(".track")
            this._bar = this._shadow.querySelector(".bar")
            this._sr = this._shadow.querySelector(".sr")

            this._cards = []
            this._active = -1
            this._size = { w: 0, h: 0 }
            this._inView = true
            this._hovered = false
            this._dragging = false
            this._tween = null
            this._raf = 0
            this._timer = 0
            this._holdUntil = 0 // autoplay waits until this time after the visitor touches it
            this._started = false
            this._frame = this._frame.bind(this)
            this._bindInput()
        }

        connectedCallback() {
            var self = this
            this._connected = true
            this._reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
            this._read()

            if (window.ResizeObserver) {
                this._ro = new ResizeObserver(function () { self._measure() })
                this._ro.observe(this)
            } else {
                this._onWinResize = function () { self._measure() }
                window.addEventListener("resize", this._onWinResize)
            }
            this._measure()

            // Pause autoplay while the slider is off screen.
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(
                    function (entries) {
                        self._inView = entries[entries.length - 1].isIntersecting
                        self._resetTimer()
                    },
                    { threshold: 0.1 }
                )
                this._io.observe(this)
            }
            this._onVis = function () { self._resetTimer() }
            document.addEventListener("visibilitychange", this._onVis)

            // Pick up <img> tags that are added or changed later.
            this._mo = new MutationObserver(function () { self._readImages() })
            this._mo.observe(this, {
                childList: true, subtree: true, attributes: true,
                attributeFilter: ["src", "alt", "data-title", "data-link"]
            })
            this._resetTimer()
        }

        disconnectedCallback() {
            this._connected = false
            cancelAnimationFrame(this._raf)
            this._raf = 0
            this._tween = null
            clearTimeout(this._timer)
            if (this._ro) this._ro.disconnect()
            if (this._io) this._io.disconnect()
            if (this._mo) this._mo.disconnect()
            if (this._onWinResize) window.removeEventListener("resize", this._onWinResize)
            document.removeEventListener("visibilitychange", this._onVis)
        }

        attributeChangedCallback() {
            if (!this._connected) return
            this._read()
            this._layoutAll()
            this._resetTimer()
        }

        // ---------- Reading settings and images ----------
        _read() {
            this._c = readConfig(this)
            var c = this._c
            this._vars.textContent =
                ":host{height:" + c.height + ";background:" + c.background + ";--hover-shade:" +
                (c["side-shade"] / 100) * 0.45 + "}" +
                ".card,.face{border-radius:" + c.radius + "px}" +
                ".refl{border-radius:" + c.radius + "px}" +
                ".cap{color:" + c["ui-color"] + "}" +
                ".arrow{border:1px solid " + c["ui-color"] + ";color:" + c["ui-color"] + "}" +
                ".dot{background:" + c["ui-color"] + "}" +
                "button" + FOCUS + "{outline:2px solid " + c["ui-color"] + ";outline-offset:4px}" +
                ".track" + FOCUS + "{box-shadow:inset 0 0 0 2px " + c["ui-color"] + "}"
            var fade = c["side-fade"]
            var mask = fade > 0
                ? "linear-gradient(90deg,transparent 0%,#000 " + fade + "%,#000 " + (100 - fade) + "%,transparent 100%)"
                : ""
            this._track.style.webkitMaskImage = mask
            this._track.style.maskImage = mask
            this._wrap.setAttribute("aria-label", c.label)
            this._track.classList.toggle("can-drag", c.drag)
            this._readImages(true)
        }

        _readImages(force) {
            var list = []
            this.querySelectorAll("img").forEach(function (img) {
                var src = img.currentSrc || img.getAttribute("src")
                if (!src) return
                list.push({
                    src: src,
                    alt: img.getAttribute("alt") || "",
                    title: img.getAttribute("data-title") || "",
                    link: img.getAttribute("data-link") || ""
                })
            })
            if (!list.length) list = DEFAULT_IMAGES
            var key = JSON.stringify(list)
            if (key === this._listKey && !force) return
            var changed = key !== this._listKey
            this._list = list
            this._listKey = key
            if (changed) this._buildCards()
            this._buildBar()
            this._layoutAll()
        }

        // ---------- Building the cards and the control bar ----------
        _buildCards() {
            var self = this
            var html = '<div class="pad"></div>'
            this._list.forEach(function (item, i) {
                html +=
                    '<div class="slide"><button type="button" class="card" data-i="' + i + '" tabindex="-1">' +
                    '<span class="face"><img src="' + esc(item.src) + '" alt="' + esc(item.alt) + '" draggable="false" decoding="async"' +
                    (i > 3 ? ' loading="lazy"' : "") + '><span class="shade"></span></span>' +
                    '<span class="refl" aria-hidden="true"><img src="' + esc(item.src) + '" alt="" draggable="false" decoding="async"' +
                    (i > 3 ? ' loading="lazy"' : "") + '><span class="shade"></span></span>' +
                    "</button></div>"
            })
            html += '<div class="pad"></div>'
            this._track.innerHTML = html
            this._pads = this._track.querySelectorAll(".pad")
            this._slides = this._track.querySelectorAll(".slide")
            this._cards = []
            this._track.querySelectorAll(".card").forEach(function (el) {
                var i = +el.getAttribute("data-i")
                self._cards.push({
                    el: el,
                    shade: el.querySelector(".face .shade"),
                    rshade: el.querySelector(".refl .shade"),
                    img: el.querySelector(".face img"),
                    rimg: el.querySelector(".refl img"),
                    refl: el.querySelector(".refl")
                })
                el.querySelectorAll("img").forEach(function (im) {
                    var show = function () { im.classList.add("on") }
                    if (im.complete) show()
                    else {
                        im.addEventListener("load", show)
                        im.addEventListener("error", show)
                    }
                })
                el.addEventListener("click", function (e) {
                    if (self._suppressClick) {
                        e.preventDefault()
                        return
                    }
                    var item = self._list[i]
                    if (i === self._active && item && item.link) {
                        // The middle card opens its link (if it has one).
                        window.location.href = item.link
                    } else {
                        self._goTo(i)
                    }
                })
            })
            this._active = -1
            this._started = false
        }

        _buildBar() {
            var self = this
            var c = this._c
            var html = ""
            if (c.captions) html += '<div class="cap" aria-hidden="true"></div>'
            if (c.arrows || c.dots) {
                html += '<div class="nav">'
                if (c.arrows) html += '<button type="button" class="arrow" data-go="-1" aria-label="Previous image">' + CHEVRON_L + "</button>"
                if (c.dots) {
                    html += '<div class="dots">'
                    this._list.forEach(function (_, i) {
                        html += '<button type="button" class="dot" data-dot="' + i + '" aria-label="Go to image ' + (i + 1) + '"></button>'
                    })
                    html += "</div>"
                }
                if (c.arrows) html += '<button type="button" class="arrow" data-go="1" aria-label="Next image">' + CHEVRON_R + "</button>"
                html += "</div>"
            }
            this._bar.innerHTML = html
            this._bar.style.display = html ? "" : "none"
            this._cap = this._bar.querySelector(".cap")
            this._bar.querySelectorAll("[data-go]").forEach(function (b) {
                b.addEventListener("click", function () {
                    self._hold()
                    self._goTo(self._activeTarget() + +b.getAttribute("data-go"))
                })
            })
            this._bar.querySelectorAll("[data-dot]").forEach(function (b) {
                b.addEventListener("click", function () {
                    self._hold()
                    self._goTo(+b.getAttribute("data-dot"))
                })
            })
            var a = this._active
            this._active = -1
            if (a >= 0) this._setActive(a)
        }

        // ---------- Sizes ----------
        _measure() {
            var r = this.getBoundingClientRect()
            if (r.width > 0 && r.height > 0 && (r.width !== this._size.w || r.height !== this._size.h)) {
                this._size = { w: r.width, h: r.height }
                this._layoutAll()
            }
        }

        _layout() {
            var c = this._c
            var w = this._track.clientWidth || this._size.w || 1200
            var h = this._track.clientHeight || this._size.h || 600
            var small = w < c["phone-breakpoint"]
            var cardW = Math.min(c["card-width"], w * (small ? 0.58 : 0.4))
            var cardH = cardW / c["card-ratio"]
            // Leave room for the reflection under the card.
            var maxH = h * (c["max-card-height"] / 100) * (c.reflection ? 0.88 : 1)
            if (cardH > maxH) {
                cardH = maxH
                cardW = cardH * c["card-ratio"]
            }
            cardW = Math.max(40, cardW)
            cardH = Math.max(40, cardH)
            var tilt = (c.tilt * Math.PI) / 180
            var step = Math.max(8, cardW * (c["side-spacing"] / 100) * (small ? 0.8 : 1))
            var gap = small ? c["center-gap"] * 0.3 : c["center-gap"]
            var persp = Math.max(700, cardW * 3.2)
            var depth = c.depth * (small ? 0.7 : 1)
            // Extra push so the first side card clears the middle card. Cards
            // further back look closer to the middle, so that is made up for.
            // (On phones the side cards tuck in closer so they still peek in.)
            var clear = small
                ? cardW / 2 + gap + (cardW / 2) * Math.cos(tilt) * 0.6
                : (cardW / 2 + gap + (cardW / 2) * Math.cos(tilt)) * ((persp + depth) / persp)
            var push = Math.max(0, clear - step)
            return {
                w: w, h: h, small: small, cardW: cardW, cardH: cardH, step: step, push: push, tilt: c.tilt,
                persp: persp,
                depth: depth,
                yOff: c.reflection ? -cardH * 0.08 : 0
            }
        }

        // Applies sizes to the scroller and cards, then keeps the same image in the middle.
        _layoutAll() {
            if (!this._c || !this._cards.length || !this._size.w) return
            var L = (this._L = this._layout())
            var keep = this._active
            var padW = Math.max(0, (L.w - L.step) / 2)
            this._pads.forEach(function (p) { p.style.width = padW + "px" })
            this._slides.forEach(function (s) { s.style.width = L.step + "px" })
            var reflH = L.cardH * 0.42
            this._cards.forEach(function (cd) {
                var s = cd.el.style
                s.width = L.cardW + "px"
                s.height = L.cardH + "px"
                s.marginLeft = -L.cardW / 2 + "px"
                s.marginTop = -L.cardH / 2 + L.yOff + "px"
                cd.refl.style.display = this._c.reflection ? "" : "none"
                cd.rimg.style.height = L.cardH + "px"
                cd.refl.style.height = reflH + "px"
            }, this)

            this._tween = null
            this._track.classList.remove("free")
            var n = this._list.length
            var start
            if (keep >= 0) start = keep
            else {
                var si = Math.round(this._c["start-image"])
                start = si >= 1 && si <= n ? si - 1 : Math.floor((n - 1) / 2)
            }
            this._track.scrollLeft = start * L.step
            // Right after the page loads the scroller may not accept the
            // position yet; try again on the next frames until it does.
            if (Math.abs(this._track.scrollLeft - start * L.step) > 1 && (this._retry = (this._retry || 0) + 1) < 30) {
                var self = this
                this._active = start
                requestAnimationFrame(function () { self._layoutAll() })
                return
            }
            this._retry = 0
            this._started = true
            this._render()
        }

        // ---------- Drawing ----------
        // Every card's 3D position comes from how far it is from the middle,
        // measured in "cards" (d = 0 middle, 1 next one, -1 previous one...).
        _render() {
            var L = this._L
            if (!L) return
            var c = this._c
            var pos = this._track.scrollLeft / L.step
            var shadeMax = c["side-shade"] / 100
            var grey = c["side-grey"]
            var half = L.w / 2
            for (var i = 0; i < this._cards.length; i++) {
                var cd = this._cards[i]
                var d = i - pos
                var ad = Math.abs(d)
                var sgn = d < 0 ? -1 : 1
                var a = Math.min(ad, 1) // 0 in the middle → 1 from the first side card on
                var xv = sgn * (ad * L.step + a * L.push)
                // Hide cards well outside the view (saves work on long lists).
                var hidden = Math.abs(xv) - L.cardW > half + L.step
                var s = cd.el.style
                if (hidden) {
                    if (s.visibility !== "hidden") s.visibility = "hidden"
                    continue
                }
                if (s.visibility) s.visibility = ""
                var rot = -sgn * L.tilt * a
                var z = -L.depth * a - Math.max(0, ad - 1) * 30
                // translateX(-d·step) moves the card to the middle, so the 3D
                // perspective is seen from the centre of the slider; then it is
                // moved back out to its place in the row.
                s.transform =
                    "translateX(" + (-d * L.step).toFixed(2) + "px) perspective(" + L.persp + "px) translateX(" +
                    xv.toFixed(2) + "px) translateZ(" + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg)"
                s.zIndex = String(1000 - Math.round(ad * 10))
                var shade = Math.min(0.92, shadeMax * (a + Math.max(0, ad - 1) * 0.15))
                var sh = shade.toFixed(3)
                if (cd.shade.style.opacity !== sh) {
                    cd.shade.style.opacity = sh
                    cd.rshade.style.opacity = sh
                }
                var g = grey > 0 ? "grayscale(" + (grey * a).toFixed(0) + "%)" : "none"
                if (cd._g !== g) {
                    cd._g = g
                    cd.img.style.filter = g
                    cd.rimg.style.filter = g
                }
                cd.el.classList.toggle("side", ad > 0.5)
            }
            this._setActive(Math.round(clamp(pos, 0, this._list.length - 1)))
        }

        _setActive(a) {
            if (a === this._active) return
            var prev = this._active
            this._active = a
            var n = this._list.length
            var item = this._list[a]
            this._cards.forEach(function (cd, i) {
                cd.el.tabIndex = i === a ? 0 : -1
                var it = this._list[i]
                var label = it.title || it.alt || "Image " + (i + 1)
                cd.el.setAttribute(
                    "aria-label",
                    i === a ? (it.link ? "Open " + label : label + ", image " + (i + 1) + " of " + n) : "Show " + label
                )
                if (i === a) cd.el.setAttribute("aria-current", "true")
                else cd.el.removeAttribute("aria-current")
            }, this)
            this._bar.querySelectorAll("[data-dot]").forEach(function (b, i) {
                if (i === a) b.setAttribute("aria-current", "true")
                else b.removeAttribute("aria-current")
            })
            var arrows = this._bar.querySelectorAll("[data-go]")
            if (arrows.length === 2) {
                arrows[0].disabled = a <= 0
                arrows[1].disabled = a >= n - 1
            }
            // Keep keyboard focus on the middle card when it was on a card.
            var focused = this._shadow.activeElement
            if (prev >= 0 && focused && focused.classList && focused.classList.contains("card") && this._cards[a]) {
                this._cards[a].el.focus({ preventScroll: true })
            }
            if (this._cap) {
                var cap = this._cap
                var text = item ? item.title : ""
                if (!this._started || this._reduce) {
                    cap.textContent = text
                } else {
                    cap.classList.add("out")
                    clearTimeout(this._capT)
                    this._capT = setTimeout(function () {
                        cap.textContent = text
                        cap.classList.remove("out")
                    }, 160)
                }
            }
            this._sr.textContent = item
                ? "Image " + (a + 1) + " of " + n + (item.title || item.alt ? ": " + (item.title || item.alt) : "")
                : ""
        }

        _schedule() {
            if (!this._raf && this._connected) this._raf = requestAnimationFrame(this._frame)
        }

        _frame() {
            this._raf = 0
            if (!this._connected) return
            var t = this._tween
            if (t) {
                var k = Math.min(1, (performance.now() - t.start) / Math.max(1, t.dur))
                this._track.scrollLeft = t.from + (t.to - t.from) * EASE(k)
                if (k >= 1) {
                    this._tween = null
                    this._track.classList.remove("free")
                    this._resetTimer()
                } else this._schedule()
            }
            this._render()
        }

        // ---------- Moving ----------
        _activeTarget() {
            return this._tween ? this._tween.idx : this._active
        }

        _goTo(i) {
            var L = this._L
            if (!L) return
            var n = this._list.length
            i = clamp(Math.round(i), 0, n - 1)
            var to = i * L.step
            var from = this._track.scrollLeft
            if (this._reduce || Math.abs(to - from) < 1) {
                this._tween = null
                this._track.scrollLeft = to
                this._render()
                this._resetTimer()
                return
            }
            var dist = Math.abs(to - from) / L.step
            // Snap points are switched off while we glide, then back on.
            this._track.classList.add("free")
            this._tween = {
                from: from,
                to: to,
                idx: i,
                start: performance.now(),
                dur: this._c["slide-time"] * 1000 * Math.min(2.2, 0.75 + dist * 0.25)
            }
            clearTimeout(this._timer)
            this._schedule()
        }

        // The visitor touched the slider: autoplay waits a little.
        _hold() {
            this._holdUntil = performance.now() + 4000
            this._resetTimer()
        }

        // Autoplay: only while on screen, tab visible and not being used.
        // At the last image it glides back to the first.
        _resetTimer() {
            var self = this
            var c = this._c
            clearTimeout(this._timer)
            if (!c || !this._connected) return
            var playing =
                c.autoplay && !this._reduce && this._inView && !document.hidden &&
                !this._dragging && !this._tween && !(c["hover-pause"] && this._hovered)
            if (!playing) return
            var wait = Math.max(c.pause * 1000, this._holdUntil - performance.now())
            this._timer = setTimeout(function () {
                var n = self._list.length
                self._goTo(self._active >= n - 1 ? 0 : self._active + 1)
            }, wait)
        }

        _bindInput() {
            var self = this
            var tr = this._track
            var d = { x: 0, start: 0, lastX: 0, lastT: 0, v: 0, moved: false, id: null }

            // Every scroll (touch, trackpad, wheel, our own glide) redraws the cards.
            tr.addEventListener("scroll", function () { self._schedule() }, { passive: true })

            tr.addEventListener("mouseenter", function () {
                self._hovered = true
                self._resetTimer()
            })
            tr.addEventListener("mouseleave", function () {
                self._hovered = false
                self._resetTimer()
            })
            tr.addEventListener("touchstart", function () {
                self._tween = null
                tr.classList.remove("free")
                self._hold()
            }, { passive: true })
            tr.addEventListener("wheel", function () {
                if (self._tween) {
                    self._tween = null
                    tr.classList.remove("free")
                }
                self._hold()
            }, { passive: true })

            // Mouse drag (touch and trackpads already scroll natively).
            tr.addEventListener("pointerdown", function (e) {
                if (!self._c || !self._c.drag || e.pointerType !== "mouse" || e.button !== 0) return
                self._tween = null
                d.x = e.clientX
                d.start = tr.scrollLeft
                d.lastX = e.clientX
                d.lastT = performance.now()
                d.v = 0
                d.moved = false
                d.id = e.pointerId
                self._dragging = true
                clearTimeout(self._timer)
            })
            tr.addEventListener("pointermove", function (e) {
                if (!self._dragging || e.pointerId !== d.id) return
                var dx = e.clientX - d.x
                if (!d.moved && Math.abs(dx) > 4) {
                    d.moved = true
                    tr.classList.add("free", "dragging")
                    tr.setPointerCapture(e.pointerId)
                }
                if (!d.moved) return
                var now = performance.now()
                d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT)
                d.lastX = e.clientX
                d.lastT = now
                // Cards travel further on screen than the scroll distance, so
                // the drag is scaled to make the cards follow the mouse.
                var L = self._L
                tr.scrollLeft = d.start - dx * (L.step / (L.step + L.push))
            })
            var up = function (e) {
                if (!self._dragging || (e && e.pointerId !== d.id)) return
                self._dragging = false
                tr.classList.remove("dragging")
                if (!d.moved) {
                    self._resetTimer()
                    return
                }
                // A drag ends in a click on the card under the mouse: ignore that one.
                self._suppressClick = true
                setTimeout(function () { self._suppressClick = false }, 0)
                self._hold()
                // Flick: a fast drag carries on for an extra card or two.
                var L = self._L
                var fling = clamp((-d.v * 160) / (L.step + L.push), -2, 2)
                self._goTo(tr.scrollLeft / L.step + fling)
            }
            tr.addEventListener("pointerup", up)
            tr.addEventListener("pointercancel", up)

            this._wrap.addEventListener("keydown", function (e) {
                var go = 0
                if (e.key === "ArrowRight") go = 1
                else if (e.key === "ArrowLeft") go = -1
                else if (e.key === "Home") go = -Infinity
                else if (e.key === "End") go = Infinity
                if (!go || !self._L) return
                e.preventDefault()
                self._hold()
                var t = self._activeTarget()
                self._goTo(go === Infinity ? self._list.length - 1 : go === -Infinity ? 0 : t + go)
            })
        }
    }

    customElements.define("coverflow-slider", CoverflowSlider)
})()
