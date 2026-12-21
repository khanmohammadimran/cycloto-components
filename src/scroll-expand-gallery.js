/*!
 * Scroll Expand Gallery — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * Full-screen photos and videos where each next slide appears as a small
 * card in the middle and grows until it fills the frame, covering the one
 * before it. The big title belongs to its slide, so the growing card shows
 * the new title inside it while the old one stays around it.
 * Two modes: "scroll" (the section pins while you scroll) or "auto" (the
 * slides grow in on a timer and loop).
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("scroll-expand-gallery")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "start-size": 0, // %, how big the card is when it first appears (0 = grows from a point)
        "card-radius": 12, // px rounded corners of the growing card (they flatten as it fills the frame)
        "zoom": 0, // %, the photo starts this much zoomed in and settles as the card grows
        "scroll-per-slide": 90, // vh of scrolling for each slide (scroll mode)
        "hold": 15, // %, share of each scroll step where the slide rests (scroll mode)
        "smoothing": 50, // %, how softly the cards follow the scroll (0 = locked to the scroll)
        "interval": 3, // seconds each slide stays before the next grows in (auto mode)
        "grow-time": 1.2, // seconds one card takes to grow (auto mode)
        "height": 100, // vh, height of the section (auto mode)
        "darken": 22, // %, dark layer over the media so the title reads well
        "padding": 12, // px space around the media frame
        "radius": 14, // px rounded corners of the media frame
        "title-size": 112, // px title size on wide screens
        "phone-title": 45, // %, title size on a 390px phone (it grows to full size at 1200px)
        "title-weight": 500, // font weight of the titles
    }
    var STR = {
        "mode": "scroll", // scroll or auto
        "background": "#0B0B0C",
        "title-color": "#F4F2EE", // per slide: data-title-color on the img or video
        "title-font": "inherit", // any font family, e.g. Inter
        "letter-spacing": "-0.045em",
    }

    var IMG = "https://framerusercontent.com/images/"
    var DEFAULT_ITEMS = [
        { src: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background", title: "In Motion" },
        { video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", alt: "Slowly moving waves of orange, pink and teal", title: "Color Waves" },
        { src: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur", title: "City Rush" },
        { src: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake", title: "Still Water", color: "#FFFFFF" },
    ]

    var CSS =
        ":host{display:block;position:relative;width:100%}" +
        ":host([hidden]){display:none}" +
        ".stage{top:0;left:0;width:100%;box-sizing:border-box}" +
        ".box{position:relative;width:100%;height:100%;overflow:hidden;background:#000;isolation:isolate}" +
        ".layer{position:absolute;inset:0;overflow:hidden}" +
        ".media{position:absolute;inset:0;transform-origin:50% 50%}" +
        ".media img,.media video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;max-width:none;user-select:none;pointer-events:none;-webkit-user-drag:none}" +
        ".shade{position:absolute;inset:0;pointer-events:none}" +
        ".title{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 6%;pointer-events:none}" +
        ".title h2{margin:0;text-align:center;white-space:pre-line;line-height:1}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }
    var esc = function (s) {
        return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
    }
    // Ease in-out for the auto-play growth
    var ease = function (t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    }

    // ---------- The element ----------
    class ScrollExpandGallery extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR))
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
            c.auto = c.mode === "auto"
            this.c = c
        }

        // Every <img> or <video> inside the tag becomes a slide, in order.
        // data-title = the big text, data-title-color = its colour (optional).
        readItems() {
            var out = []
            var els = this.querySelectorAll("img, video")
            for (var i = 0; i < els.length; i++) {
                var el = els[i]
                var item = {
                    title: el.getAttribute("data-title") || "",
                    color: el.getAttribute("data-title-color") || "",
                    alt: el.getAttribute("alt") || el.getAttribute("aria-label") || el.getAttribute("data-title") || "Slide " + (i + 1),
                }
                if (el.tagName === "VIDEO") {
                    var source = el.querySelector("source")
                    item.video = el.getAttribute("src") || (source && source.getAttribute("src"))
                    item.src = el.getAttribute("poster") || ""
                    if (!item.video) continue
                } else {
                    item.src = el.getAttribute("src") || el.getAttribute("data-src")
                    if (!item.src) continue
                }
                out.push(item)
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
                this.cur = -1 // smoothed scroll progress, 0 – 1
                this.target = 0
                this.raf = 0
                this.stageW = 0
                this.visible = false
                this.autoIndex = 0
                this.autoT = 0
                this._onScroll = this.onScroll.bind(this)
                this._tick = this.tick.bind(this)
                this._autoFrame = this.autoFrame.bind(this)
                this.render()
            }
            var self = this
            try {
                this.mq = window.matchMedia("(prefers-reduced-motion: reduce)")
                this.reduce = this.mq.matches
                this._onMq = function () {
                    self.reduce = self.mq.matches
                }
                if (this.mq.addEventListener) this.mq.addEventListener("change", this._onMq)
            } catch (e) {
                this.reduce = false
            }
            window.addEventListener("scroll", this._onScroll, { passive: true })
            window.addEventListener("resize", this._onScroll)
            // Resize the titles when the stage changes width (responsive)
            this.ro = new ResizeObserver(function () {
                var w = Math.round(self.box.getBoundingClientRect().width)
                if (w > 0 && Math.abs(w - self.stageW) > 1) {
                    self.stageW = w
                    self.sizeTitles()
                }
            })
            this.ro.observe(this.box)
            // Pause videos and auto play while off screen
            this.io = new IntersectionObserver(function (entries) {
                self.visible = entries[entries.length - 1].isIntersecting
                if (self.c.auto) {
                    if (self.visible) self.autoStart()
                    else self.autoStop()
                }
                self.updateVideos()
            })
            this.io.observe(this)
            this.onScroll()
        }

        disconnectedCallback() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener("change", this._onMq)
            if (this.ro) this.ro.disconnect()
            if (this.io) this.io.disconnect()
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
            this.autoStop()
        }

        attributeChangedCallback() {
            if (!this._root) return
            this.autoStop()
            this.readConfig()
            this.render()
            this.stageW = 0
            if (this.ro) {
                this.ro.disconnect()
                this.ro.observe(this.box)
            }
            if (this.c.auto && this.visible) this.autoStart()
            this.onScroll()
        }

        render() {
            var c = this.c
            var n = this.items.length
            this.style.height = c.auto
                ? Math.max(c.height, 20) + "vh"
                : "calc(100vh + " + (n - 1) * Math.max(c["scroll-per-slide"], 10) + "vh)"
            this.style.background = c.background
            var font = c["title-font"] === "inherit" ? "inherit" : esc(c["title-font"])
            var slides = this.items
                .map(function (it, i) {
                    var media = it.video
                        ? '<video src="' + esc(it.video) + '"' + (it.src ? ' poster="' + esc(it.src) + '"' : "") + ' muted loop playsinline preload="' + (i < 2 ? "auto" : "metadata") + '" aria-label="' + esc(it.alt) + '"></video>'
                        : '<img src="' + esc(it.src) + '" alt="' + esc(it.alt) + '" draggable="false" loading="' + (i < 3 ? "eager" : "lazy") + '">'
                    var shade = c.darken > 0 ? '<div class="shade" style="background:rgba(0,0,0,' + c.darken / 100 + ')"></div>' : ""
                    var title = it.title
                        ? '<div class="title"><h2 part="title" style="color:' + esc(it.color || c["title-color"]) + ";font-family:" + font + ";font-weight:" + c["title-weight"] + ";letter-spacing:" + esc(c["letter-spacing"]) + '">' + esc(it.title) + "</h2></div>"
                        : ""
                    return '<div class="layer" style="z-index:' + (i + 1) + '"><div class="media">' + media + "</div>" + shade + title + "</div>"
                })
                .join("")
            var stageStyle = c.auto
                ? "position:absolute;height:100%;"
                : "position:sticky;height:100vh;height:100svh;"
            this._root.innerHTML =
                "<style>" + CSS + "</style>" +
                '<div class="stage" part="stage" style="' + stageStyle + "padding:" + c.padding + 'px"><div class="box" part="frame" style="border-radius:' + c.radius + 'px">' + slides + "</div></div>"
            this.box = this._root.querySelector(".box")
            this.layers = Array.prototype.slice.call(this._root.querySelectorAll(".layer"))
            this.medias = this.layers.map(function (l) {
                return l.querySelector(".media")
            })
            this.titles = this.layers.map(function (l) {
                return l.querySelector("h2")
            })
            this.videos = this.layers.map(function (l) {
                return l.querySelector("video")
            })
            this.sizeTitles()
            this.cur = -1
            this.active = -1
            if (c.auto) this.showAuto()
            // Scroll mode starts on the first slide: hide the rest until scrolled to
            else for (var i = 1; i < this.layers.length; i++) this.grow(i, 0)
        }

        // Title size scales with the frame: phone-title % at 390px wide, full size at 1200px
        sizeTitles() {
            var c = this.c
            var w = this.stageW || this.getBoundingClientRect().width || 1200
            var fit = clamp((w - 390) / 810, 0, 1)
            var m = c["phone-title"] / 100
            var size = Math.max(24, c["title-size"] * (m + (1 - m) * fit))
            for (var i = 0; i < this.titles.length; i++) if (this.titles[i]) this.titles[i].style.fontSize = size + "px"
        }

        // How far layer i has grown: 0 = hidden, 1 = fills the frame.
        // The photo keeps its full-frame size, so the card works like a window opening up.
        grow(i, t) {
            var layer = this.layers[i]
            var c = this.c
            var v
            if (t <= 0) v = "inset(50% 50% 50% 50%)"
            else if (t >= 1) v = "none"
            else {
                var s0 = clamp(c["start-size"], 0, 95) / 100
                var size = s0 + (1 - s0) * t
                var edge = ((1 - size) * 50).toFixed(3) + "%"
                var r = (c["card-radius"] * (1 - t)).toFixed(2) + "px"
                v = "inset(" + edge + " " + edge + " " + edge + " " + edge + " round " + r + ")"
            }
            layer.style.clipPath = v
            layer.style.webkitClipPath = v
            var z = this.reduce ? 0 : c.zoom / 100
            this.medias[i].style.transform = z && t < 1 ? "scale(" + (1 + (1 - t) * z).toFixed(4) + ")" : ""
        }

        // ---------- Scroll mode ----------
        // 0 when the section reaches the top, 1 when its end reaches the bottom of the screen
        onScroll() {
            if (!this.c || this.c.auto || !this.box) return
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
            this.applyScroll(this.cur)
            if (this.cur !== this.target) this.raf = requestAnimationFrame(this._tick)
        }

        applyScroll(p) {
            var n = this.layers.length
            var pos = p * (n - 1)
            var h = clamp(this.c.hold / 100, 0, 0.9)
            for (var i = 1; i < n; i++) {
                var t = clamp((pos - (i - 1) - h / 2) / (1 - h), 0, 1)
                this.grow(i, t)
            }
            var a = Math.round(pos)
            if (a !== this.active) {
                this.active = a
                this.updateVideos()
            }
        }

        // ---------- Auto mode ----------
        // Only two layers show: the current slide, and the next one growing in on top.
        showAuto() {
            var n = this.layers.length
            var cur = this.autoIndex % n
            var nxt = (cur + 1) % n
            for (var i = 0; i < n; i++) {
                var l = this.layers[i]
                var on = i === cur || (i === nxt && n > 1)
                l.style.visibility = on ? "visible" : "hidden"
                l.style.zIndex = i === cur ? 1 : i === nxt ? 2 : 0
                if (i === cur) this.grow(i, 1)
                else if (i === nxt) this.grow(i, ease(this.autoT))
            }
            this.updateVideos()
        }

        autoStart() {
            if (this.autoTimer || this.autoRaf || this.layers.length < 2) return
            var self = this
            if (this.autoT > 0) return this.play() // resume a growth that was paused
            this.autoTimer = setTimeout(function () {
                self.autoTimer = 0
                self.play()
            }, Math.max(this.c.interval, 0.5) * 1000)
        }

        autoStop() {
            if (this.autoTimer) clearTimeout(this.autoTimer)
            if (this.autoRaf) cancelAnimationFrame(this.autoRaf)
            this.autoTimer = 0
            this.autoRaf = 0
        }

        play() {
            var dur = this.reduce ? 0 : Math.max(this.c["grow-time"], 0.1) * 1000
            this.growStart = performance.now() - this.autoT * dur
            this.growDur = dur
            this.autoRaf = requestAnimationFrame(this._autoFrame)
        }

        autoFrame(now) {
            this.autoRaf = 0
            var t = this.growDur ? clamp((now - this.growStart) / this.growDur, 0, 1) : 1
            this.autoT = t
            var nxt = (this.autoIndex + 1) % this.layers.length
            this.grow(nxt, ease(t))
            if (t < 1) {
                this.autoRaf = requestAnimationFrame(this._autoFrame)
                return
            }
            this.autoIndex = nxt
            this.autoT = 0
            this.showAuto()
            if (this.visible) this.autoStart()
        }

        // ---------- Videos: only the slides on screen play ----------
        updateVideos() {
            var n = this.layers.length
            var c = this.c
            for (var i = 0; i < n; i++) {
                var v = this.videos[i]
                if (!v) continue
                var near
                if (c.auto) {
                    var cur = this.autoIndex % n
                    near = i === cur || i === (cur + 1) % n
                } else {
                    near = Math.abs(i - (this.active || 0)) <= 1
                }
                if (near && this.visible) {
                    var pr = v.play()
                    // play() can be refused (e.g. power saving); the poster then stays
                    if (pr && pr.catch) pr.catch(function () {})
                } else if (!v.paused) {
                    v.pause()
                }
            }
        }
    }

    customElements.define("scroll-expand-gallery", ScrollExpandGallery)
})()
