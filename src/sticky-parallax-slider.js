/*!
 * Sticky Parallax Slider — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * The section pins to the screen while you scroll down. The row of cards
 * slides sideways, each photo drifts inside its card (parallax), and the
 * number at the bottom shows which slide is in the centre.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("sticky-parallax-slider")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 300, // px
        "card-height": 430, // px
        "gap": 14, // px space between cards
        "radius": 2, // px rounded corners
        "scroll-per-slide": 45, // vh of scrolling for each slide
        "parallax": 16, // %, how far the photo drifts inside its card (0 = off)
        "smoothing": 60, // %, how softly the row glides after the scroll (0 = locked to the scroll)
        "small-screens": 72, // %, card size when the slider is narrower than 810px
        "counter-bottom": 40, // px from the bottom
    }
    var STR = {
        "background": "#0D0D0E",
        "counter-color": "rgba(242, 242, 242, 0.85)",
        "counter-size": "14px",
    }
    var BOOL = {
        "show-total": false, // show "3 — 10" instead of "3"
        "counter": true, // show the slide number
    }

    var U = function (id) {
        return "https://images.unsplash.com/photo-" + id + "?w=1000&q=80&auto=format&fit=crop"
    }
    var DEFAULT_ITEMS = [
        ["1485965120184-e220f721d03e", "White vintage road bike against a dark wall"],
        ["1503376780353-7e6692767b70", "Black sports car driving at dusk"],
        ["1534787238916-9ba6764efd4f", "Empty road curving through a dark forest"],
        ["1492144534655-ae79c964c9d7", "Silver muscle car in a dim garage"],
        ["1557672172-298e090bd0f1", "Deep blue and red abstract gradient"],
        ["1517649763962-0c623066013b", "Group of road cyclists racing"],
        ["1494905998402-395d579af36f", "Black muscle car in warm sunset light"],
        ["1618005182384-a83a8bd57fbe", "Soft violet and blue abstract wave"],
        ["1544636331-e26879cd4d9b", "White hypercar front under city lights"],
        ["1511919884226-fd3cad34687c", "Yellow supercar parked under trees"],
    ].map(function (d) {
        return { src: U(d[0]), alt: d[1] }
    })

    var CSS =
        ":host{display:block;position:relative;width:100%}" +
        ":host([hidden]){display:none}" +
        ".stage{position:sticky;top:0;left:0;width:100%;height:100vh;height:100svh;overflow:hidden}" +
        ".track{position:absolute;top:50%;left:50%;display:flex;will-change:transform}" +
        ".card{position:relative;flex-shrink:0;overflow:hidden;background:rgba(255,255,255,.04)}" +
        ".card img{position:absolute;top:0;height:100%;object-fit:cover;display:block;max-width:none;user-select:none;pointer-events:none;-webkit-user-drag:none;will-change:transform}" +
        ".count{position:absolute;left:0;right:0;display:flex;justify-content:center;font-variant-numeric:tabular-nums;line-height:1.2;letter-spacing:.02em}" +
        ".count .n{display:inline-block;transition:opacity .3s linear}" +
        ".count .t{opacity:.5;white-space:pre}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }
    var attr = function (s) {
        return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
    }

    // ---------- The element ----------
    class StickyParallaxSlider extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        readConfig() {
            var c = {}, k, v
            for (k in NUM) {
                v = parseFloat(this.getAttribute(k))
                c[k] = isFinite(v) ? v : NUM[k]
            }
            for (k in STR) {
                v = this.getAttribute(k)
                c[k] = v != null && v.trim() !== "" ? v.trim() : STR[k]
            }
            for (k in BOOL) {
                v = this.getAttribute(k)
                c[k] = v == null ? BOOL[k] : v !== "false" && v !== "0" && v !== "no" && v !== "off"
            }
            this.c = c
        }

        // Every <img> inside the tag becomes a card, in order
        readItems() {
            var out = []
            var imgs = this.querySelectorAll("img")
            for (var i = 0; i < imgs.length; i++) {
                var src = imgs[i].getAttribute("src") || imgs[i].getAttribute("data-src")
                if (src) out.push({ src: src, alt: imgs[i].getAttribute("alt") || "Gallery image " + (i + 1) })
            }
            return out.length ? out : DEFAULT_ITEMS
        }

        connectedCallback() {
            if (!this._root) {
                this.readConfig()
                if (!this.hasAttribute("role")) this.setAttribute("role", "region")
                if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Image gallery")
                this._root = this.attachShadow({ mode: "open" })
                this.items = this.readItems()
                this.cur = -1 // smoothed progress, 0 – 1
                this.target = 0
                this.raf = 0
                this.stageW = 0
                try {
                    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
                } catch (e) {
                    this.reduce = false
                }
                this._onScroll = this.onScroll.bind(this)
                this._tick = this.tick.bind(this)
                this.render()
            }
            var self = this
            window.addEventListener("scroll", this._onScroll, { passive: true })
            window.addEventListener("resize", this._onScroll)
            // Resize the cards when the stage changes width (responsive)
            this.ro = new ResizeObserver(function () {
                var w = Math.round(self.stage.getBoundingClientRect().width)
                if (w > 0 && Math.abs(w - self.stageW) > 1) {
                    self.stageW = w
                    self.layout()
                }
            })
            this.ro.observe(this.stage)
        }

        disconnectedCallback() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this.ro) this.ro.disconnect()
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
        }

        attributeChangedCallback() {
            if (!this._root) return
            this.readConfig()
            this.render()
            this.stageW = 0
            if (this.ro) {
                this.ro.disconnect()
                this.ro.observe(this.stage)
            }
        }

        render() {
            var c = this.c
            var n = this.items.length
            this.style.height = "calc(100vh + " + (n - 1) * c["scroll-per-slide"] + "vh)"
            this.style.background = c.background
            var cards = this.items
                .map(function (it, i) {
                    return '<div class="card" part="card"><img src="' + attr(it.src) + '" alt="' + attr(it.alt) + '" draggable="false" loading="' + (i < 4 ? "eager" : "lazy") + '"></div>'
                })
                .join("")
            var count = c.counter
                ? '<div class="count" part="counter" aria-hidden="true" style="bottom:' + c["counter-bottom"] + "px;color:" + c["counter-color"] + ";font-size:" + c["counter-size"] + '">' +
                  '<span class="n">1</span>' + (c["show-total"] ? '<span class="t"> — ' + n + "</span>" : "") + "</div>"
                : ""
            this._root.innerHTML =
                "<style>" + CSS + "</style>" +
                '<div class="stage" part="stage"><div class="track">' + cards + "</div>" + count + "</div>"
            this.stage = this._root.querySelector(".stage")
            this.track = this._root.querySelector(".track")
            this.cards = Array.prototype.slice.call(this._root.querySelectorAll(".card"))
            this.imgs = this.cards.map(function (el) {
                return el.firstChild
            })
            this.num = this._root.querySelector(".n")
            this.active = 1
            this.layout()
        }

        // Card sizes for the current stage width
        layout() {
            var c = this.c
            var sw = this.stageW || this.getBoundingClientRect().width || 1200
            var scale = sw < 810 ? c["small-screens"] / 100 : 1
            var w = Math.round(c["card-width"] * scale)
            var h = Math.round(c["card-height"] * scale)
            var g = Math.round(c.gap * scale)
            this.m = { w: w, step: w + g, drift: this.reduce ? 0 : Math.round((w * c.parallax) / 100), sw: sw }
            var ts = this.track.style
            ts.marginLeft = -w / 2 + "px"
            ts.marginTop = -h / 2 + "px"
            ts.gap = g + "px"
            var d = this.m.drift
            for (var i = 0; i < this.cards.length; i++) {
                var s = this.cards[i].style
                s.width = w + "px"
                s.height = h + "px"
                s.borderRadius = c.radius + "px"
                this.imgs[i].style.left = -d + "px"
                this.imgs[i].style.width = w + d * 2 + "px"
            }
            this.cur = -1
            this.onScroll()
        }

        // 0 when the section reaches the top, 1 when its end reaches the bottom of the screen
        onScroll() {
            var r = this.getBoundingClientRect()
            var vh = window.innerHeight || 800
            this.target = clamp(-r.top / Math.max(1, r.height - vh), 0, 1)
            if (!this.raf) this.raf = requestAnimationFrame(this._tick)
        }

        tick() {
            this.raf = 0
            var sm = clamp(this.c.smoothing, 0, 95) / 100
            var k = this.reduce || sm <= 0 ? 1 : 1 - (0.5 + 0.45 * sm)
            this.cur = this.cur < 0 ? this.target : this.cur + (this.target - this.cur) * k
            if (Math.abs(this.target - this.cur) < 0.00005) this.cur = this.target
            this.apply(this.cur)
            if (this.cur !== this.target) this.raf = requestAnimationFrame(this._tick)
        }

        apply(p) {
            var n = this.cards.length
            var m = this.m
            var pos = p * (n - 1)
            this.track.style.transform = "translate3d(" + (-pos * m.step).toFixed(2) + "px,0,0)"
            // Each photo slides against the row's movement, so it looks further back
            if (m.drift) {
                for (var i = 0; i < n; i++) {
                    var t = clamp(((i - pos) * m.step) / Math.max(m.sw / 2, 1), -1, 1)
                    this.imgs[i].style.transform = "translate3d(" + (-t * m.drift).toFixed(2) + "px,0,0)"
                }
            }
            var a = clamp(Math.round(pos) + 1, 1, n)
            if (this.num && a !== this.active) {
                this.active = a
                var num = this.num
                num.textContent = a
                if (!this.reduce) {
                    num.style.transition = "none"
                    num.style.opacity = "0.25"
                    num.getBoundingClientRect()
                    num.style.transition = ""
                    num.style.opacity = "1"
                }
            }
        }
    }

    customElements.define("sticky-parallax-slider", StickyParallaxSlider)
})()
