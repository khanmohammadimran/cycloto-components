/*!
 * Dot Matrix Ripple Text — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * Big headline text drawn as a grid of tiny dots. Move the mouse over it
 * and the dots are pushed out of the way, opening a hole that follows the
 * cursor. The pushed dots light up in shifting colors and stretch into
 * short streaks, then spring back into place when the cursor moves on.
 * Put your headline inside the tag (each new line in the code is a new
 * line of text). The real words stay on the page for screen readers and
 * search engines. On touch screens the effect follows the finger and can
 * glide on its own. Pauses off screen and respects reduced motion.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("dot-matrix-ripple-text")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "font-size": 120, // px text size when sizing is "fixed" (fit mode works it out itself)
        "font-weight": 700, // font weight of the letters
        "line-height": 1, // line height as a multiple of the font size
        "density": 22, // dots per letter height
        "dot-size": 55, // %, size of each dot inside its grid cell
        "radius": 150, // px size of the area around the cursor that pushes dots
        "hole": 70, // %, how far the dots are pushed (the size of the hole)
        "streaks": 60, // %, how long the colored streaks are while dots move
        "smoothness": 50, // %, how softly the hole follows the cursor
        "bounce": 35, // %, how much the dots wobble when they spring back
        "color-speed": 1, // how fast the colors shift (0 = still)
        "phone-scale": 60, // %, effect size (and fixed font size) on screens under 810px
    }
    var STR = {
        "sizing": "fit", // fit (text fills the width) or fixed (uses font-size and wraps)
        "align": "center", // left, center or right
        "font-family": "inherit", // any font family, e.g. Anton (inherit = the page font)
        "letter-spacing": "-0.01em",
        "dot-color": "rgba(255, 255, 255, 0.22)", // color of the resting dots
        "background": "transparent",
        "dot-shape": "square", // square or round
        "color-mode": "rainbow", // rainbow or custom
        "colors": "#7CFF6B, #2FD4FF, #8A5CFF, #FF4FD8", // custom colors, comma separated
        "touch": "auto", // auto (glides on its own + finger), finger or off
    }
    var BOOL = {
        "uppercase": true, // show the text in capitals
        "line-breaks": false, // fixed mode: also break where the code has a new line
    }

    var DEFAULT_TEXT = "MOTION IS\nTHE MESSAGE.\nEVERY DOT\nREACTS."
    var FALLBACK_FAMILY = "Inter, system-ui, -apple-system, Helvetica, Arial, sans-serif"

    var CSS =
        // overflow-x: clip stops the dot canvas (it reaches past the text so pushed dots
        // can fly out) from making the page scroll sideways; dots can still fly up and down.
        ":host{display:block;position:relative;width:100%;overflow-x:clip}" +
        ":host([hidden]){display:none}" +
        ".box{position:relative;width:100%}" +
        "canvas{position:absolute;left:0;top:0;display:block;pointer-events:none}" +
        ".sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}"

    var clamp = function (v, a, b) {
        return v < a ? a : v > b ? b : v
    }

    // ---------- Colors ----------
    var colorCtx = null
    var colorCache = new Map()
    function parseColor(c, fallback) {
        var key = String(c || "").trim()
        if (!key) return fallback
        var hit = colorCache.get(key)
        if (hit) return hit
        if (!colorCtx) {
            var cv = document.createElement("canvas")
            cv.width = cv.height = 1
            colorCtx = cv.getContext("2d", { willReadFrequently: true })
        }
        if (!colorCtx) return fallback
        colorCtx.clearRect(0, 0, 1, 1)
        colorCtx.fillStyle = "#000"
        colorCtx.fillStyle = key
        colorCtx.fillRect(0, 0, 1, 1)
        var d = colorCtx.getImageData(0, 0, 1, 1).data
        var out = [d[0], d[1], d[2], d[3] / 255]
        colorCache.set(key, out)
        return out
    }
    function hslToRgb(h, s, l) {
        h = ((h % 360) + 360) % 360
        var c = (1 - Math.abs(2 * l - 1)) * s
        var x = c * (1 - Math.abs(((h / 60) % 2) - 1))
        var m = l - c / 2
        var r = 0, g = 0, b = 0
        if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c } else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c } else if (h < 300) { r = x; b = c } else { r = c; b = x }
        return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
    }
    // "-0.02em", "2px", 2 → px at a given font size
    function letterSpacingPx(v, fs) {
        var s = String(v || "").trim()
        var n = parseFloat(s)
        if (!isFinite(n)) return 0
        return /em$/.test(s) ? n * fs : n
    }

    // ---------- Text → dots ----------
    function buildLayout(width, o, isPhone) {
        if (width < 10) return null
        var raw = String(o.text || "").replace(/\r/g, "")
        if (o.uppercase) raw = raw.toUpperCase()
        var paragraphs = raw.split("\n")
        var phone = isPhone ? clamp(o.phoneScale, 10, 200) / 100 : 1
        var fontAt = function (size) {
            return "normal " + o.weight + " " + size + "px " + o.family
        }
        var meas = document.createElement("canvas").getContext("2d")
        if (!meas) return null
        var setFont = function (size) {
            meas.font = fontAt(size)
            if ("letterSpacing" in meas) meas.letterSpacing = letterSpacingPx(o.spacing, size) + "px"
        }
        var measure = function (s) {
            return meas.measureText(s).width
        }

        var fs, lines, i
        if (o.sizing !== "fixed") {
            // Keep the line breaks as typed; scale so the widest line fills the width.
            lines = paragraphs
            setFont(100)
            var widest = 1
            for (i = 0; i < lines.length; i++) widest = Math.max(widest, measure(lines[i]))
            fs = (100 * width) / widest
        } else {
            // Fixed font size; words flow to fill each line like a normal text box.
            if (!o.lineBreaks) paragraphs = [raw.replace(/\s*\n+\s*/g, " ").trim()]
            fs = o.fontSize * phone
            setFont(fs)
            // A single word wider than the box shrinks the font to fit.
            var longest = 1
            paragraphs.forEach(function (p) {
                p.split(/\s+/).forEach(function (w) {
                    longest = Math.max(longest, measure(w))
                })
            })
            if (longest > width) {
                fs *= width / longest
                setFont(fs)
            }
            lines = []
            paragraphs.forEach(function (p) {
                var words = p.split(/\s+/).filter(Boolean)
                if (!words.length) return lines.push("")
                var cur = words[0]
                for (var k = 1; k < words.length; k++) {
                    var t = cur + " " + words[k]
                    if (measure(t) <= width) cur = t
                    else {
                        lines.push(cur)
                        cur = words[k]
                    }
                }
                lines.push(cur)
            })
        }
        fs = Math.max(4, fs)
        var lh = fs * (o.lineHeight > 0 ? o.lineHeight : 1)
        var h = Math.max(1, Math.ceil(lines.length * lh))
        var radius = Math.max(8, o.radius * phone)
        var m = Math.ceil(radius * 1.1)

        // Dot spacing comes from the font size so the look is the same at any width.
        var step = Math.max(2.5, fs / clamp(o.density, 4, 60))
        var pad = Math.ceil(fs * 0.35)
        var ow = Math.ceil(width + pad * 2)
        var oh = Math.ceil(h + pad * 2)
        // Keep the dot count sane on huge screens.
        while ((ow * oh) / (step * step) > 220000) step *= 1.25

        // Draw the text once, then sample its pixels on the grid.
        var off = document.createElement("canvas")
        var sc = Math.min(1, 4000 / Math.max(ow, oh))
        off.width = Math.max(1, Math.ceil(ow * sc))
        off.height = Math.max(1, Math.ceil(oh * sc))
        var octx = off.getContext("2d", { willReadFrequently: true })
        if (!octx) return null
        octx.scale(sc, sc)
        octx.font = fontAt(fs)
        if ("letterSpacing" in octx) octx.letterSpacing = letterSpacingPx(o.spacing, fs) + "px"
        octx.fillStyle = "#fff"
        octx.textBaseline = "alphabetic"
        var cap = octx.measureText("H").actualBoundingBoxAscent || fs * 0.7
        for (i = 0; i < lines.length; i++) {
            var lw = octx.measureText(lines[i]).width
            var x = pad
            if (o.align === "center") x = pad + (width - lw) / 2
            else if (o.align === "right") x = pad + width - lw
            // Centre the capital letters inside each line box.
            octx.fillText(lines[i], x, pad + i * lh + lh / 2 + cap / 2)
        }
        var img = octx.getImageData(0, 0, off.width, off.height).data

        var pts = []
        var x0 = ((width % step) + step) / 2 - step / 2
        var y0 = ((h % step) + step) / 2 - step / 2
        var startX = x0 - Math.ceil(pad / step) * step
        var startY = y0 - Math.ceil(pad / step) * step
        for (var y = startY; y < h + pad; y += step) {
            var py = Math.floor((y + pad) * sc)
            if (py < 0 || py >= off.height) continue
            for (var xx = startX; xx < width + pad; xx += step) {
                var px = Math.floor((xx + pad) * sc)
                if (px < 0 || px >= off.width) continue
                if (img[(py * off.width + px) * 4 + 3] > 110) pts.push(xx, y)
            }
        }
        return {
            w: width,
            h: h,
            m: m,
            step: step,
            dot: Math.max(0.6, (step * clamp(o.dotSize, 5, 100)) / 100),
            radius: radius,
            n: pts.length / 2,
            rest: new Float32Array(pts),
        }
    }

    // ---------- The element ----------
    class DotMatrixRippleText extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        constructor() {
            super()
            var root = this.attachShadow({ mode: "open" })
            root.innerHTML = "<style>" + CSS + '</style><div class="box" part="box"><canvas aria-hidden="true"></canvas><div class="sr"><slot></slot></div></div>'
            this._box = root.querySelector(".box")
            this._cv = root.querySelector("canvas")
            this._ctx = this._cv.getContext("2d")
            this._L = null
            this._off = null
            this._vel = null
            this._cache = null
            this._dpr = 1
            this._raf = 0
            this._last = 0
            this._visible = true
            this._active = false
            this._presence = 0
            this._tx = this._ty = this._cx = this._cy = 0
            this._clientX = this._clientY = -1e5
            this._hasPointer = false
            this._lastTouch = -1e9
            this._settled = true
            this._t0 = performance.now()
            this._tmp = [0, 0, 0]
            this._step = this._step.bind(this)
            this._onMove = this._onMove.bind(this)
            this._onLeave = this._onLeave.bind(this)
            this._onScroll = this._onScroll.bind(this)
            this._onTouch = this._onTouch.bind(this)
            this._onTouchEnd = this._onTouchEnd.bind(this)
            this._onReduce = this._onReduce.bind(this)
            this._wake = this._wake.bind(this)
            this._queue = this._queue.bind(this)
        }

        _num(name) {
            var v = parseFloat(this.getAttribute(name))
            return isFinite(v) ? v : NUM[name]
        }
        _str(name) {
            var v = this.getAttribute(name)
            return v === null || v === "" ? STR[name] : v.trim()
        }
        _bool(name) {
            if (!this.hasAttribute(name)) return BOOL[name]
            var v = String(this.getAttribute(name)).trim().toLowerCase()
            return v !== "false" && v !== "0" && v !== "no" && v !== "off"
        }

        // Read every setting once per rebuild.
        _read() {
            var fam = this._str("font-family")
            if (fam === "inherit") fam = getComputedStyle(this).fontFamily || ""
            var text = (this.textContent || "")
                .replace(/\r/g, "")
                .split("\n")
                .map(function (l) {
                    return l.replace(/\s+/g, " ").trim()
                })
                .join("\n")
                // drop the empty lines the code indentation adds at the start and end
                .replace(/^\n+|\n+$/g, "")
            var colors = this._str("colors")
                .split(/,(?![^(]*\))/)
                .map(function (c) {
                    return c.trim()
                })
                .filter(Boolean)
            this._o = {
                text: text || DEFAULT_TEXT,
                family: (fam ? fam + ", " : "") + FALLBACK_FAMILY,
                weight: this._num("font-weight"),
                fontSize: this._num("font-size"),
                lineHeight: this._num("line-height"),
                spacing: this._str("letter-spacing"),
                uppercase: this._bool("uppercase"),
                lineBreaks: this._bool("line-breaks"),
                sizing: this._str("sizing"),
                align: this._str("align"),
                density: this._num("density"),
                dotSize: this._num("dot-size"),
                radius: this._num("radius"),
                phoneScale: this._num("phone-scale"),
                hole: clamp(this._num("hole"), 0, 100) / 100,
                streaks: clamp(this._num("streaks"), 0, 100) / 100,
                smoothness: clamp(this._num("smoothness"), 0, 100) / 100,
                bounce: clamp(this._num("bounce"), 0, 100) / 100,
                colorSpeed: this._num("color-speed"),
                dotColor: this._str("dot-color"),
                round: this._str("dot-shape") === "round",
                custom: this._str("color-mode") === "custom",
                colors: (colors.length ? colors : STR.colors.split(",")).map(function (c) {
                    return parseColor(c, [255, 255, 255, 1])
                }),
                touch: this._str("touch"),
            }
            this._box.style.background = this._str("background")
        }

        connectedCallback() {
            var self = this
            this._reduceQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
            this._hoverQ = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null
            this._width = 0
            if (typeof ResizeObserver !== "undefined") {
                this._ro = new ResizeObserver(function () {
                    var w = Math.round(self.clientWidth)
                    if (w !== self._width) {
                        self._width = w
                        self._queue()
                    }
                })
                this._ro.observe(this)
            }
            if (typeof IntersectionObserver !== "undefined") {
                this._io = new IntersectionObserver(function (entries) {
                    self._visible = entries.some(function (x) {
                        return x.isIntersecting
                    })
                    if (self._visible) self._wake()
                    else if (self._raf) {
                        cancelAnimationFrame(self._raf)
                        self._raf = 0
                        self._last = 0
                    }
                })
                this._io.observe(this)
            }
            // Rebuild when the text inside the tag changes.
            this._mo = new MutationObserver(this._queue)
            this._mo.observe(this, { childList: true, characterData: true, subtree: true })
            // Rebuild once the font has loaded.
            if (document.fonts) {
                document.fonts.ready.then(this._queue, this._queue)
                document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", this._queue)
            }
            window.addEventListener("pointermove", this._onMove, { passive: true })
            document.addEventListener("mouseout", this._onLeave)
            window.addEventListener("scroll", this._onScroll, { passive: true, capture: true })
            window.addEventListener("touchstart", this._onTouch, { passive: true })
            window.addEventListener("touchmove", this._onTouch, { passive: true })
            window.addEventListener("touchend", this._onTouchEnd, { passive: true })
            window.addEventListener("touchcancel", this._onTouchEnd, { passive: true })
            window.addEventListener("resize", this._queue, { passive: true })
            this._reduceQ && this._reduceQ.addEventListener && this._reduceQ.addEventListener("change", this._onReduce)
            this._hoverQ && this._hoverQ.addEventListener && this._hoverQ.addEventListener("change", this._wake)
            this._width = Math.round(this.clientWidth)
            this._rebuild()
        }

        disconnectedCallback() {
            if (this._raf) cancelAnimationFrame(this._raf)
            if (this._qraf) cancelAnimationFrame(this._qraf)
            this._raf = this._qraf = 0
            this._ro && this._ro.disconnect()
            this._io && this._io.disconnect()
            this._mo && this._mo.disconnect()
            if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", this._queue)
            window.removeEventListener("pointermove", this._onMove)
            document.removeEventListener("mouseout", this._onLeave)
            window.removeEventListener("scroll", this._onScroll, { capture: true })
            window.removeEventListener("touchstart", this._onTouch)
            window.removeEventListener("touchmove", this._onTouch)
            window.removeEventListener("touchend", this._onTouchEnd)
            window.removeEventListener("touchcancel", this._onTouchEnd)
            window.removeEventListener("resize", this._queue)
            this._reduceQ && this._reduceQ.removeEventListener && this._reduceQ.removeEventListener("change", this._onReduce)
            this._hoverQ && this._hoverQ.removeEventListener && this._hoverQ.removeEventListener("change", this._wake)
        }

        attributeChangedCallback() {
            if (this.isConnected) this._queue()
        }

        // Batch rebuilds to one per frame.
        _queue() {
            var self = this
            if (this._qraf || !this.isConnected) return
            this._qraf = requestAnimationFrame(function () {
                self._qraf = 0
                self._rebuild()
            })
        }

        _rebuild() {
            this._read()
            var o = this._o
            var L = buildLayout(this._width || Math.round(this.clientWidth), o, window.innerWidth < 810)
            this._L = L
            if (!L) return
            this._box.style.height = L.h + "px"
            this._off = new Float32Array(L.n * 2)
            this._vel = new Float32Array(L.n * 2)
            var dpr = Math.min(2, window.devicePixelRatio || 1)
            this._dpr = dpr
            var cw = L.w + L.m * 2
            var ch = L.h + L.m * 2
            var cv = this._cv
            cv.width = Math.ceil(cw * dpr)
            cv.height = Math.ceil(ch * dpr)
            cv.style.width = cw + "px"
            cv.style.height = ch + "px"
            cv.style.left = -L.m + "px"
            cv.style.top = -L.m + "px"
            // Draw the resting dots once; each frame only redraws moving dots.
            var cache = this._cache || document.createElement("canvas")
            cache.width = cv.width
            cache.height = cv.height
            var c = cache.getContext("2d")
            if (c) {
                c.setTransform(dpr, 0, 0, dpr, L.m * dpr, L.m * dpr)
                c.clearRect(-L.m, -L.m, cw, ch)
                c.fillStyle = o.dotColor
                var s = L.dot
                var r = s / 2
                c.beginPath()
                for (var i = 0; i < L.n; i++) {
                    var x = L.rest[i * 2], y = L.rest[i * 2 + 1]
                    if (o.round) {
                        c.moveTo(x + r, y)
                        c.arc(x, y, r, 0, Math.PI * 2)
                    } else c.rect(x - r, y - r, s, s)
                }
                c.fill()
            }
            this._cache = cache
            this._settled = true
            this._draw()
            this._wake()
        }

        // ---------- Input ----------
        _reduced() {
            return !!(this._reduceQ && this._reduceQ.matches)
        }
        _autoOn() {
            return !this._reduced() && !(this._hoverQ && this._hoverQ.matches) && this._o && this._o.touch === "auto"
        }
        // Convert a screen point to text-block coordinates and check it is close enough.
        _aim(x, y) {
            var L = this._L
            if (!L) return
            var r = this._box.getBoundingClientRect()
            this._tx = x - r.left
            this._ty = y - r.top
            var pad = L.radius * 0.5
            var inside = this._tx > -pad && this._tx < L.w + pad && this._ty > -pad && this._ty < L.h + pad
            if (inside && !this._active && this._presence < 0.05) {
                this._cx = this._tx
                this._cy = this._ty
            }
            this._active = inside
        }
        _onMove(ev) {
            if (ev.pointerType === "touch") return
            this._hasPointer = true
            this._clientX = ev.clientX
            this._clientY = ev.clientY
            if (this._reduced()) return
            this._aim(ev.clientX, ev.clientY)
            this._wake()
        }
        _onLeave(ev) {
            if (!ev.relatedTarget) {
                this._hasPointer = false
                this._active = false
                this._wake()
            }
        }
        _onScroll() {
            if (this._hasPointer && !this._reduced()) {
                this._aim(this._clientX, this._clientY)
                this._wake()
            }
        }
        _onTouch(ev) {
            if (!this._o || this._o.touch === "off" || this._reduced()) return
            var t = ev.touches[0]
            if (!t) return
            this._lastTouch = performance.now()
            this._aim(t.clientX, t.clientY)
            this._wake()
        }
        _onTouchEnd() {
            this._lastTouch = performance.now()
            this._active = false
            this._wake()
        }
        _onReduce() {
            if (this._reduced()) {
                this._active = false
                this._presence = 0
                this._off && this._off.fill(0)
                this._vel && this._vel.fill(0)
                this._settled = true
                this._draw()
            } else this._wake()
        }

        // ---------- Drawing ----------
        _colorAt(u, out) {
            var o = this._o
            if (o.custom) {
                var list = o.colors
                var n = list.length
                var f = ((((u % 1) + 1) % 1) * n)
                var i = Math.floor(f)
                var k = f - i
                var a = list[i % n], b = list[(i + 1) % n]
                out[0] = a[0] + (b[0] - a[0]) * k
                out[1] = a[1] + (b[1] - a[1]) * k
                out[2] = a[2] + (b[2] - a[2]) * k
            } else {
                var c = hslToRgb(u * 360, 0.88, 0.6)
                out[0] = c[0]
                out[1] = c[1]
                out[2] = c[2]
            }
        }

        _draw() {
            var L = this._L, cache = this._cache, ctx = this._ctx, cv = this._cv
            if (!ctx) return
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.clearRect(0, 0, cv.width, cv.height)
            if (!L || !cache) return
            ctx.drawImage(cache, 0, 0)
            var off = this._off, vel = this._vel
            if (!off || !vel || this._settled) return
            var o = this._o
            var dpr = this._dpr
            ctx.setTransform(dpr, 0, 0, dpr, L.m * dpr, L.m * dpr)
            var s = L.dot
            var half = L.step / 2
            var rest = L.rest
            var R0 = L.radius
            var i, ox, oy
            // 1) clear the resting copy of every moving dot
            for (i = 0; i < L.n; i++) {
                ox = off[i * 2]
                oy = off[i * 2 + 1]
                if (ox * ox + oy * oy > 0.12) ctx.clearRect(rest[i * 2] - half, rest[i * 2 + 1] - half, L.step, L.step)
            }
            // 2) draw moving dots as colored streaks
            var base = parseColor(o.dotColor, [255, 255, 255, 0.22])
            var time = (performance.now() - this._t0) / 1000
            var round = o.round
            var tmp = this._tmp
            var cx = this._cx, cy = this._cy
            ctx.lineWidth = s
            ctx.lineCap = round ? "round" : "butt"
            var maxLen = L.step * 12
            for (i = 0; i < L.n; i++) {
                ox = off[i * 2]
                oy = off[i * 2 + 1]
                var m2 = ox * ox + oy * oy
                if (m2 <= 0.12) continue
                var m = Math.sqrt(m2)
                var rx = rest[i * 2], ry = rest[i * 2 + 1]
                var x = rx + ox, y = ry + oy
                // color strength grows with how far the dot was pushed
                var a = clamp(m / (R0 * 0.05), 0, 1)
                this._colorAt(time * o.colorSpeed * 0.18 + ((ry - cy) / R0) * 0.28 + ((rx - cx) / R0) * 0.06, tmp)
                var col =
                    "rgba(" +
                    ((base[0] + (tmp[0] - base[0]) * a) | 0) + "," +
                    ((base[1] + (tmp[1] - base[1]) * a) | 0) + "," +
                    ((base[2] + (tmp[2] - base[2]) * a) | 0) + "," +
                    (base[3] + (1 - base[3]) * a).toFixed(3) + ")"
                // the streak points back toward the dot's resting place
                var vx = vel[i * 2], vy = vel[i * 2 + 1]
                var len = Math.min(maxLen, o.streaks * (m * 0.95 + Math.sqrt(vx * vx + vy * vy) * 0.03))
                if (len < 0.6) {
                    ctx.fillStyle = col
                    if (round) {
                        ctx.beginPath()
                        ctx.arc(x, y, s / 2, 0, Math.PI * 2)
                        ctx.fill()
                    } else ctx.fillRect(x - s / 2, y - s / 2, s, s)
                } else {
                    var ux = ox / m, uy = oy / m
                    ctx.strokeStyle = col
                    ctx.beginPath()
                    ctx.moveTo(x + (round ? 0 : ux * s * 0.5), y + (round ? 0 : uy * s * 0.5))
                    ctx.lineTo(x - ux * len, y - uy * len)
                    ctx.stroke()
                }
            }
        }

        // ---------- Spring physics ----------
        _step(now) {
            this._raf = 0
            var L = this._L, off = this._off, vel = this._vel, o = this._o
            if (!L || !off || !vel) return
            var dt = this._last ? (now - this._last) / 1000 : 1 / 60
            this._last = now
            dt = clamp(dt, 0.001, 1 / 30)

            // Touch screens with no finger down: glide along a path on its own.
            if (this._autoOn() && now - this._lastTouch > 1800) {
                var t = (now - this._t0) / 1000
                this._tx = L.w * (0.5 + 0.4 * Math.sin(t * 0.55))
                this._ty = L.h * (0.5 + 0.38 * Math.sin(t * 0.83 + 1.2))
                if (!this._active && this._presence < 0.05) {
                    this._cx = this._tx
                    this._cy = this._ty
                }
                this._active = true
            }

            // Smooth cursor follow and hole fade in / out.
            var follow = 1 - Math.exp(-dt * (4 + (1 - o.smoothness) * 28))
            this._cx += (this._tx - this._cx) * follow
            this._cy += (this._ty - this._cy) * follow
            this._presence += ((this._active ? 1 : 0) - this._presence) * (1 - Math.exp(-dt * (this._active ? 7 : 4)))
            if (!this._active && this._presence < 0.002) this._presence = 0

            var cx = this._cx, cy = this._cy
            var R = L.radius * this._presence
            var R2 = R * R
            var K = 190
            var D = 2 * Math.sqrt(K) * (1 - o.bounce * 0.8)
            var rest = L.rest
            var reach = R * 1.02
            var moving = false
            // two sub-steps keep the springs steady at low frame rates
            var subs = dt > 1 / 50 ? 2 : 1
            var h = dt / subs
            for (var i = 0; i < L.n; i++) {
                var j = i * 2
                var ox = off[j], oy = off[j + 1]
                var vx = vel[j], vy = vel[j + 1]
                var dx = rest[j] - cx, dy = rest[j + 1] - cy
                if (R <= 0 || dx > reach || dx < -reach || dy > reach || dy < -reach) {
                    if (ox === 0 && oy === 0 && vx === 0 && vy === 0) continue
                }
                var gx = 0, gy = 0
                var d2 = dx * dx + dy * dy
                if (R > 0 && d2 < R2) {
                    var d = Math.sqrt(d2)
                    var f = 1 - d / R
                    var push = R * o.hole * f * f * f
                    var ux, uy
                    if (d > 0.001) {
                        ux = dx / d
                        uy = dy / d
                    } else {
                        var an = i * 2.39996
                        ux = Math.cos(an)
                        uy = Math.sin(an)
                    }
                    gx = ux * push
                    gy = uy * push
                }
                for (var s = 0; s < subs; s++) {
                    vx += ((gx - ox) * K - vx * D) * h
                    vy += ((gy - oy) * K - vy * D) * h
                    ox += vx * h
                    oy += vy * h
                }
                if (gx === 0 && gy === 0 && ox * ox + oy * oy < 0.0025 && vx * vx + vy * vy < 0.01) {
                    ox = oy = vx = vy = 0
                } else moving = true
                off[j] = ox
                off[j + 1] = oy
                vel[j] = vx
                vel[j + 1] = vy
            }
            this._settled = !moving
            this._draw()
            if (this._visible && (moving || this._presence > 0 || this._autoOn())) this._raf = requestAnimationFrame(this._step)
            else this._last = 0
        }

        _wake() {
            if (this._raf || !this._visible || !this._L) return
            this._last = 0
            this._settled = false
            this._raf = requestAnimationFrame(this._step)
        }
    }

    customElements.define("dot-matrix-ripple-text", DotMatrixRippleText)
})()
