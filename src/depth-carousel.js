/*!
 * Depth Carousel — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * An infinite 3D image carousel with perspective folding, edge blur,
 * floor reflection and smooth spring motion. Works on any website:
 * Webflow, WordPress, Shopify, Wix, Squarespace or plain HTML.
 * No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("depth-carousel")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 31, "tablet-width": 44, "phone-width": 52, "max-width": 560,
        "ratio": 1.5, "tablet-ratio": 0.85, "phone-ratio": 0.8,
        "radius": 18, "gap": 40, "spacing": 0.64, "side-scale": 0.67, "side-height": 1.25, "visible": 8,
        "angle": 35, "max-angle": 90, "depth": 0.44, "perspective": 550,
        "interval": 2.8, "speed": 0.35, "smoothness": 7, "inertia": 1,
        "edge-blur": 10, "edge-width": 20, "dim": 0.35, "stretch": 0.6, "chroma": 0.4, "reflection": 0.12,
        "grain": 0.07,
    }
    var STR = {
        "height": "100vh",
        "background-image": "",
        "background-color": "#0E0B12",
        "overlay": "rgba(8, 10, 24, 0.28)",
        "autoplay": "step", // step | continuous | off
        "direction": "next", // next | previous
        "wheel": "horizontal", // off | horizontal | all
        "caption-color": "#FFFFFF",
    }
    var BOOL = { "pause-on-hover": true, "drag": true, "shadow": true, "caption": false }

    var U = function (id, w) {
        return "https://images.unsplash.com/" + id + "?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=" + (w || 1200)
    }
    var DEFAULT_ITEMS = [
        ["photo-1566226677912-c333af37181f", "Model wrapped in sheer fabric", "Drift"],
        ["photo-1776705865123-f58d0ec06653", "Athlete with curly hair, close-up", "Focus"],
        ["photo-1780695298088-0146c39a1d22", "Model in white bodysuit on a white cube", "Form"],
        ["photo-1514933166859-a5cf1ce2ca17", "Athlete in black sports top", "Pulse"],
        ["photo-1778395528405-267415a962e7", "Model posing against white backdrop", "Street"],
        ["photo-1688395197085-908b2bccbb9e", "Black and white portrait in a jacket", "Mono"],
        ["photo-1779401812711-990f00472e0c", "Model on a stool in a bright studio", "Studio"],
        ["photo-1658537642992-f0cddaa9cbc4", "Portrait in a black shirt", "Shadow"],
        ["photo-1778395497150-2c5920894162", "Model in cap and varsity jacket", "Varsity"],
        ["photo-1559227514-606d502a6c26", "Man with hands behind his head", "Ease"],
    ].map(function (d) {
        return { src: U(d[0]), srcset: "", alt: d[1], title: d[2], link: "", target: "" }
    })
    var DEFAULT_BG = U("photo-1489493512598-d08130f49bea", 2400)

    var GRAIN =
        "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>\")"

    var CSS =
        ":host{display:block;position:relative;width:100%;height:var(--dc-height,100vh);min-height:320px;overflow:hidden;" +
        "contain:layout paint;outline:none;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}" +
        ":host([hidden]){display:none}" +
        ".bg{position:absolute;inset:0;isolation:isolate;z-index:0;pointer-events:none}" +
        ".bg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
        ".ov,.grain{position:absolute;inset:0}" +
        ".grain{mix-blend-mode:overlay;background-image:" + GRAIN + "}" +
        ".persp{position:absolute;inset:0;z-index:1;pointer-events:none;perspective-origin:50% 50%}" +
        ".stage{position:absolute;inset:0;transform-style:preserve-3d}" +
        ".card{position:absolute;left:50%;top:50%;transform-origin:50% 50%;will-change:transform,opacity;pointer-events:auto;cursor:pointer}" +
        ".frame,.refl{position:absolute;inset:0;overflow:hidden;will-change:transform}" +
        ".frame{background:rgba(255,255,255,.06)}" +
        ".refl{pointer-events:none}" +
        ".frame img,.refl img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}" +
        // GPU hint only on the visible card image — on the masked reflection it forces a slow re-mask every frame
        ".frame img{will-change:transform}" +
        ".shade{position:absolute;inset:0;background:#000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);pointer-events:none}" +
        ".edge{position:absolute;top:50%;z-index:2;pointer-events:none}" +
        ".edge.l{left:0}.edge.r{right:0}" +
        ".cap{position:absolute;left:16px;right:16px;text-align:center;z-index:4;pointer-events:none;font:inherit;font-size:14px;" +
        "letter-spacing:.08em;text-transform:uppercase}"

    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)) }
    var mod = function (n, m) { return ((n % m) + m) % m }
    var esc = function (s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
        })
    }

    // ---------- Geometry (all relative to the centre card, so it scales to any screen) ----------
    function computeGeo(w, h, c) {
        var phone = w < 810
        var tablet = !phone && w < 1200
        var aspect = Math.max(0.3, phone ? c["phone-ratio"] : tablet ? c["tablet-ratio"] : c.ratio)
        var pct = phone ? c["phone-width"] : tablet ? c["tablet-width"] : c["card-width"]
        var cardW = Math.min(w * (pct / 100), c["max-width"])
        var cardH = cardW / aspect
        if (cardH > h * 0.6) {
            cardH = h * 0.6
            cardW = cardH * aspect
        }
        var k = cardW / 450
        var sideTall = Math.max(0.5, c["side-height"])
        return {
            cardW: cardW,
            cardH: cardH,
            frameH: cardH * sideTall,
            sideTall: sideTall,
            firstOffset: cardW / 2 + (cardW * c["side-scale"]) / 2 + c.gap * k,
            step: cardW * c.spacing,
            depth: cardW * c.depth,
            perspective: c.perspective * k,
            gapR: 10 * k,
        }
    }

    function cardStyle(d, g, c, vel) {
        var a = Math.abs(d)
        var s = d < 0 ? -1 : d > 0 ? 1 : 0
        var near = Math.min(a, 1)
        var far = Math.max(a - 1, 0)
        var x = s * (g.firstOffset * near + g.step * far)
        var z = -a * g.depth
        var rot = s * Math.min(a * c.angle, c["max-angle"])
        var scale = 1 - (1 - c["side-scale"]) * near
        var fy = 1 / g.sideTall + (1 - 1 / g.sideTall) * near

        var sv = vel * c.stretch
        var stretchX = 1 + clamp(Math.abs(sv) * 0.025, 0, 0.12)
        var skew = clamp(-sv * 0.5, -4, 4)

        var vis = Math.max(1, c.visible)
        var shade = clamp(c.dim * clamp(a / vis, 0, 1), 0, 1)

        var base = c.shadow ? "0 40px 70px -28px rgba(0,0,0,0.55)" : "none"
        var shadow = base
        if (c.chroma > 0 && a < 1.6) {
            var off = Math.round(clamp(Math.abs(vel) * c.chroma * 1.4, 0, 14))
            if (off >= 1) {
                var o = off * (vel < 0 ? -1 : 1)
                shadow = o + "px 0 0 rgba(255, 40, 90, 0.5), " + -o + "px 0 0 rgba(0, 190, 255, 0.5)" + (base !== "none" ? ", " + base : "")
            }
        }
        var opacity = clamp(vis + 0.5 - a, 0, 1)
        return {
            transform:
                "translate3d(" + x.toFixed(1) + "px, 0px, " + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg) scale(" +
                scale.toFixed(4) + ") scaleX(" + stretchX.toFixed(3) + ") skewY(" + skew.toFixed(2) + "deg)",
            shadow: shadow,
            shade: Math.round(shade * 100) / 100,
            fy: Math.round(fy * 10000) / 10000,
            opacity: opacity,
            zIndex: 1000 - Math.round(a * 10),
            visibility: opacity <= 0.001 ? "hidden" : "visible",
        }
    }

    // ---------- The element ----------
    function DepthCarousel() {
        return Reflect.construct(HTMLElement, [], DepthCarousel)
    }
    DepthCarousel.prototype = Object.create(HTMLElement.prototype)
    DepthCarousel.prototype.constructor = DepthCarousel
    Object.setPrototypeOf(DepthCarousel, HTMLElement)
    Object.defineProperty(DepthCarousel, "observedAttributes", {
        get: function () { return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL)) },
    })

    var P = DepthCarousel.prototype

    P.readConfig = function () {
        var c = {}, k, v
        for (k in NUM) {
            v = parseFloat(this.getAttribute(k))
            c[k] = isFinite(v) ? v : NUM[k]
        }
        for (k in STR) {
            v = this.getAttribute(k)
            c[k] = v != null && v !== "" ? v : STR[k]
        }
        for (k in BOOL) {
            v = this.getAttribute(k)
            c[k] = v == null ? BOOL[k] : v !== "false" && v !== "0" && v !== "no"
        }
        this.c = c
    }

    P.readItems = function () {
        var out = []
        var imgs = this.querySelectorAll("img")
        for (var i = 0; i < imgs.length; i++) {
            var im = imgs[i]
            var src = im.getAttribute("src") || im.getAttribute("data-src")
            if (!src) continue
            var a = im.closest("a")
            out.push({
                src: src,
                srcset: im.getAttribute("srcset") || "",
                alt: im.getAttribute("alt") || "",
                title: im.getAttribute("data-title") || "",
                link: im.getAttribute("data-link") || (a && this.contains(a) ? a.getAttribute("href") : "") || "",
                target: im.getAttribute("data-target") || (a && this.contains(a) ? a.getAttribute("target") : "") || "",
            })
        }
        return out.length ? out : DEFAULT_ITEMS
    }

    P.connectedCallback = function () {
        if (this._ready) return this._start()
        this._ready = true
        this.readConfig()
        if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "0")
        if (!this.hasAttribute("role")) this.setAttribute("role", "region")
        if (!this.hasAttribute("aria-roledescription")) this.setAttribute("aria-roledescription", "carousel")
        if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Image gallery")

        var root = this.attachShadow({ mode: "open" })
        root.innerHTML =
            "<style>" + CSS + "</style>" +
            '<div class="bg"><img alt="" aria-hidden="true" draggable="false"><div class="ov"></div><div class="grain"></div></div>' +
            '<div class="persp"><div class="stage"></div></div>' +
            '<div class="edge l" aria-hidden="true"></div><div class="edge r" aria-hidden="true"></div>' +
            '<div class="cap" aria-live="polite"></div>'
        this.$ = {
            bgImg: root.querySelector(".bg img"),
            ov: root.querySelector(".ov"),
            grain: root.querySelector(".grain"),
            persp: root.querySelector(".persp"),
            stage: root.querySelector(".stage"),
            edgeL: root.querySelector(".edge.l"),
            edgeR: root.querySelector(".edge.r"),
            cap: root.querySelector(".cap"),
        }
        this.s = {
            pos: 0, target: 0, spv: 0, vel: 0, framePos: 0, sig: "",
            dragging: false, pointerDown: false, moved: false, downX: 0, lastX: 0, lastT: 0, dragVel: 0,
            hover: false, inView: true, lastAuto: 0,
            wheelAcc: 0, wheelDir: 1, wheelT: 0, wheelStepT: 0,
            reduce: false, center: -1,
        }
        try {
            this.s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        } catch (e) {}
        this.w = this.clientWidth || 1200
        this.h = this.clientHeight || 800

        this._bind()
        this.buildCards()
        this.applyStatic()

        var self = this
        if (typeof ResizeObserver !== "undefined") {
            this._ro = new ResizeObserver(function () {
                var w = self.clientWidth, h = self.clientHeight
                if (w > 0 && h > 0 && (Math.abs(w - self.w) > 0.5 || Math.abs(h - self.h) > 0.5)) {
                    self.w = w
                    self.h = h
                    self.applyStatic()
                }
            })
            this._ro.observe(this)
        }
        if (typeof IntersectionObserver !== "undefined") {
            this._io = new IntersectionObserver(function (e) {
                self.s.inView = e[0] ? e[0].isIntersecting : true
            })
            this._io.observe(this)
        }
        // Rebuild when images are added/removed/changed (e.g. Webflow CMS lists)
        this._mo = new MutationObserver(function () {
            clearTimeout(self._moT)
            self._moT = setTimeout(function () {
                self.buildCards()
                self.applyStatic()
            }, 50)
        })
        this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "alt", "data-title", "data-link", "href"] })
        this._start()
    }

    P.disconnectedCallback = function () {
        cancelAnimationFrame(this._raf)
        this._raf = 0
    }

    P.attributeChangedCallback = function () {
        if (!this._ready) return
        var oldVisible = this.c.visible
        this.readConfig()
        if (Math.round(oldVisible) !== Math.round(this.c.visible)) this.buildCards()
        this.applyStatic()
    }

    P.buildCards = function () {
        var c = this.c
        this.base = this.readItems()
        var vis = Math.max(1, Math.round(c.visible))
        var list = this.base.slice()
        while (list.length < vis * 2 + 3) list = list.concat(this.base)
        this.list = list
        this.N = list.length
        var html = ""
        for (var i = 0; i < list.length; i++) {
            var it = list[i]
            var img =
                '<img src="' + esc(it.src) + '"' + (it.srcset ? ' srcset="' + esc(it.srcset) + '"' : "") +
                ' alt="ALT" draggable="false" decoding="async">'
            html +=
                '<div class="card" data-i="' + i + '">' +
                '<div class="frame">' + img.replace("ALT", esc(it.alt || it.title || "")) + '<div class="shade"></div></div>' +
                '<div class="refl" aria-hidden="true">' + img.replace("ALT", "") + "</div></div>"
        }
        this.$.stage.innerHTML = html
        var cards = this.$.stage.children
        this.cards = []
        for (var j = 0; j < cards.length; j++) {
            var el = cards[j]
            this.cards.push({
                el: el,
                frame: el.children[0],
                img: el.children[0].children[0],
                shade: el.children[0].children[1],
                refl: el.children[1],
                reflImg: el.children[1].children[0],
                cache: {},
            })
        }
        this.s.center = -1
        this.s.sig = ""
    }

    // Sizes and styles that only change on resize or when settings change
    P.applyStatic = function () {
        var c = this.c, $ = this.$
        if (STR.height !== c.height || this.hasAttribute("height")) this.style.setProperty("--dc-height", c.height)
        $.bgImg.src = c["background-image"] || DEFAULT_BG
        this.style.background = c["background-color"]
        $.ov.style.background = c.overlay
        $.grain.style.opacity = String(c.grain)
        $.grain.style.display = c.grain > 0 ? "" : "none"
        this.style.cursor = c.drag ? "grab" : "default"

        var g = (this.g = computeGeo(this.w, this.h, c))
        $.persp.style.perspective = g.perspective.toFixed(0) + "px"

        var reflMask = c.reflection > 0
            ? "linear-gradient(to top, rgba(0,0,0," + Math.min(1, c.reflection * 1.6).toFixed(2) + ") 0%, transparent 55%)"
            : ""
        for (var i = 0; i < this.cards.length; i++) {
            var p = this.cards[i]
            var st = p.el.style
            st.width = g.cardW + "px"
            st.height = g.frameH + "px"
            st.marginLeft = -g.cardW / 2 + "px"
            st.marginTop = -g.frameH / 2 + "px"
            st.borderRadius = p.frame.style.borderRadius = p.refl.style.borderRadius = c.radius + "px"
            p.refl.style.display = reflMask ? "" : "none"
            p.refl.style.webkitMaskImage = p.refl.style.maskImage = reflMask
            p.img.sizes = p.reflImg.sizes = Math.round(g.cardW) + "px"
            p.cache = {}
        }

        var edgeOn = c["edge-blur"] > 0 && c["edge-width"] > 0
        var band = Math.min(this.h, g.cardH * 1.9)
        var edges = [[$.edgeL, "to right"], [$.edgeR, "to left"]]
        for (var e = 0; e < 2; e++) {
            var es = edges[e][0].style
            es.display = edgeOn ? "" : "none"
            if (!edgeOn) continue
            var mask =
                "linear-gradient(" + edges[e][1] + ", black 0%, rgba(0,0,0,0.6) 45%, transparent 100%), " +
                "linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)"
            es.height = band + "px"
            es.marginTop = -band / 2 + "px"
            es.width = c["edge-width"] + "%"
            es.backdropFilter = es.webkitBackdropFilter = "blur(" + c["edge-blur"] + "px)"
            es.maskImage = es.webkitMaskImage = mask
            es.maskComposite = "intersect"
            es.webkitMaskComposite = "source-in"
        }

        $.cap.style.display = c.caption ? "" : "none"
        $.cap.style.color = c["caption-color"]
        $.cap.style.top = "calc(50% + " + (g.cardH / 2 + 28).toFixed(0) + "px)"
        this.s.center = -1
        this.s.sig = ""
        this.apply()
    }

    // Per-frame update: only touches the DOM for values that changed
    P.apply = function () {
        var s = this.s, g = this.g, c = this.c, n = this.N
        var v = s.reduce ? 0 : s.vel
        for (var i = 0; i < n; i++) {
            var p = this.cards[i]
            var d = mod(i - s.pos + n / 2, n) - n / 2
            var cs = cardStyle(d, g, c, v)
            var k = p.cache, st = p.el.style
            if (k.t !== cs.transform) st.transform = k.t = cs.transform
            if (k.o !== cs.opacity) st.opacity = String((k.o = cs.opacity))
            if (k.z !== cs.zIndex) st.zIndex = String((k.z = cs.zIndex))
            if (k.v !== cs.visibility) st.visibility = k.v = cs.visibility
            if (k.s !== cs.shadow) p.frame.style.boxShadow = k.s = cs.shadow
            if (k.sh !== cs.shade) p.shade.style.opacity = String((k.sh = cs.shade))
            if (k.fy !== cs.fy) {
                var fy = (k.fy = cs.fy)
                var inv = "scaleY(" + (1 / fy).toFixed(4) + ")"
                p.frame.style.transform = "scaleY(" + fy + ")"
                p.img.style.transform = inv
                p.refl.style.transform = "translateY(" + (fy * g.frameH + g.gapR).toFixed(1) + "px) scaleY(" + -fy + ")"
                p.reflImg.style.transform = inv
            }
        }
        var ci = mod(Math.round(s.pos), n)
        if (ci !== s.center) {
            s.center = ci
            if (c.caption) {
                var it = this.list[ci]
                var total = this.base.length
                var num = String(mod(ci, total) + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0")
                this.$.cap.textContent = (it.title ? it.title + " · " : "") + num
            }
        }
    }

    P._start = function () {
        if (this._raf) return
        var self = this
        var last = performance.now()
        this.s.lastAuto = last
        var tick = function (now) {
            self._raf = requestAnimationFrame(tick)
            var dt = Math.min(0.05, (now - last) / 1000)
            last = now
            var s = self.s, c = self.c, n = self.N
            if (!s.inView) {
                s.framePos = s.pos
                return
            }
            var dir = c.direction === "previous" ? -1 : 1
            var paused = s.dragging || s.pointerDown || (c["pause-on-hover"] && s.hover) || document.hidden
            if (c.autoplay === "continuous" && !paused && !s.reduce) {
                s.target += dir * c.speed * dt
            } else if (c.autoplay === "step" && !paused && now - s.lastAuto > c.interval * 1000) {
                s.target = Math.round(s.target) + dir
                s.lastAuto = now
            }
            if (paused) s.lastAuto = now

            if (!s.dragging) {
                if (s.reduce) {
                    s.pos = s.target
                    s.spv = 0
                } else {
                    // Critically damped spring: gentle start, smooth stop, never overshoots
                    var w = Math.max(1, c.smoothness)
                    var steps = Math.ceil(dt / 0.008)
                    var h = dt / steps
                    for (var j = 0; j < steps; j++) {
                        s.spv += (w * w * (s.target - s.pos) - 2 * w * s.spv) * h
                        s.pos += s.spv * h
                    }
                    if (Math.abs(s.target - s.pos) < 0.0004 && Math.abs(s.spv) < 0.004) {
                        s.pos = s.target
                        s.spv = 0
                    }
                }
            }
            var inst = dt > 0 ? (s.pos - s.framePos) / dt : 0
            s.framePos = s.pos
            s.vel += (inst - s.vel) * Math.min(1, dt * 12)
            if (Math.abs(s.vel) < 0.002) s.vel = 0

            if (Math.abs(s.pos) > n * 1000) {
                var shift = Math.round(s.pos / n) * n
                s.pos -= shift
                s.framePos -= shift
                s.target -= shift
            }
            var sig = s.pos + "|" + s.vel
            if (sig !== s.sig) {
                s.sig = sig
                self.apply()
            }
        }
        this._raf = requestAnimationFrame(tick)
    }

    P._bind = function () {
        var self = this
        var s = function () { return self.s }

        this.addEventListener("pointerenter", function () { s().hover = true })
        this.addEventListener("pointerleave", function (e) {
            s().hover = false
            end(e)
        })
        this.addEventListener("pointerdown", function (e) {
            if (!self.c.drag || e.button !== 0) return
            var st = s()
            st.pointerDown = true
            st.dragging = false
            st.moved = false
            st.downX = st.lastX = e.clientX
            st.lastT = performance.now()
            st.dragVel = 0
        })
        this.addEventListener("pointermove", function (e) {
            var st = s()
            if (!st.pointerDown) return
            if (!st.dragging && Math.abs(e.clientX - st.downX) > 5) {
                st.dragging = true
                st.moved = true
                self.style.cursor = "grabbing"
                try { self.setPointerCapture(e.pointerId) } catch (err) {}
            }
            if (!st.dragging) return
            var now = performance.now()
            var dt = Math.max(1, now - st.lastT) / 1000
            var delta = -(e.clientX - st.lastX) / (self.g.firstOffset * 0.9)
            st.pos += delta
            st.target = st.pos
            st.dragVel += (delta / dt - st.dragVel) * 0.35
            st.lastX = e.clientX
            st.lastT = now
        })
        var end = function (e) {
            var st = s(), c = self.c
            if (!st.pointerDown) return
            st.pointerDown = false
            if (st.dragging) {
                var w = Math.max(1, c.smoothness)
                var stale = performance.now() - st.lastT > 90
                var v = stale ? 0 : clamp(st.dragVel * c.inertia, -12, 12)
                st.spv = v
                // aim at least v/w ahead so the spring lands without swinging back
                var t = st.pos + v / w
                st.target = c.autoplay === "continuous" ? t : v > 0.05 ? Math.ceil(t - 0.05) : v < -0.05 ? Math.floor(t + 0.05) : Math.round(t)
                try { self.releasePointerCapture(e.pointerId) } catch (err) {}
            }
            st.dragging = false
            st.lastAuto = performance.now()
            self.style.cursor = c.drag ? "grab" : "default"
        }
        this.addEventListener("pointerup", end)
        this.addEventListener("pointercancel", end)

        // Click a side card to bring it to the centre; click the centre card to follow its link
        this.addEventListener("click", function (e) {
            var st = s()
            if (st.moved) {
                st.moved = false
                return
            }
            var path = e.composedPath ? e.composedPath() : []
            var card = null
            for (var i = 0; i < path.length; i++) {
                if (path[i].classList && path[i].classList.contains("card")) {
                    card = path[i]
                    break
                }
            }
            if (!card) return
            var idx = +card.getAttribute("data-i")
            var n = self.N
            var it = self.list[idx]
            if (mod(Math.round(st.pos), n) === idx && it && it.link) {
                if (it.target === "_blank") window.open(it.link, "_blank", "noopener")
                else window.location.href = it.link
                return
            }
            var d = mod(idx - st.target + n / 2, n) - n / 2
            st.target = Math.round(st.target + d)
            st.lastAuto = performance.now()
        })

        this.addEventListener("keydown", function (e) {
            var st = s()
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                st.target = Math.round(st.target) + (e.key === "ArrowRight" ? 1 : -1)
                st.lastAuto = performance.now()
                e.preventDefault()
            }
        })

        this.addEventListener(
            "wheel",
            function (e) {
                var c = self.c, st = s()
                if (c.wheel === "off") return
                var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY)
                if (c.wheel === "horizontal" && !horizontal) return
                e.preventDefault()
                var delta = horizontal ? e.deltaX : e.deltaY
                if (e.deltaMode === 1) delta *= 40
                else if (e.deltaMode === 2) delta *= 400
                delta = clamp(delta, -160, 160)
                if (Math.abs(delta) < 0.5) return
                var now = performance.now()
                var dir = delta < 0 ? -1 : 1
                if (dir !== st.wheelDir || now - st.wheelT > 220) st.wheelAcc = 0
                st.wheelDir = dir
                st.wheelT = now
                st.wheelAcc += delta
                st.lastAuto = now
                // one card per notch; trackpad swipes step at a steady pace
                if (Math.abs(st.wheelAcc) >= 40 && now - st.wheelStepT > 170) {
                    st.target = Math.round(st.target) + dir
                    st.wheelAcc = 0
                    st.wheelStepT = now
                }
            },
            { passive: false }
        )
    }

    // Public helpers: el.next(), el.prev(), el.goTo(index)
    P.next = function () { this.s.target = Math.round(this.s.target) + 1; this.s.lastAuto = performance.now() }
    P.prev = function () { this.s.target = Math.round(this.s.target) - 1; this.s.lastAuto = performance.now() }
    P.goTo = function (i) {
        var n = this.N, total = this.base.length
        var d = mod(mod(i, total) - this.s.target + n / 2, n) - n / 2
        this.s.target = Math.round(this.s.target + d)
        this.s.lastAuto = performance.now()
    }

    customElements.define("depth-carousel", DepthCarousel)
})()
