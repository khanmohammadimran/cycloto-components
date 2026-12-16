/*!
 * Liquid Glass Lens — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A liquid glass cursor: a round glass lens follows the mouse and bends
 * whatever is underneath it. The middle magnifies, the rim wraps the page
 * around its edge with soft rainbow fringes, and the lens stretches when
 * the mouse moves fast. It is purely decorative and never blocks clicks.
 * Chrome and Edge show real refraction; Safari and Firefox show a frosted
 * glass lens instead. Works on any website: Webflow, WordPress, Shopify,
 * Squarespace, Framer or plain HTML. No libraries needed.
 *
 * Place it once, just before </body>. It sits fixed over the whole page.
 *
 * Accessibility: hidden from screen readers (aria-hidden). With "Reduce
 * motion" turned on it follows the mouse directly, without smoothing or
 * stretching. It pauses while the browser tab is in the background.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("liquid-glass-lens")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "size": 140, // px lens diameter (40–400)
        "density": 100, // %, how hard the rim bends the page (0–250)
        "edge-width": 40, // %, share of the lens that curves; small = flat glass with a thin rim (5–90)
        "magnify": 125, // %, how much the middle enlarges (100–220)
        "rainbow": 100, // %, colour split around the rim; 0 = clear glass (0–250)
        "frost": 0, // px blur inside the lens (0–20)
        "shine": 100, // %, rim light, highlight and shadow (0–200)
        "smoothing": 35, // 0 = sticks to the mouse, 100 = floats behind it
        "stretch": 100, // %, squash when the mouse moves fast (0–200)
        "z-index": 9999, // stacking order; keep it above your content
    }
    var STR = {
        "tint": "rgba(255, 255, 255, 0.04)", // any CSS colour washed over the glass
        "dot-color": "#ffffff", // colour of the centre dot
        "touch-mode": "off", // phones and tablets: "off" or "finger" (the lens follows the finger)
    }
    var BOOL = {
        "center-dot": false, // true = a small dot in the middle of the lens
        "hide-cursor": false, // true = hide the normal arrow on the whole page, so only the lens shows
    }

    var PAD = 0.3 // the filtered box reaches this share of the diameter past the lens, so the rim can pull content in
    var MAP = 256 // largest displacement map resolution
    var HOVER_QUERY = "(hover: hover) and (pointer: fine)"
    var MOTION_QUERY = "(prefers-reduced-motion: reduce)"
    var HAS_MQ = typeof window.matchMedia === "function"
    var count = 0

    // Chromium can bend the page with an SVG filter in backdrop-filter; Safari and Firefox cannot.
    function supportsGlass() {
        var ua = navigator.userAgent || ""
        return /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox\//.test(ua)
    }

    // How far the glass shifts content at each distance from the centre (0 = centre, 1 = rim), in px
    function makeShift(R, edge, magnify, density) {
        var flat = 1 - edge
        return function (r) {
            var mag = -r * R * (1 - 1 / magnify) // middle: sample toward the centre (magnify)
            var t = Math.max(0, (r - flat) / Math.max(edge, 0.01))
            var warp = (density * 0.11 * t * t * Math.max(edge, 0.01)) / Math.max(1.015 - r, 0.02) // rim: wrap round the edge
            return mag + Math.min(warp, PAD * 2 * 0.95) * R
        }
    }

    function geometry(size, edge, magnify, density) {
        var shift = makeShift(size / 2, edge, magnify, density)
        var max = 1
        for (var i = 0; i <= 200; i++) max = Math.max(max, Math.abs(shift(i / 200)))
        return { box: size * (1 + 2 * PAD), scale: max * 2 }
    }

    // Finished maps, kept by their settings so the same lens is never drawn twice
    var cache = new Map()
    var CACHE_LIMIT = 12

    // Displacement map image: red = sideways shift, green = up/down shift (0.5 = none).
    // Returns "" if the browser can't make it; the lens then falls back to frosted glass.
    function mapImage(size, edge, magnify, density) {
        var key = [size, edge, magnify, density].map(function (n) { return n.toFixed(3) }).join("|")
        if (cache.has(key)) return cache.get(key)
        var url = ""
        try {
            var g = geometry(size, edge, magnify, density)
            var R = size / 2
            var shift = makeShift(R, edge, magnify, density)
            var res = size <= 120 ? 128 : MAP
            var c = document.createElement("canvas")
            c.width = c.height = res
            var ctx = c.getContext("2d")
            if (ctx) {
                var img = ctx.createImageData(res, res)
                var d = img.data
                for (var y = 0; y < res; y++) {
                    for (var x = 0; x < res; x++) {
                        var px = ((x + 0.5) / res - 0.5) * g.box
                        var py = ((y + 0.5) / res - 0.5) * g.box
                        var len = Math.hypot(px, py)
                        var r = len / R
                        var dx = 0, dy = 0
                        if (r < 1 && len > 0) {
                            var s = shift(r)
                            dx = (px / len) * s
                            dy = (py / len) * s
                        }
                        var i = (y * res + x) * 4
                        d[i] = Math.round(Math.max(0, Math.min(1, 0.5 + dx / g.scale)) * 255)
                        d[i + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + dy / g.scale)) * 255)
                        d[i + 2] = 128
                        d[i + 3] = 255
                    }
                }
                ctx.putImageData(img, 0, 0)
                url = c.toDataURL("image/png")
                if (url.indexOf("data:image/png") !== 0) url = ""
            }
        } catch (e) {
            url = ""
        }
        cache.set(key, url)
        if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value)
        return url
    }

    var CSS =
        ":host{position:fixed;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;display:block}" +
        ":host([hidden]){display:none}" +
        ".lens{position:absolute;left:0;top:0;opacity:0;will-change:transform;transition:opacity .25s ease;pointer-events:none}" +
        ".lens>div{position:absolute;pointer-events:none}" +
        ".glass{inset:0}" +
        ".rim,.rainbow,.dot{border-radius:50%}" +
        ".dot{left:50%;top:50%}"

    // ---------- The element ----------
    class LiquidGlassLens extends HTMLElement {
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
            c.size = Math.min(400, Math.max(40, c.size))
            this.c = c
        }

        connectedCallback() {
            if (!this._root) {
                count += 1
                this.fid = "cy-liquid-glass-" + count
                this.setAttribute("aria-hidden", "true")
                this.setAttribute("role", "presentation")
                this._root = this.attachShadow({ mode: "open" })
                this.glassOk = supportsGlass()
            }
            this.readConfig()
            this.render()
            var self = this
            this._onDevice = function () {
                self.start()
            }
            this._onTab = function () {
                self.start()
            }
            this.mqs = HAS_MQ ? [window.matchMedia(HOVER_QUERY), window.matchMedia(MOTION_QUERY)] : []
            this.mqs.forEach(function (mq) {
                if (mq.addEventListener) mq.addEventListener("change", self._onDevice)
            })
            document.addEventListener("visibilitychange", this._onTab)
            this.start()
        }

        disconnectedCallback() {
            this.stop()
            this.setHideCursor(false)
            clearTimeout(this._mapTimer)
            var self = this
            ;(this.mqs || []).forEach(function (mq) {
                if (mq.removeEventListener) mq.removeEventListener("change", self._onDevice)
            })
            document.removeEventListener("visibilitychange", this._onTab)
        }

        attributeChangedCallback() {
            if (!this._root || !this.isConnected) return
            this.readConfig()
            this.render()
            this.start()
        }

        // Draw the lens layers from the settings
        render() {
            var c = this.c
            var size = c.size
            this.edge = Math.min(0.9, Math.max(0.05, c["edge-width"] / 100))
            this.mag = Math.max(1, c.magnify / 100)
            this.k = Math.max(0, c.density) / 100
            this.geo = geometry(size, this.edge, this.mag, this.k)
            var box = this.geo.box
            var sh = Math.max(0, c.shine) / 100
            var inner = (1 / (1 + 2 * PAD)) * 100
            var lensMask = "radial-gradient(circle closest-side, black " + (inner - 0.4) + "%, transparent " + inner + "%)"
            var ringMask = "radial-gradient(circle closest-side, transparent 91%, black 97%, transparent 100%)"
            var inset = PAD * size
            var dot = Math.max(4, size * 0.05)
            var rb = Math.max(0, c.rainbow)

            this.style.zIndex = String(c["z-index"])
            this._root.innerHTML =
                "<style>" + CSS + "</style>" +
                '<svg width="0" height="0" style="position:absolute" aria-hidden="true"></svg>' +
                '<div class="lens" part="lens" style="width:' + box + "px;height:" + box + 'px">' +
                '<div class="glass" style="background:' + c.tint + ";-webkit-mask-image:" + lensMask + ";mask-image:" + lensMask + '"></div>' +
                '<div class="rim" style="inset:' + inset + "px;box-shadow:" +
                "inset 0 0 0 1px rgba(255,255,255," + 0.35 * sh + ")," +
                "inset " + size * 0.02 + "px " + size * 0.03 + "px " + size * 0.05 + "px rgba(255,255,255," + 0.28 * sh + ")," +
                "inset " + -size * 0.03 + "px " + -size * 0.04 + "px " + size * 0.08 + "px rgba(0,0,0," + 0.22 * sh + ")," +
                "0 " + size * 0.06 + "px " + size * 0.18 + "px rgba(0,0,0," + 0.18 * sh + ");" +
                "background:radial-gradient(ellipse 45% 30% at 32% 18%, rgba(255,255,255," + 0.32 * sh + "), transparent 70%)" +
                '"></div>' +
                (rb > 0
                    ? '<div class="rainbow" style="inset:' + (inset - 1) + "px;opacity:" + Math.min(1, 0.45 * (rb / 100)) * Math.min(1, sh + 0.3) +
                      ";background:conic-gradient(from 120deg, rgba(255,90,60,.9), rgba(255,210,60,.9), rgba(80,255,160,.8), rgba(60,170,255,.9), rgba(160,80,255,.9), transparent 70%, rgba(255,90,60,.9));" +
                      "-webkit-mask-image:" + ringMask + ";mask-image:" + ringMask + '"></div>'
                    : "") +
                (c["center-dot"]
                    ? '<div class="dot" style="width:' + dot + "px;height:" + dot + "px;margin:" + -dot / 2 + "px 0 0 " + -dot / 2 + "px;background:" + c["dot-color"] + '"></div>'
                    : "") +
                "</div>"
            this.svg = this._root.querySelector("svg")
            this.lens = this._root.querySelector(".lens")
            this.glass = this._root.querySelector(".glass")
            this.mapUrl = ""
            this.applyGlass()
            // Make the glass map just after the first paint (and once settings stop changing)
            var self = this
            clearTimeout(this._mapTimer)
            if (this.glassOk) {
                this._mapTimer = setTimeout(function () {
                    self.mapUrl = mapImage(size, self.edge, self.mag, self.k)
                    self.applyGlass()
                }, 60)
            }
        }

        // Real refraction when the map is ready (Chrome/Edge), frosted glass otherwise
        applyGlass() {
            var c = this.c
            var frost = Math.max(0, c.frost)
            var bf
            if (this.mapUrl) {
                var box = this.geo.box
                var scale = this.geo.scale
                var disp = (Math.max(0, c.rainbow) / 100) * 0.08
                var dm = function (s, out) {
                    return '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + s + '" xChannelSelector="R" yChannelSelector="G" result="' + out + '"/>'
                }
                // One shift per colour: red bends least, blue most, which splits light into a rainbow at the rim
                this.svg.innerHTML =
                    '<filter id="' + this.fid + '" x="0" y="0" width="' + box + '" height="' + box + '" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">' +
                    '<feImage href="' + this.mapUrl + '" x="0" y="0" width="' + box + '" height="' + box + '" preserveAspectRatio="none" result="map"/>' +
                    dm(scale * (1 - disp), "dr") + dm(scale, "dg") + dm(scale * (1 + disp), "db") +
                    '<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
                    '<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
                    '<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
                    '<feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg"/>' +
                    '<feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>' +
                    "</filter>"
                bf = "url(#" + this.fid + ")" + (frost > 0 ? " blur(" + frost + "px)" : "") + " saturate(1.15)"
            } else {
                this.svg.innerHTML = ""
                bf = "blur(" + Math.max(4, frost) + "px) saturate(1.5) brightness(1.08)"
            }
            this.glass.style.backdropFilter = bf
            this.glass.style.webkitBackdropFilter = bf
        }

        // Optional: hide the normal arrow on the whole page while the lens is active
        setHideCursor(on) {
            if (on && !this._hideStyle) {
                this._hideStyle = document.createElement("style")
                this._hideStyle.textContent = "html." + this.fid + ",html." + this.fid + " *{cursor:none!important}"
                document.head.appendChild(this._hideStyle)
                document.documentElement.classList.add(this.fid)
            } else if (!on && this._hideStyle) {
                document.documentElement.classList.remove(this.fid)
                this._hideStyle.remove()
                this._hideStyle = null
            }
        }

        stop() {
            var st = this.st
            if (!st) return
            if (st.raf) cancelAnimationFrame(st.raf)
            clearTimeout(st.touchTimer)
            window.removeEventListener("pointermove", st.onMove)
            window.removeEventListener("pointerdown", st.onDown)
            window.removeEventListener("pointerup", st.onUp)
            window.removeEventListener("pointerout", st.onOut)
            if (this.lens) this.lens.style.opacity = "0"
            this.st = null
        }

        // Follow the pointer (only with a mouse, or a finger when touch-mode="finger", and only while the tab is showing)
        start() {
            this.stop()
            var c = this.c
            var mouse = HAS_MQ ? window.matchMedia(HOVER_QUERY).matches : true
            var active = (mouse || c["touch-mode"] === "finger") && document.visibilityState !== "hidden"
            this.setHideCursor(active && mouse && c["hide-cursor"])
            if (!active) return
            var self = this
            var lens = this.lens
            var box = this.geo.box
            var st = (this.st = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, scale: 0, tScale: 0, sx: 1, angle: 0, down: false, seen: false, raf: 0, last: 0, touchTimer: 0 })

            var place = function () {
                var s = st.scale
                lens.style.transform =
                    "translate3d(" + (st.x - box / 2) + "px," + (st.y - box / 2) + "px,0) rotate(" + st.angle + "rad) scale(" +
                    s * st.sx + "," + s / Math.sqrt(st.sx) + ") rotate(" + -st.angle + "rad)"
                lens.style.opacity = s > 0.01 ? "1" : "0"
            }
            var tick = function (now) {
                st.raf = 0
                var cfg = self.c
                var reduced = HAS_MQ && window.matchMedia(MOTION_QUERY).matches
                var dt = Math.min(0.05, Math.max(0.001, (now - (st.last || now)) / 1000))
                st.last = now
                var follow = reduced ? 1 : 1 - Math.exp(-dt * (60 - 0.55 * Math.max(0, Math.min(100, cfg.smoothing))))
                var px = st.x, py = st.y
                st.x += (st.tx - st.x) * follow
                st.y += (st.ty - st.y) * follow
                st.vx += ((st.x - px) / dt - st.vx) * 0.3
                st.vy += ((st.y - py) / dt - st.vy) * 0.3
                var speed = Math.hypot(st.vx, st.vy)
                var k = reduced ? 0 : (Math.max(0, cfg.stretch) / 100) * Math.min(speed / 2500, 0.35)
                st.sx += (1 + k - st.sx) * 0.35
                if (speed > 30) st.angle = Math.atan2(st.vy, st.vx)
                st.tScale = !st.seen ? 0 : st.down ? 0.88 : 1
                st.scale += (st.tScale - st.scale) * (reduced ? 1 : 1 - Math.exp(-dt * 14))
                place()
                var moving = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) > 0.3 || Math.abs(st.tScale - st.scale) > 0.002 || Math.abs(st.sx - 1) > 0.002
                if (moving) st.raf = requestAnimationFrame(tick)
            }
            var kick = function () {
                if (st.raf) return
                st.last = performance.now()
                st.raf = requestAnimationFrame(tick)
            }
            st.onMove = function (e) {
                if (e.pointerType === "touch" && self.c["touch-mode"] !== "finger") return
                st.tx = e.clientX
                st.ty = e.clientY
                if (!st.seen) {
                    st.x = st.tx
                    st.y = st.ty
                    st.seen = true
                }
                if (e.pointerType === "touch") {
                    clearTimeout(st.touchTimer)
                    st.touchTimer = setTimeout(function () {
                        st.seen = false
                        kick()
                    }, 900)
                }
                kick()
            }
            st.onDown = function () {
                st.down = true
                kick()
            }
            st.onUp = function () {
                st.down = false
                kick()
            }
            st.onOut = function (e) {
                if (e.relatedTarget) return // still inside the page
                st.seen = false
                kick()
            }
            window.addEventListener("pointermove", st.onMove, { passive: true })
            window.addEventListener("pointerdown", st.onDown, { passive: true })
            window.addEventListener("pointerup", st.onUp, { passive: true })
            window.addEventListener("pointerout", st.onOut, { passive: true })
            place()
        }
    }

    customElements.define("liquid-glass-lens", LiquidGlassLens)
})()
