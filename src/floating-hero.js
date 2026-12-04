/*!
 * Floating Images Hero — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * A pinned, full-screen hero: photos drift gently and fly outward in depth
 * as you scroll, while the headline rolls letter by letter from Text 1 to
 * Text 2 to Text 3. When the scroll ends, the page continues normally.
 * Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or
 * plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("floating-hero")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "scroll-length": 400, // how long the hero stays pinned, in vh (min 150)
        "image-count": 28, // photos flying past (phones use about half)
        "image-size": 100, // % (100 = original size)
        "mobile-image-size": 100, // % on phones (under 768px)
        "drift-speed": 1, // gentle floating (0 = off)
        "depth": 1.2, // how far photos fly outward / grow
        "radius": 6, // px
        "max-width": 760, // headline max width, px
        "font-size": 46, // px (phones scale it down)
        "font-weight": 500,
        "line-height": 1.16,
        "roll-length": 60, // % of each text's scroll spent rolling (text-motion="scroll")
        "roll-speed": 0.6, // seconds per letter roll (text-motion="play")
        "stagger": 0.025, // seconds between letters
    }
    var STR = {
        "background": "#F4F2EB",
        "text-color": "#1D1D1B",
        "font-family": "inherit", // inherit = use the website's font
        "letter-spacing": "-0.025em",
        "subline": "",
        "text-effect": "letters", // letters | words | none
        "text-motion": "scroll", // scroll = letters follow the scroll smoothly | play = each change plays by itself
        "heading": "h2", // h1 … h6 (use h1 only if the page has no other h1)
    }

    var DEFAULT_TEXTS = ["Spaces designed for living.", "Built to last a lifetime.", "Crafted for the way you live."]
    var DEFAULT_IMAGES = [
        "photo-1600585154340-be6161a56a0c", "photo-1513694203232-719a280e022f", "photo-1534353436294-0dbd4bdac845",
        "photo-1618221195710-dd6b41faaea6", "photo-1507089947368-19c1da9775ae", "photo-1586023492125-27b2c045efd7",
        "photo-1598928506311-c55ded91a20c", "photo-1513519245088-0e12902e5a38", "photo-1505691938895-1758d7feb511",
        "photo-1616486338812-3dadae4b4ace", "photo-1617806118233-18e1de247200",
    ].map(function (id) {
        return { src: "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=800&q=80", alt: "" }
    })

    var EASE = "cubic-bezier(0.65, 0, 0.35, 1)"
    var CSS =
        ":host{display:block;position:relative;width:100%;height:var(--fh-length,300vh)}" +
        ":host([hidden]){display:none}" +
        ".pin{position:sticky;top:0;width:100%;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center}" +
        ".cards{position:absolute;inset:0;overflow:hidden;pointer-events:none}" +
        ".card{position:absolute;left:50%;top:50%;opacity:0;will-change:transform,opacity}" +
        ".inner{overflow:hidden;box-shadow:0 14px 34px rgba(0,0,0,.08),0 2px 8px rgba(0,0,0,.04);background:rgba(0,0,0,.04);" +
        "animation:fh-drift var(--dur) ease-in-out var(--delay) infinite alternate;will-change:transform}" +
        ".inner img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none;-webkit-user-drag:none}" +
        "@keyframes fh-drift{" +
        "0%{transform:translate(calc(var(--dx)*-1),calc(var(--dy)*-1)) rotate(calc(var(--dr)*-1))}" +
        "50%{transform:translate(var(--dx),var(--dy)) rotate(var(--dr))}" +
        "100%{transform:translate(calc(var(--dx)*-1),calc(var(--dy)*-1)) rotate(calc(var(--dr)*-1))}}" +
        ".still .inner{animation:none}" +
        ".head{position:relative;z-index:25;width:100%;text-align:center;pointer-events:none;box-sizing:border-box;will-change:transform,opacity}" +
        ".sub{text-transform:uppercase;letter-spacing:.12em;font-weight:600;opacity:.65;margin-bottom:16px}" +
        ".title{position:relative;margin:0}" +
        ".layer{display:block}" +
        ".layer.out{position:absolute;left:0;right:0;top:0}" +
        ".word{display:inline-block;white-space:nowrap}" +
        // each letter (or word) sits in a slot clipped above and below, so it appears to roll
        ".slot{display:inline-block;vertical-align:top;clip-path:inset(0 -0.3em);-webkit-clip-path:inset(0 -0.3em)}" +
        ".g{display:inline-block;will-change:transform}" +
        ".title.scrub{display:grid}.title.scrub>.layer{grid-area:1/1}"

    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)) }

    // Deterministic random numbers so the layout is the same on every visit
    function prng(seed) {
        var s = seed % 2147483647
        if (s <= 0) s += 2147483646
        return function () {
            s = (s * 16807) % 2147483647
            return (s - 1) / 2147483646
        }
    }

    function FloatingHero() {
        return Reflect.construct(HTMLElement, [], FloatingHero)
    }
    FloatingHero.prototype = Object.create(HTMLElement.prototype)
    FloatingHero.prototype.constructor = FloatingHero
    Object.setPrototypeOf(FloatingHero, HTMLElement)
    Object.defineProperty(FloatingHero, "observedAttributes", {
        get: function () { return Object.keys(NUM).concat(Object.keys(STR)) },
    })
    var P = FloatingHero.prototype

    P.readConfig = function () {
        var c = {}, k, v
        for (k in NUM) {
            v = parseFloat(this.getAttribute(k))
            c[k] = isFinite(v) ? v : NUM[k]
        }
        for (k in STR) {
            v = this.getAttribute(k)
            c[k] = v != null ? v : STR[k]
        }
        this.c = c
    }

    // Texts come from <p> (or h1–h6) lines inside the tag; photos from <img> lines
    P.readContent = function () {
        var texts = [], images = []
        for (var i = 0; i < this.children.length; i++) {
            var el = this.children[i]
            var tag = el.tagName
            if (tag === "IMG") {
                var src = el.getAttribute("src") || el.getAttribute("data-src")
                if (src) images.push({ src: src, alt: el.getAttribute("alt") || "" })
            } else if (/^(P|H[1-6]|SPAN|DIV)$/.test(tag)) {
                var t = (el.textContent || "").replace(/\s+/g, " ").trim()
                if (t) texts.push(t)
                var inner = el.querySelectorAll("img")
                for (var j = 0; j < inner.length; j++) {
                    var s2 = inner[j].getAttribute("src")
                    if (s2) images.push({ src: s2, alt: inner[j].getAttribute("alt") || "" })
                }
            }
        }
        this.texts = texts.length ? texts : DEFAULT_TEXTS
        this.images = images.length ? images : DEFAULT_IMAGES
    }

    P.connectedCallback = function () {
        if (this._ready) return this._listen()
        this._ready = true
        this.readConfig()
        var root = this.attachShadow({ mode: "open" })
        root.innerHTML =
            "<style>" + CSS + "</style>" +
            '<div class="pin"><div class="cards"></div><div class="head"><div class="sub"></div><div class="title" role="heading"></div></div></div>'
        this.$ = {
            pin: root.querySelector(".pin"),
            cards: root.querySelector(".cards"),
            head: root.querySelector(".head"),
            sub: root.querySelector(".sub"),
            title: root.querySelector(".title"),
        }
        try {
            this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        } catch (e) {
            this.reduced = false
        }
        this.cur = -1
        this.readContent()
        this.build()

        var self = this
        this._onScroll = function () {
            if (!self._ticking) {
                self._ticking = true
                requestAnimationFrame(function () {
                    self._ticking = false
                    self.update()
                })
            }
        }
        this._onResize = function () {
            var mobile = window.innerWidth < 768
            if (mobile !== self.mobile) self.build()
            else self.update()
        }
        this._mo = new MutationObserver(function () {
            clearTimeout(self._moT)
            self._moT = setTimeout(function () {
                self.readContent()
                self.cur = -1
                self.build()
            }, 50)
        })
        this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src"] })
        this._listen()
    }

    P._listen = function () {
        if (this._listening) return
        this._listening = true
        window.addEventListener("scroll", this._onScroll, { passive: true })
        window.addEventListener("resize", this._onResize, { passive: true })
        this.update()
    }

    P.disconnectedCallback = function () {
        this._listening = false
        window.removeEventListener("scroll", this._onScroll)
        window.removeEventListener("resize", this._onResize)
    }

    P.attributeChangedCallback = function () {
        if (!this._ready) return
        this.readConfig()
        this.build()
    }

    // Creates the photo cards (same layout recipe as the Framer version)
    P.build = function () {
        var c = this.c, $ = this.$
        var mobile = (this.mobile = window.innerWidth < 768)
        this.style.setProperty("--fh-length", Math.max(150, c["scroll-length"]) + "vh")
        $.pin.style.background = c.background
        $.pin.classList.toggle("still", this.reduced || c["drift-speed"] <= 0)

        var count = mobile ? Math.max(10, Math.min(Math.round(c["image-count"] * 0.55), 18)) : Math.max(8, Math.min(c["image-count"], 50))
        var rnd = prng(42)
        var minRX = mobile ? 120 : 250, maxRX = mobile ? 220 : 680
        var minRY = mobile ? 90 : 140, maxRY = mobile ? 260 : 440
        var ratios = [[1, 1.28], [1, 1], [1.25, 1], [1, 1.38]]
        var size = Math.max(0.2, (mobile ? c["mobile-image-size"] : c["image-size"]) / 100) || 1
        var windowDuration = 0.58
        var html = ""
        this.cfg = []
        for (var i = 0; i < count; i++) {
            var img = this.images[i % this.images.length]
            var angle = i * 2.39996323 + (rnd() - 0.5) * 0.4
            var depth = 0.15 + 0.85 * (i / Math.max(1, count - 1))
            var tPeak = (i / Math.max(1, count - 1)) * 0.92
            var base = (mobile ? 65 + depth * 35 : 105 + depth * 70) * size
            var r = ratios[i % ratios.length]
            var w = Math.round(base * r[0]), h = Math.round(base * r[1])
            var dx = 8 + rnd() * 14, dy = 9 + rnd() * 15, dr = (rnd() - 0.5) * 6
            var dur = Math.max(3, (5 + rnd() * 5) / Math.max(0.01, c["drift-speed"]))
            var delay = rnd() * 3
            this.cfg.push({
                angle: angle, depth: depth, minRX: minRX, maxRX: maxRX, minRY: minRY, maxRY: maxRY,
                tEnter: tPeak - windowDuration * 0.44, tExit: tPeak + windowDuration * 0.56,
            })
            html +=
                '<div class="card" style="z-index:' + (Math.round(depth * 10) + 1) + '">' +
                '<div class="inner" style="width:' + w + "px;height:" + h + "px;margin-left:" + -w / 2 + "px;margin-top:" + -h / 2 +
                "px;border-radius:" + c.radius + "px;--dx:" + dx.toFixed(1) + "px;--dy:" + dy.toFixed(1) + "px;--dr:" + dr.toFixed(2) +
                "deg;--dur:" + dur.toFixed(2) + "s;--delay:" + delay.toFixed(2) + 's">' +
                '<img alt="" loading="lazy" decoding="async" draggable="false"></div></div>'
        }
        $.cards.innerHTML = html
        var imgs = $.cards.querySelectorAll("img")
        for (var k = 0; k < imgs.length; k++) {
            imgs[k].src = this.images[k % this.images.length].src
            imgs[k].alt = this.images[k % this.images.length].alt
        }
        this.cardEls = $.cards.children
        this.cache = []

        // Headline styles
        var head = $.head.style
        head.maxWidth = c["max-width"] + "px"
        head.padding = mobile ? "0 20px" : "0 32px"
        head.color = c["text-color"]
        head.fontFamily = c["font-family"]
        $.sub.textContent = c.subline
        $.sub.style.display = c.subline ? "" : "none"
        $.sub.style.fontSize = mobile ? "0.8rem" : "0.95rem"
        var t = $.title.style
        t.fontWeight = String(c["font-weight"])
        t.lineHeight = String(c["line-height"])
        t.letterSpacing = c["letter-spacing"]
        t.fontSize = mobile ? "clamp(1.75rem, 7vw, " + c["font-size"] * 0.7 + "px)" : c["font-size"] + "px"
        var level = /^h[1-6]$/i.test(c.heading) ? c.heading.charAt(1) : "2"
        $.title.setAttribute("aria-level", level)

        // Headline mode
        this.scrub = c["text-effect"] !== "none" && c["text-motion"] !== "play" && !this.reduced
        $.title.classList.toggle("scrub", this.scrub)
        $.title.textContent = ""
        if (this.scrub) this.buildScrub()

        // Show the current text without animation after a rebuild
        this.cur = -1
        this.sp = this.progress()
        this.sv = 0
        this.update(true)
    }

    // All texts stacked in the same spot; their letters are moved by the scroll
    P.buildScrub = function () {
        var by = this.c["text-effect"] === "words" ? "words" : "letters"
        this.layers = []
        for (var i = 0; i < this.texts.length; i++) {
            var layer = this.makeLayer(this.texts[i], by)
            layer.className = "layer"
            layer.style.visibility = i === 0 ? "visible" : "hidden"
            var gs = layer.querySelectorAll(".g")
            for (var j = 0; j < gs.length; j++) gs[j].style.transform = i === 0 ? "translateY(0%)" : "translateY(110%)"
            this.$.title.appendChild(layer)
            this.layers.push({ el: layer, gs: gs, cache: [], vis: layer.style.visibility })
        }
    }

    var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }

    // Moves every letter for a (smoothed) scroll position p
    P.applyScrub = function (p) {
        var N = this.layers.length, c = this.c
        var pad = 0.08
        var seg = (1 - pad * 2) / N
        var zone = seg * clamp(c["roll-length"] / 100, 0.1, 1)
        for (var i = 0; i < N; i++) {
            var L = this.layers[i]
            var inQ = i === 0 ? 1 : clamp((p - (pad + i * seg - zone / 2)) / zone, 0, 1)
            var outQ = i === N - 1 ? 0 : clamp((p - (pad + (i + 1) * seg - zone / 2)) / zone, 0, 1)
            var n = L.gs.length
            var d = n > 1 ? Math.min(0.7 / (n - 1), c.stagger * 1.6) : 0
            var w = 1 - (n - 1) * d
            for (var j = 0; j < n; j++) {
                var a = easeInOut(clamp((inQ - j * d) / w, 0, 1))
                var b = easeInOut(clamp((outQ - j * d) / w, 0, 1))
                var y = ((1 - a) * 110 - b * 110).toFixed(2)
                if (L.cache[j] !== y) L.gs[j].style.transform = "translateY(" + (L.cache[j] = y) + "%)"
            }
            var v = inQ > 0 && outQ < 1 ? "visible" : "hidden"
            if (L.vis !== v) L.el.style.visibility = L.vis = v
        }
        var idx = Math.min(N - 1, Math.max(0, Math.floor((p - pad) / seg)))
        if (idx !== this.cur) {
            this.cur = idx
            this.$.title.setAttribute("aria-label", this.texts[idx])
        }
    }

    // A gentle spring that makes the text glide after the scroll instead of jumping
    P.smoothTo = function (target, instant) {
        var self = this
        this.target = target
        if (instant) {
            this.sp = target
            this.sv = 0
            this.applyScrub(target)
            return
        }
        if (this._sraf) return
        var last = performance.now()
        var tick = function (now) {
            var dt = Math.min(0.05, (now - last) / 1000)
            last = now
            var steps = Math.ceil(dt / 0.008), h = dt / steps
            for (var k = 0; k < steps; k++) {
                // stiffness 140, damping 30, mass 0.6 (same feel as the Framer version)
                self.sv += ((140 * (self.target - self.sp) - 30 * self.sv) / 0.6) * h
                self.sp += self.sv * h
            }
            if (Math.abs(self.target - self.sp) < 0.0005 && Math.abs(self.sv) < 0.001) {
                self.sp = self.target
                self.sv = 0
                self.applyScrub(self.sp)
                self._sraf = 0
                return
            }
            self.applyScrub(self.sp)
            self._sraf = requestAnimationFrame(tick)
        }
        this._sraf = requestAnimationFrame(tick)
    }

    // Scroll progress through the hero: 0 at the top, 1 when it releases
    P.progress = function () {
        var r = this.getBoundingClientRect()
        var range = r.height - window.innerHeight
        return range > 0 ? clamp(-r.top / range, 0, 1) : 0
    }

    P.update = function (instant) {
        if (!this.cfg) return
        var p = this.progress(), c = this.c, reduced = this.reduced
        for (var i = 0; i < this.cfg.length; i++) {
            var g = this.cfg[i]
            var dur = g.tExit - g.tEnter
            var s = dur > 0 ? (p - g.tEnter) / dur : 0
            var tr = "none", op = 0
            if (s > 0 && s < 1) {
                var grow = reduced ? 0.4 : 0.15 + Math.pow(s, 1.1) * (1.1 + c.depth * 0.8)
                var x = Math.cos(g.angle) * (g.minRX + (g.maxRX - g.minRX) * grow)
                var y = Math.sin(g.angle) * (g.minRY + (g.maxRY - g.minRY) * grow)
                var sc = reduced ? 1 : (0.42 + g.depth * 0.2) * (1 + s * 1.6 * c.depth)
                op = reduced ? 1 : s < 0.22 ? s / 0.22 : s > 0.74 ? Math.max(0, (1 - s) / 0.26) : 1
                tr = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + sc.toFixed(4) + ")"
            }
            var k = this.cache[i] || (this.cache[i] = {})
            var o = op.toFixed(3)
            if (k.t !== tr) this.cardEls[i].style.transform = k.t = tr
            if (k.o !== o) this.cardEls[i].style.opacity = k.o = o
        }
        // Headline grows slightly and fades a touch at the very end
        var hs = p <= 0.85 ? 1 : 1 + ((p - 0.85) / 0.15) * 0.03
        var ho = p <= 0.9 ? 1 : 1 - ((p - 0.9) / 0.1) * 0.05
        this.$.head.style.transform = hs === 1 ? "" : "scale(" + hs.toFixed(4) + ")"
        this.$.head.style.opacity = String(ho)

        if (this.scrub) {
            this.smoothTo(p, instant)
            return
        }

        // Which text? The scroll is split into equal parts, one per text
        var n = this.texts.length
        var idx = Math.min(n - 1, Math.max(0, Math.floor(p * n)))
        if (idx !== this.cur) this.showText(idx, instant || this.cur < 0)
    }

    // Letter roll: old letters slide up and out while new ones slide up into place
    P.showText = function (idx, instant) {
        var c = this.c, title = this.$.title
        var effect = c["text-effect"]
        var animate = !instant && !this.reduced && effect !== "none"
        var text = this.texts[idx]
        this.cur = idx
        title.setAttribute("aria-label", text)

        var old = title.querySelector(".layer.in")
        var stale = title.querySelectorAll(".layer.out")
        for (var i = 0; i < stale.length; i++) title.removeChild(stale[i])

        var layer = this.makeLayer(text, effect === "words" ? "words" : "letters")
        layer.className = "layer in"
        var gs = layer.querySelectorAll(".g")
        var speed = Math.max(0.05, c["roll-speed"]), stagger = Math.max(0, c.stagger)

        if (!animate) {
            if (old) title.removeChild(old)
            title.appendChild(layer)
            return
        }
        for (var a = 0; a < gs.length; a++) gs[a].style.transform = "translateY(110%)"
        title.appendChild(layer)

        if (old) {
            // Keep the old layer where it is (moving it would cancel its animation)
            old.className = "layer out"
            var og = old.querySelectorAll(".g")
            for (var b = 0; b < og.length; b++) {
                og[b].style.transition = "transform " + speed + "s " + EASE + " " + (b * stagger).toFixed(3) + "s"
                og[b].style.transform = "translateY(-110%)"
            }
            var wait = (speed + og.length * stagger) * 1000 + 100
            setTimeout(function () {
                if (old.parentNode) old.parentNode.removeChild(old)
            }, wait)
        }
        // Start the incoming roll on the next frame so the browser sees the start position
        void layer.offsetHeight
        requestAnimationFrame(function () {
            for (var d = 0; d < gs.length; d++) {
                gs[d].style.transition = "transform " + speed + "s " + EASE + " " + (d * stagger).toFixed(3) + "s"
                gs[d].style.transform = "translateY(0)"
            }
        })
    }

    P.makeLayer = function (text, by) {
        var layer = document.createElement("span")
        layer.setAttribute("aria-hidden", "true")
        var words = text.split(/\s+/).filter(Boolean)
        for (var w = 0; w < words.length; w++) {
            var word = document.createElement("span")
            word.className = "word"
            var pieces = by === "words" ? [words[w]] : Array.from(words[w])
            for (var i = 0; i < pieces.length; i++) {
                var slot = document.createElement("span")
                slot.className = "slot"
                var g = document.createElement("span")
                g.className = "g"
                g.textContent = pieces[i]
                slot.appendChild(g)
                word.appendChild(slot)
            }
            layer.appendChild(word)
            if (w < words.length - 1) layer.appendChild(document.createTextNode(" "))
        }
        return layer
    }

    customElements.define("floating-hero", FloatingHero)
})()
