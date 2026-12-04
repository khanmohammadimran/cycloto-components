/*!
 * Stack Spread Gallery — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * Image cards grow in one by one on a messy pile, then fan out into a
 * tilted, skewed spread with a springy motion. Click any card to bring it
 * to the front of a neat deck; click again to spread. Works on any website:
 * Webflow, WordPress, Shopify, Squarespace or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("stack-spread-gallery")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "max-width": 1400, // px, widest the gallery gets (0 = no limit)
        "front-size": 1.2, // size of the clicked card in front
        "front-speed": 0.45, // s, how fast a card jumps to the front
        "stack-peek": 10, // px, how much of each card behind peeks out
        "hold-spread": 2.5, // s, autoplay: time the spread stays open
        "hold-stack": 0.6, // s, autoplay: time the pile stays closed
        "card-width": 220, // px
        "height-ratio": 1.3, // card height = width x ratio
        "radius": 18, // px rounded corners
        "spread": 115, // px between cards when spread
        "tilt": -45, // deg, cards turn sideways when spread
        "skew": -8, // deg, slant when spread
        "perspective": 0, // 0 = flat look, e.g. 1200 = real 3D depth
        "arc": 0, // px, bends the spread into a curve
        "card-interval": 0.14, // s between each card popping in
        "grow-from": 0, // starting size of each card (0 = a dot)
        "grow-time": 0.45, // s, how long each card takes to grow
        "pile-messiness": 3, // deg of random tilt in the pile
        "pile-offset": 4, // px of random nudge in the pile
        "pause-before-spread": 0.35, // s
        "spread-time": 0.9, // s
        "bounce": 0.2, // 0 = no bounce, 0.8 = very bouncy
        "stagger": 0.03, // s delay between cards when spreading
        "fit-padding": 24, // px kept free around the gallery when it scales down
        "shadow-blur": 30, // px
        "border": 0, // px border width
        "hover-lift": 16, // px a card rises on hover
        "hover-scale": 1.03,
        "hover-speed": 0.4 // s
    }
    var BOOL = {
        "autoplay": false, // true = keeps replaying, false = plays once and stays spread
        "click-to-front": true,
        "auto-fit": true, // scales down to fit smaller screens
        "shadow": true
    }
    var TEXT = {
        "height": "100vh", // any CSS height, or a number in px
        "trigger": "auto", // auto | hover | click | static
        "on-top": "right", // which side sits on top when spread: right | left
        "shadow-color": "rgba(0,0,0,0.18)",
        "border-color": "rgba(255,255,255,0.6)"
    }
    var ATTRS = Object.keys(NUM).concat(Object.keys(BOOL), Object.keys(TEXT))

    // Free photos used when no <img> is placed inside the tag
    var DEFAULT_IMAGES = [
        "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=900&q=80&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=900&q=80&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=900&q=80&auto=format&fit=crop"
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
        var t = c.trigger.toLowerCase()
        c.trigger = t === "hover" || t === "click" || t === "static" ? t : "auto"
        c["on-top"] = c["on-top"].toLowerCase() === "left" ? "left" : "right"
        if (/^[\d.]+$/.test(c.height)) c.height += "px"
        return c
    }

    // Stable pseudo-random number in [-1, 1] for each card
    function seeded(i, salt) {
        var v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453
        return (v - Math.floor(v)) * 2 - 1
    }

    // Smooth ease used for cards that hide: cubic-bezier(0.4, 0, 0.2, 1)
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
    var EASE = bezier(0.4, 0, 0.2, 1)

    // Spring from "duration + bounce" (same idea as Framer's springs)
    function spring(duration, bounce, delay) {
        var zeta = Math.min(1, Math.max(0.05, 1 - bounce))
        var w = (zeta >= 0.999 ? 9.2 : 6.9 / zeta) / Math.max(0.05, duration)
        return { type: "spring", k: w * w, c: 2 * zeta * w, delay: delay || 0 }
    }
    function tween(duration, delay) {
        return { type: "tween", dur: Math.max(0.01, duration), delay: delay || 0 }
    }

    // One animated number (position, rotation, scale...)
    function Val(v, eps) {
        this.v = v
        this.to = v
        this.vel = 0
        this.mode = 0 // 0 resting, 1 spring, 2 tween
        this.eps = eps
        this.pending = null
    }
    Val.prototype.set = function (to, tr, now) {
        var current = this.pending ? this.pending.to : this.to
        if (current === to) return // same target: leave the running motion alone
        this.pending = { to: to, tr: tr, at: now + tr.delay * 1000 }
        if (!tr.delay) this.apply(now)
    }
    Val.prototype.apply = function (now) {
        var p = this.pending
        this.pending = null
        this.to = p.to
        if (p.tr.type === "spring") {
            this.mode = 1
            this.k = p.tr.k
            this.c = p.tr.c
        } else {
            this.mode = 2
            this.from = this.v
            this.t0 = now
            this.dur = p.tr.dur * 1000
            this.vel = 0
        }
    }
    Val.prototype.snap = function (v) {
        this.v = this.to = v
        this.vel = 0
        this.mode = 0
        this.pending = null
    }
    Val.prototype.step = function (now, dt) {
        if (this.pending && now >= this.pending.at) this.apply(now)
        if (this.mode === 2) {
            var t = (now - this.t0) / this.dur
            if (t >= 1) {
                this.v = this.to
                this.mode = 0
            } else {
                this.v = this.from + (this.to - this.from) * EASE(t)
            }
        } else if (this.mode === 1) {
            var steps = Math.max(1, Math.ceil(dt / 0.004))
            var h = dt / steps
            for (var s = 0; s < steps; s++) {
                var a = -this.k * (this.v - this.to) - this.c * this.vel
                this.vel += a * h
                this.v += this.vel * h
            }
            if (Math.abs(this.v - this.to) < this.eps && Math.abs(this.vel) < this.eps * 10) {
                this.v = this.to
                this.vel = 0
                this.mode = 0
            }
        }
        return this.mode !== 0 || !!this.pending
    }

    var OUTER = ["x", "y", "rotate", "scale", "rotateY", "skewY", "opacity"]
    var SMALL = { scale: 1, opacity: 1, ls: 1 } // values that need a finer resting check

    var CSS =
        ":host{display:block;position:relative;width:100%;min-height:200px;margin-left:auto;margin-right:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
        ".stage{position:absolute;inset:0;transform-origin:50% 50%;pointer-events:none}" +
        ".card{position:absolute;left:50%;top:50%;will-change:transform;outline:none}" +
        ".inner{width:100%;height:100%;overflow:hidden;box-sizing:border-box;background:#ddd;will-change:transform}" +
        ".card:focus-visible .inner{outline:3px solid #3b82f6;outline-offset:3px}" +
        "img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;pointer-events:none}"

    class StackSpreadGallery extends HTMLElement {
        static get observedAttributes() {
            return ATTRS
        }

        constructor() {
            super()
            this._shadow = this.attachShadow({ mode: "open" })
            this._tick = this._tick.bind(this)
            this._raf = 0
            this._timers = []
            this._token = 0
            this._visible = false
            this._inView = false
            this._waiters = []
            this._box = { w: 1200, h: 600 }
        }

        connectedCallback() {
            var self = this
            this._c = readConfig(this)
            this._reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
            this._build()

            // Scale down to fit smaller boxes
            if (window.ResizeObserver) {
                this._ro = new ResizeObserver(function (entries) {
                    var r = entries[0].contentRect
                    if (r.width > 0 && r.height > 0) {
                        self._box = { w: r.width, h: r.height }
                        self._fit()
                    }
                })
                this._ro.observe(this)
            }

            // Start when 30% visible; pause motion while off-screen
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(
                    function (entries) {
                        var e = entries[entries.length - 1]
                        self._visible = e.isIntersecting
                        if (self._visible) {
                            var cb = self._waiters
                            self._waiters = []
                            cb.forEach(function (f) { f() })
                            self._kick()
                        }
                        if (!self._inView && e.intersectionRatio >= 0.3) {
                            self._inView = true
                            self._start()
                        }
                    },
                    { threshold: [0, 0.3] }
                )
                this._io.observe(this)
            } else {
                this._visible = this._inView = true
                this._start()
            }

            // Rebuild if the images inside the tag change (e.g. CMS)
            this._mo = new MutationObserver(function () {
                self._build()
                if (self._inView) self._start()
            })
            this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "alt", "srcset"] })
        }

        disconnectedCallback() {
            this._stop()
            if (this._ro) this._ro.disconnect()
            if (this._io) this._io.disconnect()
            if (this._mo) this._mo.disconnect()
            this._ro = this._io = this._mo = null
        }

        attributeChangedCallback() {
            if (!this._cards) return
            this._c = readConfig(this)
            this._build()
            if (this._inView) this._start()
        }

        // ---------- Build the cards ----------
        _build() {
            var self = this
            var c = this._c
            this._stop()

            var imgs = Array.prototype.slice.call(this.querySelectorAll("img")).slice(0, 16)
            var list = imgs
                .map(function (im, i) {
                    var src = im.getAttribute("src")
                    return src ? { src: src, srcset: im.getAttribute("srcset"), alt: im.getAttribute("alt") || "Gallery image " + (i + 1) } : null
                })
                .filter(Boolean)
            if (!list.length) {
                list = DEFAULT_IMAGES.map(function (src, i) { return { src: src, alt: "Gallery image " + (i + 1) } })
            }

            var shadowCss = c.shadow ? "0 " + Math.round(c["shadow-blur"] / 3) + "px " + c["shadow-blur"] + "px " + c["shadow-color"] : "none"
            var cw = c["card-width"]
            var ch = cw * c["height-ratio"]
            var root = this._shadow
            root.innerHTML = ""
            var style = document.createElement("style")
            style.textContent =
                CSS +
                ":host{height:" + c.height + ";max-width:" + (c["max-width"] > 0 ? c["max-width"] + "px" : "none") + "}" +
                ".card{width:" + cw + "px;height:" + ch + "px;margin-left:" + -cw / 2 + "px;margin-top:" + -ch / 2 + "px}" +
                ".inner{border-radius:" + c.radius + "px;box-shadow:" + shadowCss + ";border:" + (c.border > 0 ? c.border + "px solid " + c["border-color"] : "none") + "}"
            root.appendChild(style)

            var stage = document.createElement("div")
            stage.className = "stage"
            root.appendChild(stage)
            this._stage = stage

            this._staticMode = c.trigger === "static" || this._reduce
            this._clickable = c["click-to-front"] || c.trigger === "click"
            this._n = list.length
            this._phase = this._staticMode ? "spread" : "pile"
            this._shown = this._staticMode ? this._n : 0
            this._focus = this._n - 1
            this._hovered = -1
            this._open = false
            this._introDone = false
            this._userTook = false

            this._cards = list.map(function (item, i) {
                var el = document.createElement("div")
                el.className = "card"
                var inner = document.createElement("div")
                inner.className = "inner"
                var img = document.createElement("img")
                img.src = item.src
                if (item.srcset) img.srcset = item.srcset
                img.alt = item.alt
                img.draggable = false
                img.decoding = "async"
                inner.appendChild(img)
                el.appendChild(inner)
                stage.appendChild(el)

                if (self._clickable) {
                    el.style.cursor = "pointer"
                    el.tabIndex = 0
                    el.setAttribute("role", "button")
                    el.setAttribute("aria-label", item.alt)
                    el.addEventListener("keydown", function (e) {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            self._onCard(i)
                        }
                    })
                }
                el.addEventListener("click", function () { self._onCard(i) })
                // Hover lift only on cards that can actually be clicked
                el.addEventListener("pointerenter", function (e) {
                    if (e.pointerType === "touch" || !self._clickable) return
                    self._hovered = i
                    self._update()
                })
                el.addEventListener("pointerleave", function (e) {
                    if (e.pointerType === "touch") return
                    if (self._hovered === i) {
                        self._hovered = -1
                        self._update()
                    }
                })

                var card = { el: el, inner: inner, v: {} }
                OUTER.forEach(function (k) { card.v[k] = new Val(0, SMALL[k] ? 0.0005 : 0.02) })
                card.v.ly = new Val(0, 0.02)
                card.v.ls = new Val(1, 0.0005)
                return card
            })

            // Hover trigger: open the spread while the mouse is over the gallery
            if (!this._hoverBound) {
                this._hoverBound = true
                this.addEventListener("pointerenter", function (e) {
                    if (e.pointerType === "touch") return
                    self._open = true
                    self._hoverTrigger()
                })
                this.addEventListener("pointerleave", function (e) {
                    if (e.pointerType === "touch") return
                    self._open = false
                    self._hoverTrigger()
                })
            }

            this._fit()
            this._update(true) // place every card at its starting spot
        }

        _fit() {
            var c = this._c
            if (!this._stage || !c) return
            var n = this._n
            var rad = Math.PI / 180
            var cw = c["card-width"]
            var ch = cw * c["height-ratio"]
            var off = c["pile-offset"]
            var projW = cw * Math.abs(Math.cos(c.tilt * rad))
            var contentW = Math.max((n - 1) * c.spread + projW, cw + off * 2) + off * 2
            var contentH = Math.max(
                ch + projW * Math.abs(Math.tan(c.skew * rad)) + Math.abs(c.arc) + c["hover-lift"],
                ch * 1.1,
                c["click-to-front"] ? ch * c["front-size"] + c["stack-peek"] * Math.min(3, n - 1) : 0
            )
            var pad = c["fit-padding"]
            var fit = c["auto-fit"]
                ? Math.min(1, Math.max(0.05, (this._box.w - pad * 2) / contentW), Math.max(0.05, (this._box.h - pad * 2) / contentH))
                : 1
            this._stage.style.transform = "scale(" + fit + ")"
        }

        // ---------- Work out where every card should go ----------
        _update(snap) {
            var c = this._c
            var n = this._n
            var center = (n - 1) / 2
            var now = performance.now()
            var cw = c["card-width"]
            var ch = cw * c["height-ratio"]
            var phase = this._phase

            for (var i = 0; i < n; i++) {
                var card = this._cards[i]
                var rel = i - center
                var norm = center === 0 ? 0 : rel / center
                var visible = i < this._shown
                var top = i === n - 1
                var pileRot = top ? 0 : seeded(i, 1) * c["pile-messiness"]
                var pileX = top ? 0 : seeded(i, 2) * c["pile-offset"]
                var pileY = top ? 0 : seeded(i, 3) * c["pile-offset"]
                var target, tr, trOpacity
                var z = i + 1

                if (!visible) {
                    target = { x: pileX, y: pileY, rotate: pileRot, scale: c["grow-from"], rotateY: 0, skewY: 0, opacity: 0 }
                    tr = trOpacity = tween(0.3)
                } else if (phase === "pile") {
                    target = { x: pileX, y: pileY, rotate: pileRot, scale: 1, rotateY: 0, skewY: 0, opacity: 1 }
                    tr = spring(c["grow-time"], 0.15)
                    trOpacity = tween(Math.min(0.15, c["grow-time"]))
                } else if (phase === "focus") {
                    // Flat deck: clicked card in front and larger, the rest peek out above it
                    var d = (i - this._focus + n) % n
                    var s = Math.max(0.5, 1 - d * 0.05)
                    target = {
                        x: 0,
                        y: -d * c["stack-peek"] - (ch * c["front-size"] * (1 - s)) / 2,
                        rotate: 0,
                        scale: c["front-size"] * s,
                        rotateY: 0,
                        skewY: 0,
                        opacity: d > 3 ? 0 : 1
                    }
                    z = n + 10 - d
                    tr = trOpacity = spring(c["front-speed"], 0.12)
                } else {
                    target = { x: rel * c.spread, y: c.arc * norm * norm, rotate: 0, scale: 1, rotateY: c.tilt, skewY: c.skew, opacity: 1 }
                    z = c["on-top"] === "right" ? i + 1 : n - i
                    tr = trOpacity = spring(c["spread-time"], c.bounce, Math.abs(rel) * c.stagger)
                }

                OUTER.forEach(function (k) {
                    if (snap) card.v[k].snap(target[k])
                    else card.v[k].set(target[k], k === "opacity" ? trOpacity : tr, now)
                })

                // Hover lift happens on the inner layer so the hover area never moves
                var hover = this._hovered === i && phase === "spread"
                var htr = spring(c["hover-speed"], 0.1)
                if (snap) {
                    card.v.ly.snap(hover ? -c["hover-lift"] : 0)
                    card.v.ls.snap(hover ? c["hover-scale"] : 1)
                } else {
                    card.v.ly.set(hover ? -c["hover-lift"] : 0, htr, now)
                    card.v.ls.set(hover ? c["hover-scale"] : 1, htr, now)
                }

                card.el.style.zIndex = z
                card.el.style.pointerEvents = visible ? "auto" : "none"
                card.el.setAttribute("aria-hidden", visible ? "false" : "true")
                if (this._clickable) card.el.tabIndex = visible ? 0 : -1
            }
            if (snap) this._paint()
            this._kick()
        }

        _paint() {
            var p = this._c.perspective
            var pre = p > 0 ? "perspective(" + p + "px) " : ""
            for (var i = 0; i < this._cards.length; i++) {
                var card = this._cards[i]
                var v = card.v
                card.el.style.transform =
                    pre + "translate(" + v.x.v.toFixed(2) + "px," + v.y.v.toFixed(2) + "px) scale(" + v.scale.v.toFixed(4) +
                    ") rotate(" + v.rotate.v.toFixed(3) + "deg) rotateY(" + v.rotateY.v.toFixed(3) + "deg) skewY(" + v.skewY.v.toFixed(3) + "deg)"
                card.el.style.opacity = Math.max(0, Math.min(1, v.opacity.v)).toFixed(3)
                card.inner.style.transform = "translateY(" + v.ly.v.toFixed(2) + "px) scale(" + v.ls.v.toFixed(4) + ")"
            }
        }

        // ---------- Animation loop (runs only while something moves and is on screen) ----------
        _kick() {
            if (this._raf || !this._visible || !this._cards) return
            this._last = performance.now()
            this._raf = requestAnimationFrame(this._tick)
        }

        _tick(now) {
            this._raf = 0
            var dt = Math.min(0.05, Math.max(0, (now - this._last) / 1000))
            this._last = now
            var moving = false
            for (var i = 0; i < this._cards.length; i++) {
                var v = this._cards[i].v
                for (var k in v) if (v[k].step(now, dt)) moving = true
            }
            this._paint()
            if (moving && this._visible) this._raf = requestAnimationFrame(this._tick)
        }

        // ---------- Timeline ----------
        _stop() {
            this._token++
            this._timers.forEach(function (t) { clearTimeout(t) })
            this._timers = []
            this._waiters = []
            if (this._raf) cancelAnimationFrame(this._raf)
            this._raf = 0
        }

        _wait(s, token) {
            var self = this
            return new Promise(function (resolve) {
                self._timers.push(
                    setTimeout(function () {
                        if (token !== self._token) return
                        // Off-screen: hold the timeline until the gallery is back in view
                        if (self._visible) resolve()
                        else self._waiters.push(resolve)
                    }, Math.max(0, s) * 1000)
                )
            })
        }

        _start() {
            if (!this._cards) return
            if (this._staticMode) {
                this._phase = "spread"
                this._shown = this._n
                this._update(true)
                return
            }
            this._stop()
            this._run(this._token)
        }

        async _run(token) {
            var self = this
            var c = this._c
            var n = this._n
            var alive = function () { return token === self._token }

            // Cards pop in one by one, each growing on top of the pile
            var build = async function () {
                self._phase = "pile"
                self._shown = 0
                self._update()
                await self._wait(0.05, token)
                for (var k = 1; k <= n; k++) {
                    if (!alive()) return
                    self._shown = k
                    self._update()
                    await self._wait(c["card-interval"], token)
                }
                if (!alive()) return
                await self._wait(Math.max(0, c["grow-time"] - c["card-interval"]) + c["pause-before-spread"], token)
            }

            if (c.trigger === "auto") {
                while (alive()) {
                    await build()
                    if (!alive()) return
                    this._phase = "spread"
                    this._update()
                    if (!c.autoplay) return
                    await this._wait(c["spread-time"] + c.stagger * n + c["hold-spread"], token)
                    if (!alive()) return
                    // Back to the start: fold into the pile, then shrink away and rebuild
                    this._phase = "pile"
                    this._update()
                    await this._wait(c["spread-time"] * 0.7 + c["hold-stack"], token)
                    if (!alive()) return
                    this._shown = 0
                    this._update()
                    await this._wait(0.45, token)
                }
            } else {
                await build()
                if (!alive()) return
                this._introDone = true
                this._hoverTrigger()
            }
        }

        _hoverTrigger() {
            if (this._staticMode || this._c.trigger !== "hover" || !this._introDone || this._userTook) return
            this._phase = this._open ? "spread" : "pile"
            this._update()
        }

        // Clicking: a pile opens (click trigger), a spread card jumps to the front, the front card spreads again
        _onCard(i) {
            var c = this._c
            if (this._phase === "pile") {
                if (c.trigger === "click" && this._introDone) {
                    this._phase = "spread"
                    this._update()
                }
                return
            }
            if (!c["click-to-front"]) return
            if (!this._userTook) {
                // Once someone clicks a card, autoplay stops so it does not fight the visitor
                this._userTook = true
                this._token++
                this._timers.forEach(function (t) { clearTimeout(t) })
                this._timers = []
            }
            this._hovered = -1
            if (this._phase === "spread") {
                this._shown = this._n
                this._focus = i
                this._phase = "focus"
            } else {
                this._phase = "spread"
            }
            this._update()
        }
    }

    customElements.define("stack-spread-gallery", StackSpreadGallery)
})()
