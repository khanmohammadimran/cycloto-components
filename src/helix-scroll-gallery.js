/*!
 * Helix Scroll Gallery — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * A 3D spiral of curved image cards that turns as you scroll. Each card
 * leans with the spiral like a strip wrapped round a cylinder, and cards
 * that face away show the back of the image: a mirror version.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace or plain
 * HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("helix-scroll-gallery")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "scroll-length": 400, // how long the page stays pinned, in vh (100 = one screen)
        "spins": 1.5, // full turns over the whole scroll
        "cards-per-turn": 7, // cards in one turn of the spiral
        "radius": 42, // spiral width, % of the screen (capped on wide screens so cards stay in proportion)
        "card-gap": 0.25, // space between cards (0 = touching, 0.8 = very spread out)
        "card-ratio": 1.15, // card height ÷ width (1 = square, 1.5 = tall)
        "rise": 0.45, // how steeply the spiral climbs
        "tilt": 0, // degrees: lean the whole spiral sideways
        "corners": 10, // px rounded corners
        "mirror-dim": 0.35, // how much darker the mirrored backs are (0 – 1)
        "perspective": 1600, // camera distance: lower = stronger 3D
        "smoothing": 0.12, // how quickly it catches up with the scroll (0.02 = floaty, 1 = instant)
    }
    var STR = {
        "direction": "left", // "left" or "right"
        "travel": "spiral", // "spiral" = cards move along the spiral, "spin" = it only turns
        "background": "#0A0A0A",
        "height": "600px", // only used when pin="false"
    }
    var BOOL = {
        "pin": true, // keep it on screen while scrolling
        "curved": true, // bend cards round the spiral
        "card-lean": true, // cards lean with the spiral's slope
        "edge-fade": true, // soft fade at the top and bottom
    }

    var U = function (id) {
        return "https://framerusercontent.com/images/" + id + ".jpg?scale-down-to=1024"
    }
    var DEFAULT_ITEMS = [
        ["f2Hiv3rPl9FINhAf2tO1Qlb6n4", "Black sports car on a highway"],
        ["a25vuEwK0o7UbP6ExNehX5D3o", "Muscle car front view"],
        ["zE5ZDlL9Adr7j8fxYybXVmmkSUE", "Sports car in a garage"],
        ["yIKwilrvAxAhYLjF4pHvVTT2Ag", "Purple and blue abstract waves"],
        ["HKLy8oDLBssZVPQWN6PCuugCjug", "Colourful abstract gradient"],
        ["rzEBHAc8TZpZZxRsKfXLRf2tlQs", "Blue line-wave abstract"],
        ["0EH6BsMJwWJo52gJrUr9CXR1eMY", "Red to blue gradient"],
        ["kvMArpoKK1a4hOM8gr1441XPe3Q", "Road cyclists racing"],
        ["m1fqbKkmeMCUTqhlgIdGJPSv7w", "Loaded gravel bike at sunset"],
    ].map(function (d) {
        return { src: U(d[0]), alt: d[1] }
    })

    var CSS =
        ":host{display:block;position:relative;width:100%}" +
        ":host([hidden]){display:none}" +
        ".stage{top:0;left:0;width:100%;overflow:hidden;contain:paint}" +
        ".helix{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}" +
        ".sl{position:absolute;transform-style:preserve-3d}" +
        ".f,.b{position:absolute;inset:0;overflow:hidden;background:#161616;backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
        ".b{transform:rotateY(180deg)}" +
        ".m{position:absolute;inset:0;transform:scaleX(-1)}" +
        ".sl img{position:absolute;top:0;max-width:none;object-fit:cover;display:block;pointer-events:none;user-select:none;-webkit-user-drag:none}" +
        ".dim{position:absolute;inset:0}" +
        ".fade{position:absolute;left:0;right:0;height:18%;pointer-events:none;z-index:2}" +
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);margin:0;padding:0}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }

    // ---------- The element ----------
    class HelixScrollGallery extends HTMLElement {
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

        // Every <img> inside the tag becomes a card (they repeat round the spiral).
        readItems() {
            var out = []
            var imgs = this.querySelectorAll("img")
            for (var i = 0; i < imgs.length; i++) {
                var src = imgs[i].getAttribute("src") || imgs[i].getAttribute("data-src")
                if (src) out.push({ src: src, alt: imgs[i].getAttribute("alt") || "" })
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
                this.cur = -1 // current (smoothed) progress, 0 – 1
                this.target = 0.5
                this.raf = 0
                this.size = { w: 0, h: 0 }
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
            // Rebuild the cards when the stage changes size (responsive)
            this.ro = new ResizeObserver(function () {
                var r = self.stage.getBoundingClientRect()
                var w = Math.round(r.width), h = Math.round(r.height)
                if (w > 0 && h > 0 && (Math.abs(w - self.size.w) > 1 || Math.abs(h - self.size.h) > 1)) {
                    self.size = { w: w, h: h }
                    self.build()
                }
            })
            this.ro.observe(this.stage)
            // Only do work while the gallery is on screen
            this.io = new IntersectionObserver(function (e) {
                self.inView = e[0].isIntersecting
                if (self.inView) self.onScroll()
            })
            this.io.observe(this)
        }

        disconnectedCallback() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this.ro) this.ro.disconnect()
            if (this.io) this.io.disconnect()
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
        }

        attributeChangedCallback() {
            if (!this._root) return
            this.readConfig()
            this.render()
            this.size = { w: 0, h: 0 }
            this.onScroll()
        }

        // Outer frame: tall host + sticky stage (pinned) or a plain box
        render() {
            var c = this.c
            this.style.height = c.pin ? Math.max(100, c["scroll-length"]) + "vh" : c.height
            this.style.background = c.background
            var stageStyle = c.pin
                ? "position:sticky;height:100vh;height:100svh;"
                : "position:absolute;height:100%;"
            var fade = c["edge-fade"]
                ? '<div class="fade" style="top:0;background:linear-gradient(' + c.background + ',transparent)"></div>' +
                  '<div class="fade" style="bottom:0;background:linear-gradient(transparent,' + c.background + ')"></div>'
                : ""
            var list = this.items
                .map(function (it) {
                    return '<li><img alt="' + it.alt.replace(/"/g, "&quot;") + '" src="' + it.src.replace(/"/g, "&quot;") + '" loading="lazy"></li>'
                })
                .join("")
            this._root.innerHTML =
                "<style>" + CSS + "</style>" +
                '<div class="stage" part="stage" style="' + stageStyle + "background:" + c.background + ";perspective:" + c.perspective + 'px">' +
                '<div class="helix" aria-hidden="true"></div>' + fade +
                '<ul class="sr">' + list + "</ul></div>"
            this.stage = this._root.querySelector(".stage")
            this.helix = this._root.querySelector(".helix")
            if (this.ro) {
                this.ro.disconnect()
                this.ro.observe(this.stage)
            }
        }

        // Build all the card slices for the current stage size
        build() {
            var c = this.c, w = this.size.w, h = this.size.h
            var perTurn = Math.max(3, Math.round(c["cards-per-turn"]))
            var gap = clamp(c["card-gap"], 0, 0.8)
            var stepRad = (Math.PI * 2) / perTurn
            var stepDeg = 360 / perTurn
            var base = Math.min(w, h * 1.3)
            // Wide on phones; on short, wide screens the size is capped so cards stay in proportion
            var maxR = (h * 0.26) / (stepRad * (1 - gap) * c["card-ratio"])
            var R = Math.max(60, Math.min(base * (c.radius / 100), maxR))
            var cardW = R * stepRad * (1 - gap)
            var cardH = cardW * c["card-ratio"]
            var pitch = Math.max(4, cardH * c.rise)
            var lean = c["card-lean"]
            var skewDeg = lean ? (Math.atan(pitch / (R * stepRad)) * 180) / Math.PI : 0
            var dirSign = c.direction === "right" ? 1 : -1
            var screw = c.travel !== "spin"
            var totalRot = c.spins * 360 * dirSign
            var travelCards = screw ? Math.ceil(Math.abs(totalRot / stepDeg)) : 0
            var diag = Math.hypot(w, h) / 2 + cardH * 1.5
            var startIdx = -Math.ceil(diag / pitch) - (screw && totalRot > 0 ? travelCards : 0)
            var endIdx = Math.ceil(diag / pitch) + (screw && totalRot < 0 ? travelCards : 0)
            var count = Math.min(160, endIdx - startIdx + 1)
            var slices = c.curved ? 6 : 1
            var sliceRad = cardW / R / slices
            // Each slice is a chord of the circle; it overlaps its neighbours by 2px to hide seams
            var sliceTrue = c.curved ? 2 * R * Math.sin(sliceRad / 2) : cardW
            var ov = c.curved ? 2 : 0
            var sliceW = sliceTrue + ov * 2
            var imgW = sliceTrue * slices
            var cr = c.corners
            var dim = clamp(c["mirror-dim"], 0, 1)
            var items = this.items
            var html = []

            for (var n = 0; n < count; n++) {
                var i = startIdx + n
                var angle = i * stepDeg
                var y = i * pitch
                var item = items[((i % items.length) + items.length) % items.length]
                for (var k = 0; k < slices; k++) {
                    var off = ((k + 0.5 - slices / 2) * sliceRad * 180) / Math.PI
                    var first = k === 0, last = k === slices - 1
                    var rad = (first ? cr : 0) + "px " + (last ? cr : 0) + "px " + (last ? cr : 0) + "px " + (first ? cr : 0) + "px"
                    var radB = (last ? cr : 0) + "px " + (first ? cr : 0) + "px " + (first ? cr : 0) + "px " + (last ? cr : 0) + "px"
                    var ty = y + (lean ? (off / stepDeg) * pitch : 0)
                    var face =
                        '<img src="' + item.src.replace(/"/g, "&quot;") + '" alt="" draggable="false" decoding="async" style="left:' + (ov - k * sliceTrue) + "px;width:" + imgW + "px;height:" + cardH + 'px">'
                    html.push(
                        '<div class="sl" style="left:' + -sliceW / 2 + "px;top:" + -cardH / 2 + "px;width:" + sliceW + "px;height:" + cardH +
                            "px;transform:translateY(" + ty + "px) rotateY(" + (angle + off) + "deg) translateZ(" + R + "px) skewY(" + skewDeg + 'deg)">' +
                            // Front: the image as uploaded
                            '<div class="f" style="border-radius:' + rad + '">' + face + "</div>" +
                            // Back: the same image seen from behind = the mirror version, slightly darker
                            '<div class="b" style="border-radius:' + radB + '"><div class="m">' + face +
                            (dim > 0 ? '<div class="dim" style="background:rgba(0,0,0,' + dim + ')"></div>' : "") +
                            "</div></div></div>"
                    )
                }
            }
            this.helix.innerHTML = html.join("")
            this.geo = { totalRot: totalRot, screw: screw, stepDeg: stepDeg, pitch: pitch, tilt: c.tilt }
            this.apply(this.cur < 0 ? this.read() : this.cur)
        }

        // Scroll position → progress 0 – 1
        read() {
            var r = this.getBoundingClientRect()
            var vh = window.innerHeight
            if (this.c.pin) {
                var dist = r.height - vh
                return dist > 0 ? clamp(-r.top / dist, 0, 1) : 0.5
            }
            return clamp((vh - r.top) / (vh + r.height), 0, 1)
        }

        apply(p) {
            var g = this.geo
            if (!g || !this.helix) return
            var rot = (p - 0.5) * g.totalRot
            var ty = g.screw ? (rot / g.stepDeg) * g.pitch : 0
            this.helix.style.transform = "rotateZ(" + g.tilt + "deg) translateY(" + ty + "px) rotateY(" + rot + "deg)"
        }

        onScroll() {
            if (this.inView === false || !this.geo) return
            this.target = this.read()
            if (!this.raf) this.raf = requestAnimationFrame(this._tick)
        }

        tick() {
            this.raf = 0
            var k = this.reduce ? 1 : clamp(this.c.smoothing, 0.02, 1)
            this.cur = this.cur < 0 ? this.target : this.cur + (this.target - this.cur) * (1 - Math.pow(1 - k, 1.5))
            if (Math.abs(this.target - this.cur) < 0.00005) this.cur = this.target
            this.apply(this.cur)
            if (this.cur !== this.target) this.raf = requestAnimationFrame(this._tick)
        }
    }

    customElements.define("helix-scroll-gallery", HelixScrollGallery)
})()
