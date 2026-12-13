/*!
 * Image Burst Gallery — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A neat stack of photo cards that flips open and bursts into a deep 3D
 * collage. Hover (or click) the stack: it swings fast to almost edge-on
 * while the cards pop out behind the top card, then turns back towards you
 * as the cards rush forward and spread out. Click again, press Esc or tap
 * outside to fold it back into a single card.
 * On desktop the whole collage glides after the mouse (front cards move
 * more than back cards) and hovered cards lift a little. On phones and
 * tablets a tap opens and closes it; press and hold a card to lift it.
 * Fully responsive: the card size is worked out from the box size, and
 * tall (portrait) boxes get a taller, narrower collage.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * Accessibility: the gallery is one button (Tab to focus, Enter or Space
 * to open and close, Esc to close) and every photo keeps its alt text.
 * With "Reduce motion" turned on it opens and closes instantly, and it
 * reacts if that setting changes while the page is open.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("image-burst-gallery")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-size": 26, // %, card width as a share of the gallery width (the collage also shrinks to fit)
        "card-ratio": 1.4, // card height = width x ratio
        "radius": 14, // px rounded corners
        "spread": 100, // %, how far the cards spread out
        "depth": 100, // %, how deep the 3D collage is
        "open-time": 1, // s, speed of the opening flip
        "close-time": 1, // s, speed of the closing flip
        "hover-lift": 14, // px a hovered card rises (for a 260px card; scales with the card size)
        "follow": 50, // %, how much the collage glides after the mouse (0 = off)
        "tilt": 0 // deg, extra 3D tilt towards the mouse while open (0 = off)
    }
    var BOOL = {
        "tap-outside": true, // a click or tap outside the gallery closes it
        "shadow": true // soft shadow under every card
    }
    var TEXT = {
        "height": "100vh", // any CSS height, or a number in px
        "open-on": "hover", // hover (hover or click) | click (click only)
        "background": "#000000" // any CSS colour, or "transparent"
    }
    var ATTRS = Object.keys(NUM).concat(Object.keys(BOOL), Object.keys(TEXT))

    // Photos used when no <img> is placed inside the tag
    var F = "https://framerusercontent.com/images/"
    var Q = "?scale-down-to=1024"
    var DEFAULT_IMAGES = [
        [F + "qPxFRT0vlhA9INVX5Q71qayo2LU.jpg" + Q, "Misty blue forest with a pink sun"],
        [F + "vVpRC5vMabd1kyk2oJKt4tms.jpg" + Q, "Figure in a suit against an orange sunset"],
        [F + "3dEm7ijLvvJgfJu3UltTwlFk4.jpg" + Q, "Red 3D shapes balanced on a stage"],
        [F + "tnhhSZFTZJJS9ozDNSjSwKHwJI.png" + Q, "Glowing metallic figure in blue light"],
        [F + "EqGyob9RLzLbdzlMOMzTcUCQ8.jpg" + Q, "Corduroy cap and yellow glasses on old books"],
        [F + "m8nuA78Jy1qwSjlEmuMbPwXh3A.jpg" + Q, "Silhouette with open arms on a grassy hill"],
        [F + "9ml8npIXwB41Ep2YfYvMaCIdAT4.png" + Q, "Daisies in a sunny meadow"],
        [F + "rMa6QNt6ZtAJvZ7EnXypmRLMg0.jpg" + Q, "Empty road curving through a dark forest"],
        [F + "9ml8npIXwB41Ep2YfYvMaCIdAT4.png" + Q, "Daisies in a sunny meadow"],
        [F + "vSx0VbbJ24LxDAbmt4GvmE0T4.png" + Q, "Dropper bottle against a cloudy sky"],
        [F + "i3c0zjA3mltUEhHUQVnAk9jPiOE.png" + Q, "Silhouette among glowing blue light panels"],
        [F + "MFnj3zPNsg32R3O4sQy0n8guuJI.jpg" + Q, "Red, blue and pink abstract gradient"]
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
        c["open-on"] = c["open-on"].toLowerCase() === "click" ? "click" : "hover"
        if (/^[\d.]+$/.test(c.height)) c.height += "px"
        return c
    }

    // Collage spots: [x in card widths, y in card heights, depth 0 (back) to 1 (front), size].
    // Card 1 (the top of the closed stack) ends up at the back on the right;
    // the rest come forward past it. Depths are uneven on purpose.
    var SLOTS = [
        [0.62, -0.06, 0.0, 1.0],
        [-0.1, 0.05, 1.0, 1.0],
        [0.98, -0.1, 0.78, 0.92],
        [-0.95, 0.14, 0.6, 0.96],
        [-0.15, -0.44, 0.24, 0.88],
        [0.5, 0.44, 0.48, 0.86],
        [-0.62, -0.3, 0.12, 0.92],
        [-0.45, 0.47, 0.36, 0.88],
        [1.36, 0.14, 0.18, 0.86],
        [-1.38, -0.02, 0.07, 0.95],
        [0.82, 0.34, 0.9, 0.84],
        [0.06, 0.58, 0.04, 0.92],
        [-0.78, -0.08, 0.86, 0.86],
        [0.26, -0.58, 0.14, 0.84]
    ]
    function slotFor(i) {
        var base = SLOTS[i % SLOTS.length]
        var loop = Math.floor(i / SLOTS.length)
        if (loop === 0) return base
        // Extra cards beyond the 14 spots tuck in behind, nudged sideways
        var side = loop % 2 === 1 ? 1 : -1
        return [base[0] + side * 0.22 * loop, base[1] + 0.12 * loop, Math.max(0.02, base[2] - 0.35 * loop), base[3] * 0.9]
    }

    // Small repeatable "random" numbers (0..1) so every card is a bit different
    function hash(i, salt) {
        var s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
        return s - Math.floor(s)
    }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3) }
    function mix(a, b, t) { return a + (b - a) * t }

    // cubic-bezier easing, same curves as CSS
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
    var LINEAR = function (t) { return t }
    var EASE_TO_EDGE = bezier(0.45, 0, 0.9, 0.55)
    var EASE_OPEN_A = bezier(0.15, 0.75, 0.4, 1)
    var EASE_OPEN_B = bezier(0.2, 0.5, 0.4, 1)
    var EASE_CLOSE_A = bezier(0.6, 0, 0.8, 0.5)
    var EASE_CLOSE_B = bezier(0.6, 0, 0.85, 0.25)
    var EASE_CLOSE_C = bezier(0.1, 0.45, 0.55, 1)

    // A springy number (mouse follow, tilt, hover lift)
    function Spring(v, k, c, m) {
        this.v = this.to = v
        this.vel = 0
        this.k = k
        this.c = c
        this.m = m || 1
    }
    Spring.prototype.step = function (dt) {
        if (this.v === this.to && this.vel === 0) return false
        var steps = Math.max(1, Math.ceil(dt / 0.004))
        var h = dt / steps
        for (var s = 0; s < steps; s++) {
            var a = (-this.k * (this.v - this.to) - this.c * this.vel) / this.m
            this.vel += a * h
            this.v += this.vel * h
        }
        if (Math.abs(this.v - this.to) < 0.01 && Math.abs(this.vel) < 0.05) {
            this.v = this.to
            this.vel = 0
        }
        return true
    }
    Spring.prototype.snap = function (v) {
        this.v = this.to = v
        this.vel = 0
    }

    var CSS =
        ":host{display:block;position:relative;width:100%;min-height:200px;overflow:hidden;cursor:pointer;outline:none;" +
        "user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}" +
        ":host(:focus-visible){box-shadow:inset 0 0 0 2px #4d9fff}" +
        // The two full-size layers let the pointer through, so cards deep in
        // the 3D scene (behind the layers' flat plane) still get hovered.
        ".stage{position:absolute;inset:0;pointer-events:none}" +
        ".layer{position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none}" +
        ".card{position:absolute;left:50%;top:50%;transform-style:preserve-3d;pointer-events:auto}" +
        ".inner{position:absolute;inset:0;overflow:hidden;background:#1a1a1a}" +
        "img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none;-webkit-touch-callout:none}"

    class ImageBurstGallery extends HTMLElement {
        static get observedAttributes() {
            return ATTRS
        }

        constructor() {
            super()
            this._shadow = this.attachShadow({ mode: "open" })
            this._tick = this._tick.bind(this)
            this._raf = 0
            this._tweens = []
            this._token = 0
            this._visible = true
            this._size = { w: 1200, h: 800 }
            // Motion state: spin = swing of the whole group (deg),
            // deck 0 = flat stack → 1 = spread into a deck, spread 0 = deck → 1 = collage,
            // mode = which deck, hop = mirrored side after passing edge-on
            this._m = { spin: 0, deck: 0, spread: 0, mode: 0, hop: 0 }
            this._fx = new Spring(0, 60, 16, 0.8)
            this._fy = new Spring(0, 60, 16, 0.8)
            this._rx = new Spring(0, 90, 18)
            this._ry = new Spring(0, 90, 18)
            this._open = false
            this._hovered = -1
            this._pressed = -1
        }

        connectedCallback() {
            var self = this
            this._c = readConfig(this)
            if (!this.hasAttribute("tabindex")) this.tabIndex = 0
            this.setAttribute("role", "button")

            // Live checks: mouse vs touch, and "Reduce motion"
            this._mqHover = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null
            this._mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
            this._onReduce = function () {
                self._reduce = !!(self._mqReduce && self._mqReduce.matches)
                if (self._reduce) self._jump(self._open)
            }
            this._onReduce()
            if (this._mqReduce && this._mqReduce.addEventListener) this._mqReduce.addEventListener("change", this._onReduce)

            this._build()
            this._bind()

            if (window.ResizeObserver) {
                this._ro = new ResizeObserver(function (entries) {
                    var r = entries[0].contentRect
                    if (r.width > 0 && r.height > 0 && (r.width !== self._size.w || r.height !== self._size.h)) {
                        self._size = { w: r.width, h: r.height }
                        self._layout()
                    }
                })
                this._ro.observe(this)
            }

            // Pause the animation loop while off screen
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(function (entries) {
                    self._visible = entries[entries.length - 1].isIntersecting
                    if (self._visible) self._kick()
                })
                this._io.observe(this)
            }

            // Rebuild if the images inside the tag change (e.g. CMS)
            this._mo = new MutationObserver(function () { self._build() })
            this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "alt", "srcset"] })
        }

        disconnectedCallback() {
            this._stopTweens()
            if (this._raf) cancelAnimationFrame(this._raf)
            this._raf = 0
            cancelAnimationFrame(this._moveFrame)
            this._moveFrame = 0
            clearTimeout(this._pressTimer)
            this._watchOutside(false)
            if (this._ro) this._ro.disconnect()
            if (this._io) this._io.disconnect()
            if (this._mo) this._mo.disconnect()
            if (this._mqReduce && this._mqReduce.removeEventListener) this._mqReduce.removeEventListener("change", this._onReduce)
            this._ro = this._io = this._mo = null
            this._unbind()
        }

        attributeChangedCallback() {
            if (!this._cards) return
            this._c = readConfig(this)
            this._build()
        }

        // ---------- Build the cards ----------
        _build() {
            var self = this
            var c = this._c
            this._stopTweens()
            this._open = false
            this._hovered = this._pressed = -1
            this._watchOutside(false)
            var m = this._m
            m.spin = m.deck = m.spread = m.mode = m.hop = 0
            this._updateAria()

            var list = Array.prototype.slice.call(this.querySelectorAll("img"))
                .map(function (im, i) {
                    var src = im.getAttribute("src")
                    return src ? { src: src, srcset: im.getAttribute("srcset"), alt: im.getAttribute("alt") || "Gallery image " + (i + 1) } : null
                })
                .filter(Boolean)
                .slice(0, 24)
            if (!list.length) list = DEFAULT_IMAGES.map(function (d) { return { src: d[0], alt: d[1] } })
            this._list = list

            var root = this._shadow
            root.innerHTML = ""
            var style = document.createElement("style")
            style.textContent =
                CSS +
                ":host{height:" + c.height + ";background:" + c.background + "}" +
                ".inner{border-radius:" + c.radius + "px;box-shadow:" +
                (c.shadow ? "0 18px 40px rgba(0,0,0,0.45),0 2px 6px rgba(0,0,0,0.3)" : "none") + "}"
            root.appendChild(style)

            // Stage (3D perspective) > layer 1: mouse follow + tilt > layer 2: the flip
            this._stage = document.createElement("div")
            this._stage.className = "stage"
            this._l1 = document.createElement("div")
            this._l1.className = "layer"
            this._l2 = document.createElement("div")
            this._l2.className = "layer"
            this._l1.appendChild(this._l2)
            this._stage.appendChild(this._l1)
            root.appendChild(this._stage)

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
                if (i > 2) img.loading = "lazy"
                inner.appendChild(img)
                el.appendChild(inner)
                self._l2.appendChild(el)

                el.addEventListener("pointerenter", function (e) { self._cardEnter(i, e) })
                el.addEventListener("pointerleave", function () {
                    if (self._hovered === i) {
                        self._hovered = -1
                        self._lifts()
                    }
                })
                el.addEventListener("pointerdown", function (e) { self._cardDown(i, e) })
                el.addEventListener("pointerup", function () { self._cardUp() })
                el.addEventListener("pointercancel", function () { self._cardUp() })

                // Hover lift happens on the inner layer so the hover area never moves
                return { el: el, inner: inner, ly: new Spring(0, 260, 26), ls: new Spring(1, 260, 26) }
            })

            this._layout()
        }

        // ---------- Layout: card size and collage spots from the box size ----------
        _layout() {
            var c = this._c
            if (!this._cards) return
            var W = this._size.w
            var H = this._size.h
            var n = this._cards.length
            var portrait = W / H < 0.9
            var small = W < 810
            var xs = (portrait ? 0.6 : 1) * (c.spread / 100)
            var ys = (portrait ? 1.6 : 1) * (c.spread / 100)
            var ratio = Math.max(0.4, c["card-ratio"])
            var d = Math.max(0, c.depth / 100)

            var raw = this._cards.map(function (_, i) { return slotFor(i) })
            var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
            raw.forEach(function (s) {
                minX = Math.min(minX, s[0]); maxX = Math.max(maxX, s[0])
                minY = Math.min(minY, s[1]); maxY = Math.max(maxY, s[1])
            })
            var cx = (minX + maxX) / 2
            var cy = (minY + maxY) / 2
            var halfX = ((maxX - minX) / 2) * xs + 0.1 * d
            var halfY = ((maxY - minY) / 2) * ys

            // Front cards look bigger through the perspective; leave room
            var grow = 1 + 0.25 * d
            var byW = (W * 0.56) / ((halfX + 0.5) * grow)
            var byH = (H * 0.56) / ((halfY + 0.5) * ratio * grow)
            var byPct = W * (c["card-size"] / 100) * (small ? 1.6 : 1)
            var cw = Math.max(40, Math.min(byPct, byW, byH))
            var ch = cw * ratio

            // Opening deck: uneven gaps going back from the top card, centred
            // on the pivot so edge-on it fans out on both sides
            var gaps = raw.map(function (_, i) { return i > 0 ? cw * (0.05 + 0.07 * hash(i, 1)) * Math.max(0.3, d) : 0 })
            var total = gaps.reduce(function (a, b) { return a + b }, 0)
            var back = 0
            var ex = 0
            var ey = 0
            var geo = raw.map(function (s, i) {
                back += gaps[i]
                var colX = (s[0] - cx) * xs * cw
                var colY = (s[1] - cy) * ys * ch
                var colZ = (s[2] - 0.5) * cw * 2.0 * d
                ex = Math.max(ex, Math.abs(colX) + (cw * s[3]) / 2)
                ey = Math.max(ey, Math.abs(colY) + (ch * s[3]) / 2)
                return {
                    x: colX, y: colY, z: colZ, size: s[3],
                    stack: -i * 0.8,
                    dx: (hash(i, 2) - 0.5) * cw * 0.1,
                    dy: (hash(i, 3) - 0.5) * ch * 0.2,
                    dz: total / 2 - back,
                    cx: colX * 0.12, cy: colY * 0.3, cz: colZ * 0.3,
                    deckLag: n > 1 ? (i / (n - 1)) * 0.45 : 0,
                    spreadLag: hash(i, 4) * 0.14
                }
            })
            this._geo = {
                cw: cw,
                ch: ch,
                cards: geo,
                // free space between the cards and the box edge, open / closed
                roomX: Math.max(0, W / 2 - ex * grow),
                roomY: Math.max(0, H / 2 - ey * grow),
                roomClosedX: Math.max(0, W / 2 - cw * 0.6),
                roomClosedY: Math.max(0, H / 2 - ch * 0.6)
            }
            this._liftPx = c["hover-lift"] * Math.max(0.5, Math.min(1.3, cw / 260))
            this._stage.style.perspective = cw * 7.5 + "px"
            this._cards.forEach(function (card) {
                var s = card.el.style
                s.width = cw + "px"
                s.height = ch + "px"
                s.marginLeft = -cw / 2 + "px"
                s.marginTop = -ch / 2 + "px"
            })
            this._lifts()
            this._paint()
        }

        // ---------- Drawing ----------
        _paint() {
            var g = this._geo
            if (!g) return
            var m = this._m
            this._l1.style.transform =
                "translateX(" + this._fx.v.toFixed(2) + "px) translateY(" + this._fy.v.toFixed(2) + "px) rotateX(" +
                this._rx.v.toFixed(3) + "deg) rotateY(" + this._ry.v.toFixed(3) + "deg)"
            this._l2.style.transform = "rotateY(" + m.spin.toFixed(3) + "deg)"
            // The group spins one way through edge-on. At edge-on the spin jumps
            // from +90 to -90 and the deck is mirrored (x and z flipped), which
            // looks identical, so it carries on turning without showing backs.
            var sign = m.hop ? -1 : 1
            for (var i = 0; i < this._cards.length; i++) {
                var c = g.cards[i]
                var card = this._cards[i]
                var lag = c.deckLag * (1 - m.mode)
                var d = easeOut(clamp01((m.deck - lag) / (1 - lag)))
                var s = easeOut(clamp01((m.spread - c.spreadLag) / (1 - c.spreadLag)))
                var x1 = sign * mix(c.dx, c.cx, m.mode) * d
                var y1 = mix(c.dy, c.cy, m.mode) * d
                var z1 = mix(c.stack, sign * mix(c.dz, c.cz, m.mode), d)
                card.el.style.transform =
                    "translate3d(" + mix(x1, c.x, s).toFixed(2) + "px," + mix(y1, c.y, s).toFixed(2) + "px," +
                    mix(z1, c.z, s).toFixed(2) + "px) scale(" + mix(1, c.size, s).toFixed(4) + ")"
                card.inner.style.transform = "translateY(" + card.ly.v.toFixed(2) + "px) scale(" + card.ls.v.toFixed(4) + ")"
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
            var m = this._m
            // Tweens advance by frame time, so they freeze while off screen
            var list = this._tweens.slice()
            for (var t = 0; t < list.length; t++) {
                var tw = list[t]
                tw.time += dt
                moving = true
                if (tw.time < tw.delay) continue
                var p = tw.dur > 0 ? Math.min(1, (tw.time - tw.delay) / tw.dur) : 1
                if (tw.from === null) tw.from = m[tw.key]
                m[tw.key] = tw.from + (tw.to - tw.from) * tw.ease(p)
                if (p >= 1) {
                    this._tweens.splice(this._tweens.indexOf(tw), 1)
                    tw.done()
                }
            }
            var springs = [this._fx, this._fy, this._rx, this._ry]
            for (var i = 0; i < this._cards.length; i++) springs.push(this._cards[i].ly, this._cards[i].ls)
            for (var k = 0; k < springs.length; k++) if (springs[k].step(dt)) moving = true
            this._paint()
            if ((moving || this._tweens.length) && this._visible) this._raf = requestAnimationFrame(this._tick)
        }

        // Animate one motion value; resolves when done (or when stopped)
        _tween(key, to, dur, ease, delay) {
            var self = this
            return new Promise(function (resolve) {
                self._tweens.push({ key: key, from: null, to: to, dur: Math.max(0, dur), ease: ease, delay: delay || 0, time: 0, done: resolve })
                self._kick()
            })
        }
        _stopTweens() {
            this._token++
            var list = this._tweens
            this._tweens = []
            list.forEach(function (tw) { tw.done() })
        }

        // ---------- Open / close timeline ----------
        // Matched frame by frame to the Framer version (at open-time 1s):
        //  open  0.00-0.26s  speed up into edge-on; cards pop out behind the top card
        //        0.26-0.47s  carry on turning, fast, to ~20deg; cards spread out
        //        ...-2.27s   long soft settle to flat
        //  close the opening in reverse: slow start, fast into edge-on while
        //        the cards gather, then ease out into the flat stack
        _jump(toOpen) {
            this._stopTweens()
            var m = this._m
            m.spin = m.mode = m.hop = 0
            m.deck = m.spread = toOpen ? 1 : 0
            this._paint()
        }

        async _play(toOpen) {
            var self = this
            this._stopTweens()
            var id = this._token
            var m = this._m
            var c = this._c
            if (this._reduce) return this._jump(toOpen)

            // Half turn to edge-on, then hop to the mirrored side and keep
            // turning the same way. Skipped when already past the hop.
            var turnToEdge = async function (dur, ease, extra) {
                if (m.spin <= -45) return true
                await Promise.all([self._tween("spin", 90, dur, ease)].concat(extra))
                if (id !== self._token) return false
                m.hop = 1 - m.hop
                m.spin = -90
                return true
            }

            if (toOpen) {
                var T = Math.max(0.3, c["open-time"])
                if (m.deck < 0.05) {
                    m.mode = 0
                    m.hop = 0
                }
                var p1 = 0.26 * T
                var p2 = 0.21 * T
                var p3 = 1.8 * T
                var ok = await turnToEdge(p1, EASE_TO_EDGE, [this._tween("deck", 1, p1, LINEAR)])
                if (!ok) return
                m.deck = 1
                var mid = Math.max(m.spin, -22)
                var spinOpen = async function () {
                    await self._tween("spin", mid, p2, EASE_OPEN_A)
                    if (id === self._token) await self._tween("spin", 0, p3, EASE_OPEN_B)
                }
                await Promise.all([spinOpen(), this._tween("spread", 1, 0.6 * T, LINEAR)])
            } else {
                var T2 = Math.max(0.3, c["close-time"])
                var a = 0.4 * T2
                var b = 0.21 * T2
                var cc = 0.26 * T2
                if (m.spread > 0.95) {
                    m.mode = 0
                    m.hop = 1
                }
                if (m.spin < 45) {
                    var mid2 = Math.min(m.spin, -22)
                    var gather = Math.min(0.6 * T2, a + b)
                    var spinClose = async function () {
                        await self._tween("spin", mid2, a, EASE_CLOSE_A)
                        if (id === self._token) await self._tween("spin", -90, b, EASE_CLOSE_B)
                    }
                    await Promise.all([spinClose(), this._tween("spread", 0, gather, LINEAR, a + b - gather)])
                    if (id !== this._token) return
                    m.hop = 1 - m.hop
                    m.spin = 90
                }
                await Promise.all([
                    this._tween("spin", 0, cc, EASE_CLOSE_C),
                    this._tween("spread", 0, cc, LINEAR),
                    this._tween("deck", 0, cc, LINEAR)
                ])
                if (id !== this._token) return
                m.mode = 0
                m.hop = 0
            }
        }

        _setOpen(o) {
            this._open = o
            this._updateAria()
            this._watchOutside(o && this._c["tap-outside"])
            this._play(o)
        }

        _close() {
            this._setOpen(false)
            this._hovered = this._pressed = -1
            this._rx.to = this._ry.to = 0
            this._lifts()
        }

        _toggle() {
            if (this._open) {
                this._suppressHover = true
                this._close()
            } else {
                this._setOpen(true)
            }
        }

        _updateAria() {
            this.setAttribute("aria-expanded", this._open ? "true" : "false")
            this.setAttribute("aria-label", this._open ? "Close image stack" : "Open image stack")
        }

        // Hover lift targets for every card
        _lifts() {
            if (!this._cards) return
            for (var i = 0; i < this._cards.length; i++) {
                var up = this._open && (this._hovered === i || this._pressed === i)
                var card = this._cards[i]
                if (this._reduce) {
                    card.ly.snap(up ? -this._liftPx : 0)
                    card.ls.snap(up ? 1.025 : 1)
                } else {
                    card.ly.to = up ? -this._liftPx : 0
                    card.ls.to = up ? 1.025 : 1
                }
            }
            this._kick()
            if (this._reduce) this._paint()
        }

        _canHover() {
            return !!(this._mqHover && this._mqHover.matches)
        }

        // ---------- Pointer and keyboard ----------
        _cardEnter(i, e) {
            if (e.pointerType !== "mouse" || !this._canHover()) return
            if (!this._open) {
                if (this._c["open-on"] === "hover" && !this._suppressHover) {
                    this._hoverOpenedAt = Date.now()
                    this._setOpen(true)
                }
                return
            }
            this._hovered = i
            this._lifts()
        }

        _cardDown(i, e) {
            if (e.pointerType === "mouse" || !this._open) return
            var self = this
            this._longPress = false
            this._pressed = i
            this._lifts()
            clearTimeout(this._pressTimer)
            this._pressTimer = setTimeout(function () { self._longPress = true }, 350)
        }

        _cardUp() {
            clearTimeout(this._pressTimer)
            if (this._pressed !== -1) {
                this._pressed = -1
                this._lifts()
            }
        }

        _bind() {
            var self = this
            this._h = {
                click: function () {
                    if (self._longPress) {
                        self._longPress = false
                        return
                    }
                    // A click right after hover opened it means "open", not "close"
                    if (self._open && Date.now() - (self._hoverOpenedAt || 0) < 900) return
                    self._toggle()
                },
                keydown: function (e) {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        self._toggle()
                    } else if (e.key === "Escape" && self._open) {
                        self._close()
                    }
                },
                pointermove: function (e) {
                    if (e.pointerType !== "mouse" || !self._canHover() || self._reduce) return
                    self._movePoint = { x: e.clientX, y: e.clientY }
                    // One update per animation frame
                    if (!self._moveFrame) self._moveFrame = requestAnimationFrame(function () { self._applyMove() })
                },
                pointerleave: function () {
                    cancelAnimationFrame(self._moveFrame)
                    self._moveFrame = 0
                    self._movePoint = null
                    self._suppressHover = false
                    self._hovered = -1
                    self._rx.to = self._ry.to = 0
                    self._fx.to = self._fy.to = 0
                    self._lifts()
                }
            }
            for (var k in this._h) this.addEventListener(k, this._h[k])
        }

        _unbind() {
            if (!this._h) return
            for (var k in this._h) this.removeEventListener(k, this._h[k])
            this._h = null
        }

        _applyMove() {
            this._moveFrame = 0
            var pt = this._movePoint
            var g = this._geo
            if (!pt || !g) return
            var r = this.getBoundingClientRect()
            if (r.width <= 0 || r.height <= 0) return
            // -1 (left / top edge) to 1 (right / bottom edge)
            var nx = Math.max(-1, Math.min(1, ((pt.x - r.left) / r.width - 0.5) * 2))
            var ny = Math.max(-1, Math.min(1, ((pt.y - r.top) / r.height - 0.5) * 2))
            var c = this._c
            if (c.follow > 0) {
                // Glide at most into the free space around the cards (so they
                // are not cut off), never more than 18% of the box, with a
                // small minimum so the effect is still felt on full layouts
                var roomX = this._open ? g.roomX : g.roomClosedX
                var roomY = this._open ? g.roomY : g.roomClosedY
                var amt = c.follow / 100
                this._fx.to = nx * amt * Math.max(r.width * 0.03, Math.min(r.width * 0.18, roomX))
                this._fy.to = ny * amt * Math.max(r.height * 0.03, Math.min(r.height * 0.18, roomY))
            }
            if (this._open && c.tilt > 0) {
                this._ry.to = nx * c.tilt
                this._rx.to = -ny * c.tilt
            }
            this._kick()
        }

        // A click or tap anywhere outside closes it (only listens while open)
        _watchOutside(on) {
            var self = this
            if (on && !this._outside) {
                this._outside = function (e) {
                    var path = e.composedPath ? e.composedPath() : []
                    if (path.indexOf(self) !== -1 || self.contains(e.target)) return
                    self._close()
                }
                document.addEventListener("pointerdown", this._outside, true)
            } else if (!on && this._outside) {
                document.removeEventListener("pointerdown", this._outside, true)
                this._outside = null
            }
        }
    }

    customElements.define("image-burst-gallery", ImageBurstGallery)
})()
