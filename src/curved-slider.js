/*!
 * Curved Slider — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * A 3D curved image slider. Cards sit on the inside of a cylinder: the
 * middle card faces you, the side cards turn away and fade. Drag or swipe
 * to spin it (with momentum), tap a side card to bring it to the middle,
 * use the arrow keys, or let it auto-swipe. Works on any website: Webflow,
 * WordPress, Shopify, Wix, Squarespace or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("curved-slider")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 320, // px, before the automatic phone/tablet shrink
        "card-height": 460, // px
        "desktop-size": 100, // % card size when the slider is 1200px wide or more
        "tablet-size": 100, // % card size from 810px to 1199px
        "phone-size": 100, // % card size below 810px
        "gap": 36, // px between cards
        "radius": 8, // px rounded corners
        "curve": 780, // cylinder radius: lower = tighter curve, higher = flatter
        "perspective": 1100, // camera distance: lower = stronger 3D
        "side-fade": 20, // % each side card fades
        "interval": 1.5, // seconds between auto-swipes
        "friction": 0.94, // momentum after a flick (0.8 = stops fast, 0.99 = glides long)
    }
    var STR = {
        "height": "auto", // "auto" grows to fit the cards, or e.g. "600px" / "100vh"
        "background": "#0D0D0D",
    }
    var BOOL = {
        "autoplay": true,
        "pause-on-hover": true,
        "shadow": true,
        "snap": true, // settle on a card after dragging
        "fit-height": false, // shrink cards to fit a fixed height
        "drag": true,
    }

    var U = function (id) {
        return "https://framerusercontent.com/images/" + id + ".png?scale-down-to=1024"
    }
    var DEFAULT_ITEMS = [
        ["cfnT2IkNoBM62R5XMlWoKin0A", "Vintage car in sunshine"],
        ["67J2RpN0JsSCdlaBoSZCECqmuwI", "Sleek metallic object"],
        ["9DxzRJHL98Ru0nZ8zbZeLK6dinM", "Mountain biker on a forest trail"],
        ["iZNgQD8ZJcMb92gLMNyVcoJM", "Textured circular forms"],
        ["FIwySnT1DKCVw2kuwUIJSLSxh1k", "Cyclist in motion"],
    ].map(function (d) {
        return { src: U(d[0]), srcset: "", alt: d[1], title: d[1], link: "", target: "" }
    })

    var CSS =
        ":host{display:block;position:relative;width:100%;overflow:hidden;contain:layout paint;" +
        "touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;cursor:grab}" +
        ":host([hidden]){display:none}" +
        ":host(:focus){outline:none}" +
        ":host(:focus-visible){outline:2px solid #5B9BFF;outline-offset:-2px}" +
        ":host(.is-dragging){cursor:grabbing}" +
        ".persp{position:absolute;inset:0;perspective-origin:50% 50%;transform-style:preserve-3d}" +
        ".card{position:absolute;left:50%;top:50%;transform-origin:50% 50%;" +
        "backface-visibility:hidden;-webkit-backface-visibility:hidden;will-change:transform,opacity;cursor:pointer}" +
        ".frame{display:block;width:100%;height:100%;overflow:hidden;background:#1C1C1E;color:inherit}" +
        ".frame.sh{box-shadow:0 20px 40px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08)}" +
        ".frame img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}"

    var FRAME = 1000 / 60 // one frame at 60fps; keeps motion the same speed on 120Hz screens

    // Shortest signed distance on the ring (between -count/2 and count/2).
    function wrapDiff(diff, count) {
        var d = diff % count
        if (d > count / 2) d -= count
        if (d < -count / 2) d += count
        return d
    }

    // Gentle automatic shrink on narrower sliders (same as the Framer version).
    function widthScale(w) {
        if (!w || w <= 0) return 1
        if (w < 480) return Math.max(0.58, w / 560)
        if (w < 840) return Math.max(0.72, w / 960)
        if (w < 1200) return Math.max(0.85, w / 1200)
        return 1
    }

    // ---------- The element ----------
    class CurvedSlider extends HTMLElement {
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
            c.friction = Math.min(0.995, Math.max(0.5, c.friction))
            c.interval = Math.max(0.5, c.interval)
            this.c = c
        }

        // Every <img> inside the tag becomes one card.
        readItems() {
            var out = []
            var imgs = this.querySelectorAll("img")
            for (var i = 0; i < imgs.length; i++) {
                var im = imgs[i]
                var src = im.getAttribute("src") || im.getAttribute("data-src")
                if (!src) continue
                var a = im.closest("a")
                var inside = a && this.contains(a)
                out.push({
                    src: src,
                    srcset: im.getAttribute("srcset") || "",
                    alt: im.getAttribute("alt") || "",
                    title: im.getAttribute("data-title") || "",
                    link: im.getAttribute("data-link") || (inside ? a.getAttribute("href") : "") || "",
                    target: im.getAttribute("data-target") || (inside ? a.getAttribute("target") : "") || "",
                })
            }
            return out.length ? out : DEFAULT_ITEMS
        }

        connectedCallback() {
            if (this._ready) return this._start()
            this._ready = true
            this.readConfig()
            if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "0")
            if (!this.hasAttribute("role")) this.setAttribute("role", "region")
            if (!this.hasAttribute("aria-roledescription")) this.setAttribute("aria-roledescription", "carousel")
            if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Image slider")

            var root = this.attachShadow({ mode: "open" })
            root.innerHTML = "<style>" + CSS + '</style><div class="persp" part="stage"></div>'
            this.stage = root.querySelector(".persp")

            // Animation + drag state
            this.s = {
                offset: 0, // current position in "cards" (1 = one card along)
                mode: "idle", // idle | target | inertia
                target: 0,
                ease: 0.12,
                vel: 0, // cards per frame
                dragging: false,
                moved: false,
                startX: 0,
                startOffset: 0,
                lastX: 0,
                lastT: 0,
                pressed: -1,
                hover: false,
                inView: true,
                reduce: false,
            }
            try {
                this.s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
            } catch (e) {}
            this.w = 0
            this.h = 0

            this._bind()
            this.build()
            this.layout()

            var self = this
            if (typeof ResizeObserver !== "undefined") {
                this._ro = new ResizeObserver(function () {
                    if (Math.abs(self.clientWidth - self.w) > 0.5 || Math.abs(self.clientHeight - self.h) > 0.5) self.layout()
                })
                this._ro.observe(this)
            } else {
                window.addEventListener("resize", function () { self.layout() })
            }
            if (typeof IntersectionObserver !== "undefined") {
                this._io = new IntersectionObserver(function (e) {
                    self.s.inView = e[0] ? e[0].isIntersecting : true
                })
                this._io.observe(this)
            }
            // Rebuild when images are added, removed or changed (e.g. Webflow CMS lists)
            this._mo = new MutationObserver(function () {
                clearTimeout(self._moT)
                self._moT = setTimeout(function () {
                    self.build()
                    self.layout()
                }, 50)
            })
            this._mo.observe(this, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["src", "srcset", "alt", "data-title", "data-link", "data-target", "href"],
            })
            this._start()
        }

        disconnectedCallback() {
            this._stopLoop()
            clearInterval(this._timer)
            this._timer = 0
        }

        attributeChangedCallback() {
            if (!this._ready) return
            this.readConfig()
            this.layout()
            this._start()
        }

        // ---------- Build the cards ----------
        build() {
            this.items = this.readItems()
            this.count = this.items.length
            this.stage.textContent = ""
            this.cards = []
            for (var i = 0; i < this.count; i++) {
                var it = this.items[i]
                var card = document.createElement("div")
                card.className = "card"
                card.setAttribute("data-i", String(i))
                card.setAttribute("role", "group")
                card.setAttribute("aria-roledescription", "slide")
                var label = it.title || it.alt || "Slide " + (i + 1)
                card.setAttribute("aria-label", i + 1 + " of " + this.count + ": " + label)

                var frame = document.createElement(it.link ? "a" : "div")
                frame.className = "frame"
                if (it.link) {
                    frame.setAttribute("href", it.link)
                    frame.setAttribute("tabindex", "-1") // the slider itself takes keyboard focus
                    frame.setAttribute("draggable", "false")
                    if (it.target) frame.setAttribute("target", it.target)
                }
                var img = document.createElement("img")
                img.src = it.src
                if (it.srcset) img.srcset = it.srcset
                img.alt = it.alt || it.title || ""
                img.draggable = false
                img.decoding = "async"
                img.loading = i < 3 ? "eager" : "lazy"
                frame.appendChild(img)
                card.appendChild(frame)
                this.stage.appendChild(card)
                this.cards.push({ el: card, frame: frame, img: img })
            }
            if (this.s.offset >= this.count) this.s.offset = this.s.offset % this.count
        }

        // ---------- Sizes (runs on resize and when settings change) ----------
        layout() {
            var c = this.c
            var w = this.clientWidth || 1200

            // 1. Gentle shrink on narrow sliders, times your Desktop / Tablet / Phone size.
            var size = w < 810 ? c["phone-size"] : w < 1200 ? c["tablet-size"] : c["desktop-size"]
            var natural = Math.max(0.1, widthScale(w) * (size / 100))

            // 2. Height: "auto" grows to fit the cards; a fixed height can shrink them (fit-height).
            var fixed = c.height !== "auto"
            this.style.height = fixed ? c.height : ""
            var minH = fixed && c["fit-height"] ? 120 : Math.round(c["card-height"] * natural * 1.18)
            this.style.minHeight = minH + "px"
            this.style.background = c.background

            var h = this.clientHeight
            var scale = natural
            if (fixed && c["fit-height"] && h > 0) {
                scale = Math.max(0.1, Math.min(scale, (h * 0.86) / c["card-height"]))
            }
            this.w = w
            this.h = h

            var cw = Math.round(c["card-width"] * scale)
            var ch = Math.round(c["card-height"] * scale)
            var radius = Math.max(1, Math.round(c.curve * scale))
            var spacing = cw + Math.round(c.gap * scale)
            this.L = { cardW: cw, cardH: ch, radius: radius, spacing: spacing, angleStep: spacing / radius }

            this.stage.style.perspective = Math.round(c.perspective * scale) + "px"
            var corner = Math.round(c.radius * scale) + "px"
            for (var i = 0; i < this.cards.length; i++) {
                var k = this.cards[i]
                k.el.style.width = cw + "px"
                k.el.style.height = ch + "px"
                k.el.style.marginLeft = -cw / 2 + "px"
                k.el.style.marginTop = -ch / 2 + "px"
                k.frame.style.borderRadius = corner
                k.frame.classList.toggle("sh", c.shadow)
                k.img.sizes = cw + "px"
            }
            this.render()
        }

        // ---------- Place every card for the current position (runs every frame) ----------
        render() {
            var L = this.L, n = this.count, offset = this.s.offset, fade = this.c["side-fade"] / 100
            for (var i = 0; i < n; i++) {
                var el = this.cards[i].el
                var diff = wrapDiff(i - offset, n)
                var a = Math.abs(diff)
                var angle = diff * L.angleStep
                var x = Math.sin(angle) * L.radius
                var z = (Math.cos(angle) - 1) * L.radius
                var scale = Math.max(0.74, 1 - a * 0.05)
                var hidden = Math.abs(angle) > Math.PI * 0.55 // turned away from the camera
                el.style.transform =
                    "translate3d(" + x.toFixed(2) + "px,0px," + z.toFixed(2) + "px) rotateY(" +
                    ((-angle * 180) / Math.PI).toFixed(3) + "deg) scale(" + scale.toFixed(4) + ")"
                el.style.opacity = hidden ? "0" : String(Math.max(0.2, 1 - a * fade))
                el.style.zIndex = String(Math.round(100 - a * 10))
                el.style.visibility = hidden ? "hidden" : "visible"
                el.setAttribute("aria-hidden", a < 0.5 ? "false" : "true")
            }
        }

        // ---------- Animation loop: glide to a card, or coast after a flick ----------
        _loop() {
            if (this._raf) return
            var self = this, last = performance.now()
            var step = function (now) {
                var s = self.s
                var k = Math.min((now - last) / FRAME, 4) // frames passed (capped after tab switches)
                last = now
                if (s.mode === "inertia") {
                    s.offset += s.vel * k
                    s.vel *= Math.pow(self.c.friction, k)
                    if (Math.abs(s.vel) < 0.002) {
                        if (self.c.snap) {
                            s.mode = "target"
                            s.target = Math.round(s.offset)
                            s.ease = 0.14
                        } else s.mode = "idle"
                    }
                } else if (s.mode === "target") {
                    var d = s.target - s.offset
                    if (Math.abs(d) < 0.0005) {
                        s.offset = s.target
                        s.mode = "idle"
                    } else {
                        // Ease out with no overshoot, same feel at any frame rate.
                        s.offset += d * (1 - Math.pow(1 - s.ease, k))
                    }
                }
                self.render()
                self._raf = s.mode === "idle" ? 0 : requestAnimationFrame(step)
            }
            this._raf = requestAnimationFrame(step)
        }

        _stopLoop() {
            cancelAnimationFrame(this._raf)
            this._raf = 0
            this.s.mode = "idle"
        }

        goTo(target, ease) {
            this.s.target = target
            this.s.ease = ease || 0.12
            this.s.mode = "target"
            this._loop()
        }

        // Move by whole cards (auto-swipe and arrow keys).
        stepBy(delta, ease) {
            var s = this.s
            var base = s.mode === "target" ? s.target : Math.round(s.offset)
            this.goTo(base + delta, ease)
        }

        // ---------- Auto-swipe (pauses on hover, while dragging, off-screen, hidden tab) ----------
        _start() {
            clearInterval(this._timer)
            this._timer = 0
            var c = this.c
            if (!c.autoplay || this.s.reduce || this.count < 2) return
            var self = this
            this._timer = setInterval(function () {
                var s = self.s
                if (s.dragging || !s.inView || document.hidden) return
                if (c["pause-on-hover"] && s.hover) return
                self.stepBy(1, 0.08)
            }, c.interval * 1000)
        }

        _openLink(i) {
            var it = this.items[i]
            if (!it || !it.link) return
            if (it.target === "_blank") window.open(it.link, "_blank", "noopener")
            else window.location.href = it.link
        }

        // ---------- Mouse, touch and keyboard ----------
        _bind() {
            var self = this, s = this.s

            // We handle link clicks ourselves, so a drag never opens a link by accident.
            this.shadowRoot.addEventListener("click", function (e) {
                e.preventDefault()
            })

            this.addEventListener("pointerdown", function (e) {
                if (e.pointerType === "mouse" && e.button !== 0) return
                self._stopLoop()
                var path = e.composedPath ? e.composedPath() : []
                s.pressed = -1
                for (var i = 0; i < path.length; i++) {
                    if (path[i].getAttribute && path[i].hasAttribute && path[i].hasAttribute("data-i")) {
                        s.pressed = Number(path[i].getAttribute("data-i"))
                        break
                    }
                }
                s.startX = s.lastX = e.clientX
                s.lastT = performance.now()
                s.startOffset = s.offset
                s.moved = false
                s.vel = 0
                s.dragging = true
                if (self.setPointerCapture) {
                    try { self.setPointerCapture(e.pointerId) } catch (err) {}
                }
            })

            this.addEventListener("pointermove", function (e) {
                if (!s.dragging) return
                if (Math.abs(e.clientX - s.startX) > 4) {
                    if (!s.moved && self.c.drag) self.classList.add("is-dragging")
                    s.moved = true
                }
                if (!self.c.drag) return
                var now = performance.now()
                var dt = Math.max(now - s.lastT, 1)
                var perPx = 1 / self.L.spacing
                // Dragging right moves the cards right (position goes down).
                var instant = (-(e.clientX - s.lastX) * perPx) / (dt / FRAME)
                s.vel = s.vel * 0.3 + instant * 0.7
                s.lastX = e.clientX
                s.lastT = now
                s.offset = s.startOffset - (e.clientX - s.startX) * perPx
                self.render()
            })

            var end = function (e) {
                if (!s.dragging) return
                s.dragging = false
                self.classList.remove("is-dragging")
                try {
                    if (self.hasPointerCapture && self.hasPointerCapture(e.pointerId)) self.releasePointerCapture(e.pointerId)
                } catch (err) {}

                // A tap: side card → bring to the middle; middle card → open its link.
                if (!s.moved || !self.c.drag) {
                    if (s.pressed >= 0) {
                        var diff = wrapDiff(s.pressed - s.offset, self.count)
                        if (Math.abs(diff) < 0.5 && e.type === "pointerup") self._openLink(s.pressed)
                        else self.goTo(s.offset + diff, 0.14)
                    } else if (self.c.snap) {
                        self.goTo(Math.round(s.offset), 0.14)
                    }
                    return
                }
                // If the finger stopped before letting go, don't fling.
                if (performance.now() - s.lastT > 80) s.vel = 0
                s.mode = "inertia"
                self._loop()
            }
            this.addEventListener("pointerup", end)
            this.addEventListener("pointercancel", end)

            this.addEventListener("pointerenter", function (e) {
                if (e.pointerType === "mouse") s.hover = true
            })
            this.addEventListener("pointerleave", function () {
                s.hover = false
            })

            this.addEventListener("keydown", function (e) {
                if (e.key === "ArrowRight") {
                    e.preventDefault()
                    self.stepBy(1, 0.14)
                } else if (e.key === "ArrowLeft") {
                    e.preventDefault()
                    self.stepBy(-1, 0.14)
                } else if (e.key === "Enter") {
                    var front = ((Math.round(s.offset) % self.count) + self.count) % self.count
                    self._openLink(front)
                }
            })
        }
    }

    customElements.define("curved-slider", CurvedSlider)
})()
