/*!
 * Curved Gallery — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * A 3D curved "corridor" image gallery. Cards stand on a curved wall shaped
 * like a "U" seen from its open end: small and facing you in the middle,
 * turning, growing and stretching toward you at the left and right edges,
 * then sliding past. It drifts on its own and can be dragged or swiped.
 * Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or
 * plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("curved-gallery")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "speed": 30, // auto-scroll speed (0 = still)
        "curve-strength": 94, // % how far the side walls turn toward you
        "perspective": 0.16, // camera lens: lower = wider lens, more stretch at the edges
        "center-scale": 0.25, // width of the flat middle (0–1)
        "edge-scale": 1, // how much the edges wrap toward you (0 = straight walls)
        "edge-blur": 6, // px
        "edge-fade": 25, // %
        "card-size": 100, // % card width
        "card-height": 112, // % of card width (100 = square)
        "gap": 6, // % of card width
        "radius": 6, // px
        "desktop-cards": 15, "tablet-cards": 9, "mobile-cards": 6, // cards across the screen
        "desktop-card-size": 100, "tablet-card-size": 100, "mobile-card-size": 100, // %
        "desktop-curve": 100, "tablet-curve": 100, "mobile-curve": 100, // %
        "desktop-blur": 100, "tablet-blur": 100, "mobile-blur": 100, // %
        "tablet-below": 1000, // gallery width (px) where tablet settings start
        "mobile-below": 600, // gallery width (px) where mobile settings start
        "headline-size": 0, // px (0 = automatic, scales with the gallery width)
    }
    var STR = {
        "height": "560px",
        "direction": "rtl", // rtl (right → left) | ltr (left → right)
        "fit": "cover", // cover | contain
        "label": "Drag to explore",
        "touch-label": "Swipe to explore",
        "label-position": "left", // left | center
        "counter": "", // empty = automatic "12 projects"
        "label-color": "#8A8A8A",
        "background": "#000000",
        "font": "Inter, system-ui, -apple-system, sans-serif",
        "headline": "", // big title above the gallery (empty = none)
        "headline-color": "#FFFFFF",
        "button-text": "", // button below the gallery (empty = no button)
        "button-link": "",
        "button-background": "#FFFFFF",
        "button-color": "#000000",
    }
    var BOOL = { "pause-on-hover": true, "drag": true, "inertia": true, "show-label": true, "show-counter": true, "button-new-tab": false }

    // Colourful placeholders shown until images are added
    var PLACEHOLDERS = [
        "linear-gradient(135deg,#1F4BFF 0%,#0A1A66 100%)",
        "linear-gradient(135deg,#FF3B2F 0%,#7A0A05 100%)",
        "radial-gradient(circle at 30% 30%,#FFFFFF 0%,#E8E4DA 60%,#CFC8B8 100%)",
        "linear-gradient(160deg,#111111 0%,#3A3A3A 100%)",
        "linear-gradient(135deg,#C6F432 0%,#7FB800 100%)",
        "linear-gradient(135deg,#FFB800 0%,#FF5A1F 100%)",
        "linear-gradient(135deg,#00B386 0%,#004D3A 100%)",
        "radial-gradient(circle at 70% 40%,#FF7AC6 0%,#8A1C7C 100%)",
        "linear-gradient(135deg,#9DB4FF 0%,#3651C9 100%)",
        "linear-gradient(200deg,#F2E8D5 0%,#B89F78 100%)",
        "linear-gradient(135deg,#2B2B2B 0%,#FF3B2F 140%)",
        "radial-gradient(circle at 50% 60%,#3D6BFF 0%,#050A2E 70%)",
    ]

    var CSS =
        ":host{display:block;position:relative;width:100%;height:var(--cg-height,560px);min-height:200px;overflow:hidden;" +
        "contain:layout paint;outline:none;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}" +
        ":host([hidden]){display:none}" +
        ".stage{position:absolute;inset:0;perspective-origin:50% 50%}" +
        ".card{position:absolute;left:50%;top:50%;display:none;overflow:hidden;transform-origin:50% 50%;will-change:transform,filter,opacity}" +
        ".card img{display:block;width:100%;height:100%;border-radius:inherit;pointer-events:none;-webkit-user-drag:none}" +
        ".txt{position:absolute;line-height:1.2;letter-spacing:.01em;pointer-events:none;white-space:nowrap;z-index:200000;overflow:hidden;text-overflow:ellipsis}" +
        ".ui{position:absolute;inset:0;z-index:200001;pointer-events:none}" +
        ".hl{position:absolute;left:16px;right:16px;margin:0;text-align:center;font-weight:700;letter-spacing:-.035em;line-height:1.08}" +
        ".btn{position:absolute;left:50%;transform:translateX(-50%);pointer-events:auto;display:inline-block;text-decoration:none;" +
        "font-size:14px;font-weight:500;line-height:1;padding:11px 20px;border-radius:999px;white-space:nowrap;cursor:pointer;" +
        "transition:opacity .2s ease,transform .2s ease}" +
        ".btn:hover{opacity:.88;transform:translateX(-50%) scale(1.03)}" +
        ".btn:focus-visible{outline:2px solid currentColor;outline-offset:3px}"

    // ---------- Helpers ----------
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)) }
    var smoothstep = function (a, b, x) {
        var t = clamp((x - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)
    }
    var esc = function (s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
        })
    }
    var DEG = 180 / Math.PI
    // Only allow normal web links (blocks "javascript:" style links)
    var safeHref = function (u) {
        u = String(u || "").trim()
        return /^(https?:\/\/|mailto:|tel:|\/|#|\.\/|\.\.\/)/i.test(u) ? u : u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : ""
    }

    // ---------- The 3D curve ----------
    // Seen from above, the wall starts far away in the middle (facing the camera)
    // and bends more and more toward the camera on each side.
    var SHAPE_STEPS = 1200
    var SHAPE_MAX_U = 2.5 // u = 1 is where the wall leaves the screen edge

    function buildShape(wallAngle, back, extra) {
        var xs = new Float32Array(SHAPE_STEPS + 1)
        var zs = new Float32Array(SHAPE_STEPS + 1)
        var as = new Float32Array(SHAPE_STEPS + 1)
        var du = SHAPE_MAX_U / SHAPE_STEPS
        var maxA = 175 / DEG
        var angle = function (u) {
            var t = Math.pow(u / back, 2)
            return Math.min(maxA, wallAngle * (t / (1 + t)) + extra * wallAngle * Math.max(0, u - back))
        }
        var x = 0, z = 0
        for (var i = 0; i <= SHAPE_STEPS; i++) {
            xs[i] = x
            zs[i] = z
            as[i] = angle(i * du)
            var am = angle((i + 0.5) * du)
            x += Math.cos(am) * du
            z += Math.sin(am) * du
        }
        return { xs: xs, zs: zs, as: as }
    }

    function computeLayout(W, H, c, bp, count, lowPower) {
        var tunnel = clamp(bp.curve / 100, 0.05, 1.5)
        var strength = clamp(c["curve-strength"] / 100, 0, 1)
        var wallAngle = clamp(85 * strength * tunnel, 1, 88) / DEG
        var cs = clamp(c["center-scale"], 0, 1)
        var extra = 1.3 * clamp(c["edge-scale"], 0, 3) * Math.min(1, tunnel)
        var flatten = Math.max(0, 1 - tunnel)
        var shape = buildShape(wallAngle, clamp(0.1 + 0.8 * cs + flatten * 0.9, 0.05, 1.2), extra)

        var P = Math.max(20, W * clamp(c.perspective, 0.02, 3)) / Math.pow(Math.min(1, tunnel), 1.5)
        var z0 = -P * 3

        var iExit = Math.round(SHAPE_STEPS / SHAPE_MAX_U)
        var x1 = shape.xs[iExit], z1 = shape.zs[iExit]
        var k = ((W / 2) * (P - z0)) / Math.max(1e-6, x1 * P + (W / 2) * z1)
        var sExit = k

        var visible = Math.max(1, bp.cards)
        var sizeMult = clamp(c["card-size"] / 100, 0.2, 4) * clamp(bp.size / 100, 0.2, 4)
        var slot = ((2 * sExit) / visible) * sizeMult
        var fill = 1 / (1 + clamp(c.gap / 100, 0, 1))
        var cardW = slot * fill
        var cardH = cardW * clamp(c["card-height"] / 100, 0.2, 4)

        // Keep middle cards in proportion; tall (portrait) galleries get more room
        var maxCenterH = H * 0.16 * Math.max(1, H / Math.max(1, W) / 0.45)
        var centerH = (cardH * P) / (P - z0)
        if (centerH > maxCenterH) {
            var f = maxCenterH / centerH
            cardW *= f
            cardH *= f
        }
        var edgeScale = P / Math.max(1, P - (z0 + k * z1))

        var sCull = SHAPE_MAX_U * k
        var du = SHAPE_MAX_U / SHAPE_STEPS
        for (var i = 0; i <= SHAPE_STEPS; i++) {
            var a = shape.as[i]
            var xi = k * shape.xs[i] - (Math.cos(a) * cardW) / 2
            var zi = z0 + k * shape.zs[i] - (Math.sin(a) * cardW) / 2
            var kk = P - zi
            if (kk <= P * 0.02 || (xi * P) / kk > W / 2 + 4 || a > 170 / DEG) {
                sCull = i * du * k
                break
            }
        }
        var nCull = Math.ceil(sCull / slot) + 1
        var M = count * Math.max(1, Math.ceil((2 * nCull + 2) / count))

        return {
            W: W, H: H, P: P, M: M, slot: slot, cardW: cardW, cardH: cardH, k: k, z0: z0, shape: shape, nCull: nCull,
            blurPx: c["edge-blur"] * (bp.blur / 100) * (lowPower ? 0.7 : 1) * clamp(W / 1200, 0.75, 1.5),
            fade: clamp(c["edge-fade"] / 100, 0, 1),
            dragFactor: (0.6 * (sExit / Math.max(1, W / 2))) / Math.max(1, slot),
            imgPx: Math.ceil(Math.min(W * 1.5, cardW * edgeScale)),
        }
    }

    // Writes every card's 3D transform for the current offset (only changed values touch the page)
    function applyTransforms(cards, L, offset) {
        var M = L.M, shape = L.shape, P = L.P, W = L.W, cardW = L.cardW, cardH = L.cardH, k = L.k, z0 = L.z0
        var stepsPerPx = SHAPE_STEPS / SHAPE_MAX_U / k
        for (var i = 0; i < M; i++) {
            var el = cards[i]
            if (!el) continue
            var n = (((i - offset) % M) + M) % M
            if (n >= M / 2) n -= M
            var sign = n < 0 ? -1 : 1
            var f = Math.abs(n) * L.slot * stepsPerPx
            var visible = Math.abs(n) <= L.nCull + 0.5 && f < SHAPE_STEPS
            var x = 0, z = 0, a = 0, screenU = 0
            if (visible) {
                var j = Math.floor(f), r = f - j
                x = k * (shape.xs[j] * (1 - r) + shape.xs[j + 1] * r)
                z = z0 + k * (shape.zs[j] * (1 - r) + shape.zs[j + 1] * r)
                a = shape.as[j] * (1 - r) + shape.as[j + 1] * r
                var xi = x - (Math.cos(a) * cardW) / 2
                var zi = z - (Math.sin(a) * cardW) / 2
                var ki = P - zi
                if (ki <= P * 0.02 || (xi * P) / ki > W / 2 + 4 || a > 170 / DEG) visible = false
                var kc = P - z
                screenU = kc > 0 ? (x * P) / kc / (W / 2) : 2
            }
            var display = visible ? "block" : "none"
            if (el._d !== display) el.style.display = el._d = display
            if (!visible) continue

            var t = "translate3d(" + (sign * x - cardW / 2).toFixed(2) + "px," + (-cardH / 2).toFixed(2) + "px," + z.toFixed(2) +
                "px) rotateY(" + (-sign * a * DEG).toFixed(2) + "deg)"
            if (el._t !== t) el.style.transform = el._t = t

            // Blur and fade grow toward the left/right edges
            var edge = smoothstep(0.6, 1.2, screenU)
            var b = Math.round(L.blurPx * edge * 4) / 4
            var flt = b > 0.1 ? "blur(" + b + "px)" : "none"
            if (el._f !== flt) el.style.filter = el._f = flt
            var o = (1 - L.fade * edge).toFixed(2)
            if (el._o !== o) el.style.opacity = el._o = o
            var zIndex = String(Math.round(z - z0 + 10)) // closer cards drawn on top
            if (el._z !== zIndex) el.style.zIndex = el._z = zIndex
        }
    }

    // ---------- The element ----------
    function CurvedGallery() {
        return Reflect.construct(HTMLElement, [], CurvedGallery)
    }
    CurvedGallery.prototype = Object.create(HTMLElement.prototype)
    CurvedGallery.prototype.constructor = CurvedGallery
    Object.setPrototypeOf(CurvedGallery, HTMLElement)
    Object.defineProperty(CurvedGallery, "observedAttributes", {
        get: function () { return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL)) },
    })
    var P = CurvedGallery.prototype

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
            if (src) out.push({ src: src, srcset: im.getAttribute("srcset") || "", alt: im.getAttribute("alt") || "", bg: "" })
        }
        this.userCount = out.length
        if (!out.length) out = PLACEHOLDERS.map(function (bg) { return { src: "", srcset: "", alt: "", bg: bg } })
        return out
    }

    P.connectedCallback = function () {
        if (this._ready) return this._start()
        this._ready = true
        this.readConfig()
        if (!this.hasAttribute("role")) this.setAttribute("role", "region")
        if (!this.hasAttribute("aria-roledescription")) this.setAttribute("aria-roledescription", "carousel")
        if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Image gallery")

        var root = this.attachShadow({ mode: "open" })
        root.innerHTML = "<style>" + CSS + "</style>" + '<div class="stage"></div><div class="txt l"></div><div class="txt r"></div>' +
            '<div class="ui"><h2 class="hl"></h2><a class="btn"></a></div>'
        this.$ = {
            stage: root.querySelector(".stage"), label: root.querySelector(".txt.l"), counter: root.querySelector(".txt.r"),
            headline: root.querySelector(".hl"), button: root.querySelector(".btn"),
        }
        this.cards = []
        this.m = { offset: 0, vel: 0, hovered: false, dragging: false, pending: false, pointerId: -1, pointerType: "mouse", startX: 0, startY: 0, lastX: 0, samples: [] }
        this.onScreen = true

        var mm = function (q) { try { return window.matchMedia(q) } catch (e) { return null } }
        this.mqHover = mm("(hover: hover) and (pointer: fine)")
        this.mqReduce = mm("(prefers-reduced-motion: reduce)")
        var nav = navigator
        this.lowPower = !!((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4) || (nav.connection && nav.connection.saveData === true))

        this.items = this.readItems()
        this.w = this.clientWidth || 1200
        this.h = this.clientHeight || 560
        this._bind()
        this.relayout()

        var self = this
        if (typeof ResizeObserver !== "undefined") {
            this._ro = new ResizeObserver(function () {
                var w = self.clientWidth, h = self.clientHeight
                if (w > 0 && h > 0 && (w !== self.w || h !== self.h)) {
                    self.w = w
                    self.h = h
                    self.relayout()
                }
            })
            this._ro.observe(this)
        } else {
            window.addEventListener("resize", function () {
                self.w = self.clientWidth || self.w
                self.h = self.clientHeight || self.h
                self.relayout()
            })
        }
        if (typeof IntersectionObserver !== "undefined") {
            this._io = new IntersectionObserver(function (e) {
                self.onScreen = e[0] ? e[0].isIntersecting : true
                if (self.onScreen) self._start()
            })
            this._io.observe(this)
        }
        // Rebuild when images are added/removed/changed (e.g. Webflow CMS lists)
        this._mo = new MutationObserver(function () {
            clearTimeout(self._moT)
            self._moT = setTimeout(function () {
                self.items = self.readItems()
                self.$.stage.innerHTML = ""
                self.cards = []
                self.relayout()
            }, 50)
        })
        this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "alt"] })
        this._start()
    }

    P.disconnectedCallback = function () {
        cancelAnimationFrame(this._raf)
        this._raf = 0
    }

    P.attributeChangedCallback = function () {
        if (!this._ready) return
        this.readConfig()
        this.relayout()
    }

    P.canHover = function () { return !this.mqHover || this.mqHover.matches }
    P.reduced = function () { return !!(this.mqReduce && this.mqReduce.matches) }

    // Recompute the layout, add/remove card elements and refresh labels
    P.relayout = function () {
        var c = this.c
        if (this.hasAttribute("height")) this.style.setProperty("--cg-height", c.height)
        this.style.background = c.background
        this.style.cursor = c.drag && this.canHover() ? "grab" : "default"

        var W = this.w, H = this.h
        var name = W < c["mobile-below"] ? "mobile" : W < c["tablet-below"] ? "tablet" : "desktop"
        var bp = { cards: c[name + "-cards"], size: c[name + "-card-size"], curve: c[name + "-curve"], blur: c[name + "-blur"] }
        var L = (this.L = computeLayout(W, H, c, bp, this.items.length, this.lowPower))
        this.$.stage.style.perspective = L.P + "px"

        var count = this.items.length
        while (this.cards.length < L.M) {
            var i = this.cards.length
            var it = this.items[i % count]
            var el = document.createElement("div")
            el.className = "card"
            if (it.src) {
                el.innerHTML = '<img src="' + esc(it.src) + '"' + (it.srcset ? ' srcset="' + esc(it.srcset) + '"' : "") +
                    ' alt="' + esc(it.alt) + '" loading="lazy" decoding="async" draggable="false">'
            } else {
                el.style.background = it.bg
            }
            this.$.stage.appendChild(el)
            this.cards.push(el)
        }
        while (this.cards.length > L.M) this.$.stage.removeChild(this.cards.pop())

        var sizes = Math.max(64, L.imgPx) + "px"
        for (var j = 0; j < this.cards.length; j++) {
            var card = this.cards[j]
            card.style.width = L.cardW + "px"
            card.style.height = L.cardH + "px"
            card.style.borderRadius = c.radius + "px"
            if (!card.style.background) card.style.background = "rgba(0,0,0,0.06)"
            var img = card.firstChild
            if (img && img.tagName === "IMG") {
                img.style.objectFit = c.fit === "contain" ? "contain" : "cover"
                img.sizes = sizes
            }
            card._t = card._f = card._o = card._z = card._d = null
        }

        // Labels: "Drag to explore" (or "Swipe to explore" on touch) and the project counter
        var fontSize = clamp(W * 0.0095, 10, 13)
        var pad = clamp(W * 0.016, 12, 24)
        var lab = this.$.label, cnt = this.$.counter
        var labelText = this.canHover() ? c.label : c["touch-label"]
        var common = function (el) {
            el.style.bottom = pad + "px"
            el.style.fontSize = fontSize + "px"
            el.style.color = c["label-color"]
            el.style.fontFamily = c.font
        }
        common(lab)
        common(cnt)
        lab.textContent = labelText
        lab.style.display = c["show-label"] && labelText ? "" : "none"
        if (c["label-position"] === "center") {
            lab.style.left = "50%"
            lab.style.transform = "translateX(-50%)"
            lab.style.maxWidth = "calc(100% - " + pad * 2 + "px)"
        } else {
            lab.style.left = pad + "px"
            lab.style.transform = ""
            lab.style.maxWidth = "calc(50% - " + pad * 1.5 + "px)"
        }
        cnt.style.right = pad + "px"
        cnt.style.textAlign = "right"
        cnt.style.maxWidth = "calc(50% - " + pad * 1.5 + "px)"
        cnt.textContent = c.counter && c.counter.trim() ? c.counter : (this.userCount || count) + " projects"
        cnt.style.display = c["show-counter"] && !(c["show-label"] && c["label-position"] === "center") ? "" : "none"

        // Headline above and button below the middle of the gallery
        var gapY = clamp(H * 0.2, 70, 170)
        var hl = this.$.headline, btn = this.$.button
        hl.textContent = c.headline
        hl.style.display = c.headline ? "" : "none"
        hl.style.color = c["headline-color"]
        hl.style.fontFamily = c.font
        hl.style.fontSize = (c["headline-size"] > 0 ? c["headline-size"] : clamp(W * 0.034, 24, 52)) + "px"
        hl.style.bottom = "calc(50% + " + gapY + "px)"
        btn.textContent = c["button-text"]
        var href = safeHref(c["button-link"])
        btn.style.display = c["button-text"] ? "" : "none"
        if (href) btn.setAttribute("href", href)
        else btn.removeAttribute("href")
        if (c["button-new-tab"]) {
            btn.setAttribute("target", "_blank")
            btn.setAttribute("rel", "noopener")
        } else {
            btn.removeAttribute("target")
            btn.removeAttribute("rel")
        }
        btn.style.background = c["button-background"]
        btn.style.color = c["button-color"]
        btn.style.fontFamily = c.font
        btn.style.top = "calc(50% + " + gapY + "px)"

        this.m.offset = ((this.m.offset % L.M) + L.M) % L.M
        applyTransforms(this.cards, L, this.m.offset)
    }

    // Animation loop (pauses while the gallery is off-screen)
    P._start = function () {
        if (this._raf || !this.isConnected) return
        var self = this
        var last = performance.now()
        var tick = function (now) {
            self._raf = 0
            if (!self.onScreen || !self.isConnected) return
            var dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
            last = now
            var m = self.m, c = self.c, L = self.L
            var reduced = self.reduced()
            var dir = c.direction === "ltr" ? -1 : 1
            var auto = reduced ? 0 : (c.speed / 40) * dir // cards per second
            var paused = m.hovered && c["pause-on-hover"] && self.canHover()
            var target = paused ? 0 : auto
            if (!m.dragging) {
                // With inertia a fling eases back into auto-scroll; without it, it settles quickly
                var rate = c.inertia && !reduced ? 2 : 30
                m.vel += (target - m.vel) * (1 - Math.exp(-dt * rate))
                m.offset += m.vel * dt
            }
            m.offset = ((m.offset % L.M) + L.M) % L.M
            applyTransforms(self.cards, L, m.offset)
            self._raf = requestAnimationFrame(tick)
        }
        this._raf = requestAnimationFrame(tick)
    }

    // ---------- Drag / swipe ----------
    P._bind = function () {
        var self = this
        this.addEventListener("dragstart", function (e) { e.preventDefault() })
        this.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") self.m.hovered = true })
        this.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") self.m.hovered = false })
        this.addEventListener("pointerdown", function (e) {
            if (!self.c.drag) return
            var path = e.composedPath ? e.composedPath() : []
            if (path.indexOf(self.$.button) >= 0) return
            if (e.pointerType === "mouse" && e.button !== 0) return
            var m = self.m
            m.pointerId = e.pointerId
            m.pointerType = e.pointerType
            m.startX = m.lastX = e.clientX
            m.startY = e.clientY
            m.pending = true
            m.dragging = false
            m.samples = [{ t: performance.now(), x: e.clientX }]
        })
        this.addEventListener("pointermove", function (e) {
            var m = self.m
            if (e.pointerId !== m.pointerId) return
            if (m.pending && !m.dragging) {
                var dx = e.clientX - m.startX, dy = e.clientY - m.startY
                // Mostly vertical swipe on touch = let the page scroll
                if (m.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
                    m.pending = false
                    return
                }
                if (Math.abs(dx) > 5) {
                    m.dragging = true
                    m.lastX = e.clientX
                    m.vel = 0
                    try { self.setPointerCapture(e.pointerId) } catch (err) {}
                    self.style.cursor = "grabbing"
                }
            }
            if (!m.dragging) return
            var d = e.clientX - m.lastX
            m.lastX = e.clientX
            m.offset -= d * self.L.dragFactor
            var now = performance.now()
            m.samples.push({ t: now, x: e.clientX })
            while (m.samples.length > 2 && now - m.samples[0].t > 100) m.samples.shift()
        })
        var end = function (e) {
            var m = self.m
            if (e.pointerId !== m.pointerId) return
            if (m.dragging) {
                var s = m.samples, first = s[0], lastS = s[s.length - 1]
                var dt = (lastS.t - first.t) / 1000
                var vx = dt > 0.005 ? (lastS.x - first.x) / dt : 0
                var fling = clamp(-vx * self.L.dragFactor, -15, 15)
                m.vel = self.c.inertia && !self.reduced() ? fling : 0
                try { self.releasePointerCapture(e.pointerId) } catch (err) {}
            }
            m.dragging = false
            m.pending = false
            m.pointerId = -1
            self.style.cursor = self.c.drag && self.canHover() ? "grab" : "default"
        }
        this.addEventListener("pointerup", end)
        this.addEventListener("pointercancel", end)
    }

    customElements.define("curved-gallery", CurvedGallery)
})()
