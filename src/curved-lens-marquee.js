/*!
 * Curved Lens Marquee — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * An endless strip of tall image cards seen through a curved lens: the card
 * in the middle is the biggest, and the cards get smaller and bend toward
 * both edges. The strip slides on its own and also moves as you scroll; by
 * default the section stays pinned while you scroll through it. The edges
 * can fade out, blur out (progressive blur) or both.
 * Drawn with WebGL, with a simple flat row as a fallback.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or
 * plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("curved-lens-marquee")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-ratio": 0.72, // width ÷ height: 0.72 tall poster, 1 square, 1.5 landscape
        "center-height": 70, // %, height of the middle card compared to the strip
        "phone-width": 46, // %, width of the middle card on small screens
        "phone-breakpoint": 810, // px, below this width phone-width is used
        "gap": 14, // px between cards
        "radius": 14, // px rounded corners
        "edge-size": 30, // %, card size at the edges (lower = stronger curve)
        "curve-shape": 2, // 0.6 – 4: low = pointed lens, high = flat middle
        "fade-size": 18, // %, how wide the edge fade is (edge-effect fade or both)
        "edge-blur": 12, // px, blur at the edges (edge-effect blur or both)
        "blur-start": 45, // %, how far from the middle the blur begins
        "side-dim": 20, // %, darkens the side cards
        "side-grayscale": 0, // %, takes the colour out of the side cards
        "shine": 30, // %, light streak sweeping over the middle card (0 = off)
        "speed": 60, // px per second for autoplay
        "scroll-length": 200, // vh, how long the strip stays pinned (sticky only)
        "scroll-travel": 6 // cards the strip moves while you scroll past it
    }
    var BOOL = {
        "autoplay": true,
        "sticky": true, // true = pins the strip while the page scrolls through it
        "hover-pause": false, // true = stops while the mouse is over it
        "drag": true // drag with the mouse, swipe on phones
    }
    var TEXT = {
        "edge-effect": "both", // both | fade | blur | none
        "direction": "left", // left | right
        "height": "100vh", // used when sticky is false: any CSS height, or a number in px
        "background": "#050505", // any CSS colour, or "transparent"
        "label": "Image carousel" // name read out by screen readers
    }
    var ATTRS = Object.keys(NUM).concat(Object.keys(BOOL), Object.keys(TEXT))

    // Free photos used when no <img> is placed inside the tag
    var IMG = "https://images.unsplash.com/photo-"
    var Q = "?w=900&q=80&auto=format&fit=crop"
    var DEFAULT_IMAGES = [
        ["1485965120184-e220f721d03e", "White vintage road bike against a dark wall"],
        ["1503376780353-7e6692767b70", "Black sports car driving at dusk"],
        ["1618005182384-a83a8bd57fbe", "Soft violet and blue abstract wave"],
        ["1517649763962-0c623066013b", "Group of road cyclists racing"],
        ["1492144534655-ae79c964c9d7", "Silver muscle car in a dim garage"],
        ["1557672172-298e090bd0f1", "Deep blue and red abstract gradient"],
        ["1511919884226-fd3cad34687c", "Yellow supercar parked under trees"],
        ["1534787238916-9ba6764efd4f", "Empty road curving through a dark forest"],
        ["1544636331-e26879cd4d9b", "White hypercar front under city lights"],
        ["1494905998402-395d579af36f", "Black muscle car in warm sunset light"]
    ].map(function (d) {
        return { src: IMG + d[0] + Q, alt: d[1] }
    })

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
        c.direction = c.direction.toLowerCase() === "right" ? "right" : "left"
        c["edge-effect"] = c["edge-effect"].toLowerCase()
        if (/^[\d.]+$/.test(c.height)) c.height += "px"
        c["card-ratio"] = clamp(c["card-ratio"] || 0.72, 0.3, 3)
        c["center-height"] = clamp(c["center-height"], 10, 100)
        c["phone-width"] = clamp(c["phone-width"], 10, 100)
        c["edge-size"] = clamp(c["edge-size"], 5, 100)
        c["curve-shape"] = clamp(c["curve-shape"], 0.5, 5)
        c["scroll-length"] = clamp(c["scroll-length"], 0, 2000)
        c.speed = Math.max(0, c.speed)
        return c
    }

    function mod(n, m) {
        return ((n % m) + m) % m
    }
    function clamp(v, lo, hi) {
        return Math.min(hi, Math.max(lo, v))
    }

    // ---------- The lens ----------
    // u = how far from the middle (0 = middle, 1 = edge of the lens).
    // Size at u: 1 / (1 + k * u^p). k comes from edge-size, p from curve-shape.
    // Along the strip the cards squeeze by the same amount, so pictures are
    // only made smaller, never stretched.

    // Screen x (from the middle) to strip x.
    function toStrip(x, half, k, p) {
        var a = Math.abs(x) / half
        return x * (1 + (k * Math.pow(a, p)) / (p + 1))
    }
    // Strip x back to screen x (a few Newton steps; used by the fallback only).
    function toScreen(X, half, k, p) {
        var x = X / (1 + k / (p + 1))
        for (var i = 0; i < 8; i++) {
            var a = Math.abs(x) / half
            x -= (toStrip(x, half, k, p) - X) / (1 + k * Math.pow(a, p))
        }
        return x
    }

    // ---------- WebGL ----------
    var VERT = "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }"

    // For every pixel: undo the lens to find the point on the flat strip, find
    // the card under it, and read that card from one big picture (the atlas).
    // Near the edges the pixel is read 16 times around itself for the blur.
    var FRAG = [
        "precision highp float;",
        "uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid;",
        "uniform float uOff; uniform float uStep; uniform float uK; uniform float uP;",
        "uniform float uRad; uniform float uCount; uniform float uFade; uniform float uBlur;",
        "uniform float uBStart; uniform float uDim; uniform float uGray; uniform float uShine;",
        "uniform float uPhase; uniform float uL; uniform sampler2D uTex;",
        "float box(vec2 p, vec2 b, float r) {",
        "  vec2 q = abs(p) - b + r;",
        "  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;",
        "}",
        "vec4 strip(vec2 p) {",
        "  vec2 d = p - uRes * 0.5;",
        "  float a = abs(d.x) / uL;",
        "  float kp = uK * pow(max(a, 0.00001), uP);",
        "  float h = 1.0 / (1.0 + kp);",
        "  float X = d.x * (1.0 + kp / (uP + 1.0));",
        "  float f = (X + uOff) / uStep;",
        "  float s = floor(f + 0.5);",
        "  vec2 l = vec2((f - s) * uStep, d.y / h);",
        "  float al = clamp(0.5 - box(l, uCard * 0.5, uRad) * h, 0.0, 1.0);",
        "  if (al <= 0.0) return vec4(0.0);",
        "  float idx = mod(s, uCount);",
        "  float col = mod(idx, uGrid.x);",
        "  float row = floor(idx / uGrid.x + 0.001);",
        "  vec2 uv = clamp(l / uCard + 0.5, 0.004, 0.996);",
        "  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) / uGrid).rgb;",
        "  float cs = floor(uOff / uStep + 0.5);",
        "  if (uShine > 0.0 && abs(s - cs) < 0.5) {",
        "    float t = uv.x + uv.y * 0.55 - uPhase;",
        "    rgb += uShine * (exp(-t * t * 120.0) * 0.8 + exp(-t * t * 10.0) * 0.12);",
        "  }",
        "  return vec4(min(rgb, vec3(1.0)) * al, al);",
        "}",
        "void main() {",
        "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
        "  float a = abs(p.x - uRes.x * 0.5) / (uRes.x * 0.5);",
        "  float r = uBlur * smoothstep(uBStart, 1.0, a);",
        "  vec4 col;",
        "  if (r < 0.6) {",
        "    col = strip(p);",
        "  } else {",
        "    col = vec4(0.0);",
        "    for (int i = 0; i < 16; i++) {",
        "      float fi = float(i);",
        "      float ang = fi * 2.39996;",
        "      float rr = r * sqrt((fi + 0.5) / 16.0);",
        "      col += strip(p + vec2(cos(ang), sin(ang)) * rr);",
        "    }",
        "    col /= 16.0;",
        "  }",
        "  float side = smoothstep(0.06, 0.85, a);",
        "  float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));",
        "  col.rgb = mix(col.rgb, vec3(lum), uGray * side);",
        "  col.rgb *= 1.0 - uDim * side;",
        "  if (uFade > 0.0) col *= smoothstep(0.0, uFade, 1.0 - a);",
        "  gl_FragColor = col;",
        "}"
    ].join(" ")

    function compile(gl, type, src) {
        var sh = gl.createShader(type)
        if (!sh) return null
        gl.shaderSource(sh, src)
        gl.compileShader(sh)
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            gl.deleteShader(sh)
            return null
        }
        return sh
    }

    // Frees everything the GPU holds for this strip. Safe to call with any of
    // the parts missing (used on setup failure and when the element is removed).
    function freeGL(gl, parts) {
        if (gl.isContextLost()) return
        gl.useProgram(null) // a program still in use is only freed once released
        if (parts.prog) {
            if (parts.vs) gl.detachShader(parts.prog, parts.vs)
            if (parts.fs) gl.detachShader(parts.prog, parts.fs)
            gl.deleteProgram(parts.prog)
        }
        if (parts.vs) gl.deleteShader(parts.vs)
        if (parts.fs) gl.deleteShader(parts.fs)
        if (parts.buf) gl.deleteBuffer(parts.buf)
        if (parts.tex) gl.deleteTexture(parts.tex)
    }

    function initGL(canvas) {
        var opts = { premultipliedAlpha: true, antialias: false, alpha: true }
        // WebGL2 can make smaller copies (mipmaps) of any picture size, which
        // keeps the small edge cards from flickering. WebGL1 works too.
        var gl2 = canvas.getContext("webgl2", opts)
        var gl = gl2 || canvas.getContext("webgl", opts)
        if (!gl) return null
        var vs = compile(gl, gl.VERTEX_SHADER, VERT)
        var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
        var prog = vs && fs ? gl.createProgram() : null
        if (!vs || !fs || !prog) {
            freeGL(gl, { vs: vs, fs: fs, prog: prog })
            return null
        }
        gl.attachShader(prog, vs)
        gl.attachShader(prog, fs)
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            freeGL(gl, { vs: vs, fs: fs, prog: prog })
            return null
        }
        gl.useProgram(prog)
        var buf = gl.createBuffer()
        var tex = gl.createTexture()
        if (!buf || !tex) {
            freeGL(gl, { vs: vs, fs: fs, prog: prog, buf: buf, tex: tex })
            return null
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        var loc = gl.getAttribLocation(prog, "aPos")
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        var u = {}
        ;[
            "uRes", "uCard", "uGrid", "uOff", "uStep", "uK", "uP", "uRad", "uCount", "uFade",
            "uBlur", "uBStart", "uDim", "uGray", "uShine", "uPhase", "uL", "uTex"
        ].forEach(function (n) {
            u[n] = gl.getUniformLocation(prog, n)
        })
        var maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
        return { gl: gl, prog: prog, vs: vs, fs: fs, buf: buf, tex: tex, u: u, maxTex: maxTex, mips: !!gl2 }
    }

    function loadImage(src) {
        return new Promise(function (resolve) {
            var img = new Image()
            img.crossOrigin = "anonymous"
            img.decoding = "async"
            img.onload = function () { resolve(img) }
            img.onerror = function () { resolve(null) }
            img.src = src
        })
    }

    // Packs every picture (cropped to the card shape) into one canvas.
    function buildAtlas(srcs, ratio, maxTex) {
        var n = srcs.length
        var cols = Math.ceil(Math.sqrt(n))
        var rows = Math.ceil(n / cols)
        var cw = Math.min(720, Math.floor(maxTex / cols))
        var ch = Math.round(cw / ratio)
        if (ch * rows > maxTex) {
            ch = Math.floor(maxTex / rows)
            cw = Math.round(ch * ratio)
        }
        return Promise.all(srcs.map(loadImage)).then(function (imgs) {
            var canvas = document.createElement("canvas")
            canvas.width = cols * cw
            canvas.height = rows * ch
            var ctx = canvas.getContext("2d")
            if (!ctx) return null
            ctx.fillStyle = "#1a1a1a"
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            imgs.forEach(function (img, i) {
                var x = (i % cols) * cw
                var y = Math.floor(i / cols) * ch
                if (!img || !img.naturalWidth) return
                // "Cover" crop, like object-fit: cover, clipped to its own cell.
                var s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
                var w = img.naturalWidth * s
                var h = img.naturalHeight * s
                ctx.save()
                ctx.beginPath()
                ctx.rect(x, y, cw, ch)
                ctx.clip()
                ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h)
                ctx.restore()
            })
            return { canvas: canvas, cols: cols, rows: rows }
        })
    }

    // Show the focus ring only for keyboard users. Older browsers without
    // :focus-visible get a plain :focus ring instead (checked, not guessed).
    var FOCUS =
        window.CSS && CSS.supports && CSS.supports("selector(:focus-visible)") ? ":focus-visible" : ":focus"

    var CSS_TEXT =
        ":host{display:block;position:relative;width:100%}" +
        ":host([hidden]){display:none}" +
        ".stage{top:0;left:0;width:100%;overflow:hidden;user-select:none;-webkit-user-select:none;outline:none}" +
        ".stage.pin{position:sticky;height:100vh;height:100svh}" +
        ".stage.fill{position:absolute;height:100%}" +
        ".stage.can-drag{cursor:grab;touch-action:pan-y}.stage.dragging{cursor:grabbing}" +
        ".stage" + FOCUS + "{box-shadow:inset 0 0 0 2px #fff}" +
        "canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}" +
        ".fb{position:absolute;inset:0;pointer-events:none}" +
        ".fb img{position:absolute;left:50%;top:50%;object-fit:cover}" +
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"

    class CurvedLensMarquee extends HTMLElement {
        static get observedAttributes() {
            return ATTRS
        }

        constructor() {
            super()
            this._shadow = this.attachShadow({ mode: "open" })
            this._shadow.innerHTML =
                '<style class="base"></style><style class="vars"></style>' +
                '<div class="stage" role="region" aria-roledescription="carousel" tabindex="0">' +
                '<canvas aria-hidden="true"></canvas><div class="fb" hidden></div>' +
                '<div class="sr"></div></div>'
            this._shadow.querySelector(".base").textContent = CSS_TEXT
            this._vars = this._shadow.querySelector(".vars")
            this._stage = this._shadow.querySelector(".stage")
            this._canvas = this._shadow.querySelector("canvas")
            this._fb = this._shadow.querySelector(".fb")
            this._sr = this._shadow.querySelector(".sr")

            // Motion state, in px along the strip
            this._auto = 0 // moved by autoplay
            this._drag = 0 // moved by dragging / flicking
            this._vel = 0 // flick speed, px per second
            this._scroll = -1 // smoothed scroll progress (0 – 1), -1 = not read yet
            this._phase = -0.6 // shine position
            this._last = 0
            this._size = { w: 0, h: 0 }
            this._inView = true
            this._hovered = false
            this._dragging = false
            this._raf = 0
            this._gl = null // WebGL state; null + _useFallback = simple row
            this._useFallback = false
            this._atlas = null
            this._atlasKey = ""
            this._fbPool = []
            this._loop = this._loop.bind(this)

            this._bindInput()
        }

        connectedCallback() {
            var self = this
            this._connected = true
            // Follow the system "reduce motion" setting, also when it changes.
            if (window.matchMedia && !this._mq) {
                this._mq = window.matchMedia("(prefers-reduced-motion: reduce)")
                this._onMq = function () {
                    self._reduce = self._mq.matches
                    self._schedule()
                }
            }
            this._reduce = this._mq ? this._mq.matches : false
            if (this._mq) {
                if (this._mq.addEventListener) this._mq.addEventListener("change", this._onMq)
                else if (this._mq.addListener) this._mq.addListener(this._onMq)
            }
            this._read()

            if (!this._gl && !this._useFallback) {
                this._gl = initGL(this._canvas)
                if (!this._gl) this._setFallback()
                if (!this._onLost) {
                    this._onLost = function (e) {
                        e.preventDefault()
                        self._gl = null
                        self._setFallback()
                    }
                    this._canvas.addEventListener("webglcontextlost", this._onLost)
                }
            }
            this._loadAtlas()

            if (window.ResizeObserver) {
                this._ro = new ResizeObserver(function () { self._measure() })
                this._ro.observe(this._stage)
            } else {
                this._onWinResize = function () { self._measure() }
                window.addEventListener("resize", this._onWinResize)
            }
            this._measure()

            // Pause everything while the strip is off screen.
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(
                    function (entries) {
                        self._inView = entries[entries.length - 1].isIntersecting
                        self._last = 0
                        self._schedule()
                    },
                    { threshold: 0 }
                )
                this._io.observe(this)
            }
            // Scrolling only wakes the loop; the position is read in the loop.
            this._onScroll = function () { self._schedule() }
            window.addEventListener("scroll", this._onScroll, { passive: true })

            // Pick up <img> tags that are added or changed later.
            this._mo = new MutationObserver(function () { self._readImages() })
            this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "alt"] })

            this._schedule()
        }

        disconnectedCallback() {
            this._connected = false
            cancelAnimationFrame(this._raf)
            this._raf = 0
            if (this._ro) this._ro.disconnect()
            if (this._io) this._io.disconnect()
            if (this._mo) this._mo.disconnect()
            if (this._onWinResize) window.removeEventListener("resize", this._onWinResize)
            window.removeEventListener("scroll", this._onScroll)
            if (this._mq) {
                if (this._mq.removeEventListener) this._mq.removeEventListener("change", this._onMq)
                else if (this._mq.removeListener) this._mq.removeListener(this._onMq)
            }
            // Free the GPU resources; they are set up again if the strip is
            // put back on the page.
            if (this._gl) {
                freeGL(this._gl.gl, this._gl)
                this._gl = null
                this._atlas = null
                this._atlasKey = ""
            }
        }

        attributeChangedCallback() {
            if (!this._connected) return
            this._read()
            this._loadAtlas()
            this._schedule()
        }

        // ---------- Reading settings and images ----------
        _read() {
            this._c = readConfig(this)
            var c = this._c
            // Pinned: one screen plus the scroll length. Otherwise the set height.
            var h = c.sticky ? "calc(100vh + " + c["scroll-length"] + "vh)" : c.height
            this._vars.textContent = ":host{height:" + h + ";background:" + c.background + "}"
            this._stage.classList.toggle("pin", c.sticky)
            this._stage.classList.toggle("fill", !c.sticky)
            this._stage.setAttribute("aria-label", c.label)
            this._stage.classList.toggle("can-drag", c.drag)
            this._readImages(true)
        }

        _readImages(force) {
            var list = []
            this.querySelectorAll("img").forEach(function (img) {
                var src = img.currentSrc || img.getAttribute("src")
                if (src) list.push({ src: src, alt: img.getAttribute("alt") || "" })
            })
            if (!list.length) list = DEFAULT_IMAGES
            var key = list.map(function (i) { return i.src }).join("|")
            var changed = key !== this._srcKey
            this._list = list
            this._srcKey = key
            if (changed || force) {
                var alts = list.map(function (i) { return i.alt }).filter(Boolean)
                this._sr.textContent = alts.length ? "Images: " + alts.join(", ") : ""
                this._loadAtlas()
                this._schedule()
            }
        }

        _loadAtlas() {
            var self = this
            var c = this._c
            if (this._useFallback || !this._gl || !this._list) return
            var key = this._srcKey + "#" + c["card-ratio"]
            if (key === this._atlasKey) return
            this._atlasKey = key
            var gl = this._gl
            buildAtlas(this._list.map(function (i) { return i.src }), c["card-ratio"], gl.maxTex).then(function (atlas) {
                if (key !== self._atlasKey || !self._gl) return
                if (!atlas) {
                    self._setFallback()
                    return
                }
                var g = gl.gl
                g.bindTexture(g.TEXTURE_2D, gl.tex)
                g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
                // A picture from a server that blocks sharing "taints" the canvas
                // and the upload is refused; then use the simple fallback row.
                try {
                    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas.canvas)
                } catch (err) {
                    self._setFallback()
                    return
                }
                if (gl.mips) {
                    g.generateMipmap(g.TEXTURE_2D)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
                }
                self._atlas = { cols: atlas.cols, rows: atlas.rows }
                self._schedule()
            })
        }

        _setFallback() {
            this._useFallback = true
            this._canvas.style.display = "none"
            this._fb.hidden = false
            this._schedule()
        }

        _measure() {
            var r = this._stage.getBoundingClientRect()
            if (r.width > 0 && r.height > 0 && (r.width !== this._size.w || r.height !== this._size.h)) {
                this._size = { w: r.width, h: r.height }
                this._schedule()
            }
        }

        // Card size in the middle: a share of the height, but on phones a
        // share of the width so the middle card never gets too wide.
        _layout() {
            var c = this._c
            var w = this._size.w || 1200
            var h = this._size.h || 800
            var small = w < c["phone-breakpoint"]
            var cardH = (h * c["center-height"]) / 100
            var cardW = cardH * c["card-ratio"]
            var maxW = (w * (small ? c["phone-width"] : 46)) / 100
            if (cardW > maxW) {
                cardW = maxW
                cardH = cardW / c["card-ratio"]
            }
            cardW = Math.max(30, cardW)
            cardH = Math.max(30, cardH)
            var g = small ? Math.round(c.gap * 0.7) : c.gap
            var half = w / 2
            return {
                w: w, h: h, cardW: cardW, cardH: cardH, step: cardW + g, half: half,
                // The lens is never narrower than ~2 cards, so on phones the
                // middle card keeps a gentle curve instead of a sharp point.
                lens: Math.max(half, cardW * 1.8),
                k: 100 / c["edge-size"] - 1,
                p: c["curve-shape"]
            }
        }

        // How far through the section the page has scrolled (0 – 1).
        _scrollProgress() {
            var r = this.getBoundingClientRect()
            var vh = window.innerHeight || 800
            if (this._c.sticky) return clamp(-r.top / Math.max(1, r.height - vh), 0, 1)
            return clamp((vh - r.top) / Math.max(1, vh + r.height), 0, 1)
        }

        _bindInput() {
            var self = this
            var st = this._stage
            var d = { x: 0, start: 0, lastX: 0, lastT: 0, v: 0 }

            st.addEventListener("mouseenter", function () { self._hovered = true })
            st.addEventListener("mouseleave", function () {
                self._hovered = false
                self._schedule()
            })

            // Drag / swipe. Vertical page scroll on phones still works (pan-y).
            st.addEventListener("pointerdown", function (e) {
                if (!self._c || !self._c.drag || e.button !== 0) return
                self._vel = 0
                d.x = e.clientX
                d.start = self._drag
                d.lastX = e.clientX
                d.lastT = performance.now()
                d.v = 0
                self._dragging = true
                st.classList.add("dragging")
                st.setPointerCapture(e.pointerId)
            })
            st.addEventListener("pointermove", function (e) {
                if (!self._dragging) return
                var now = performance.now()
                d.v = d.v * 0.6 + ((e.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 0.4
                d.lastX = e.clientX
                d.lastT = now
                // Dragging in the middle moves the strip 1:1 with the finger.
                self._drag = d.start - (e.clientX - d.x)
                self._schedule()
            })
            var up = function () {
                if (!self._dragging) return
                self._dragging = false
                st.classList.remove("dragging")
                // Keep gliding a little after letting go.
                self._vel = clamp(-d.v * 1000, -4000, 4000)
                self._schedule()
            }
            st.addEventListener("pointerup", up)
            st.addEventListener("pointercancel", up)

            // Arrow keys glide the strip about one card.
            st.addEventListener("keydown", function (e) {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
                e.preventDefault()
                self._vel = (e.key === "ArrowRight" ? 1 : -1) * self._layout().step * 3.5
                self._schedule()
            })
        }

        // ---------- Drawing ----------
        // One frame loop while on screen. It keeps running while anything moves
        // (autoplay, shine, a flick, the scroll catching up) and stops when still.
        _schedule() {
            if (!this._raf && this._connected) this._raf = requestAnimationFrame(this._loop)
        }

        _loop(time) {
            this._raf = 0
            if (!this._connected || !this._c || !this._inView) {
                this._last = 0
                return
            }
            var c = this._c
            var L = this._layout()
            var dt = this._last ? Math.min(0.05, (time - this._last) / 1000) : 0
            this._last = time
            var sign = c.direction === "right" ? -1 : 1

            var playing = c.autoplay && !this._reduce && !this._dragging && !(c["hover-pause"] && this._hovered) && c.speed > 0
            if (playing) this._auto += sign * c.speed * clamp(L.w / 1200, 0.5, 1) * dt
            if (!this._dragging && this._vel) {
                this._drag += this._vel * dt
                this._vel *= Math.exp(-dt * 3.5)
                if (Math.abs(this._vel) < 1) this._vel = 0
            }
            var target = this._scrollProgress()
            if (this._scroll < 0 || this._reduce) this._scroll = target
            else this._scroll += (target - this._scroll) * Math.min(1, dt * 9)
            var settling = Math.abs(target - this._scroll) > 0.0002

            var shine = this._reduce ? 0 : clamp(c.shine, 0, 100) / 100
            if (shine > 0) {
                // Sweeps across the middle card every ~4 seconds.
                this._phase += dt * 0.55
                if (this._phase > 1.6) this._phase = -0.9
            }

            var off = this._auto + this._drag + this._scroll * c["scroll-travel"] * L.step * sign
            var ok = this._useFallback ? this._drawFallback(L, off) : this._drawGL(L, off, shine)

            if (playing || shine > 0 || this._vel || this._dragging || settling || !ok) this._schedule()
            else this._last = 0
        }

        _drawGL(L, off, shine) {
            var state = this._gl
            var atlas = this._atlas
            var canvas = this._canvas
            var c = this._c
            if (!state || !atlas) return false
            var dpr = Math.min(window.devicePixelRatio || 1, 1.75)
            var W = Math.max(1, Math.round(L.w * dpr))
            var H = Math.max(1, Math.round(L.h * dpr))
            if (canvas.width !== W || canvas.height !== H) {
                canvas.width = W
                canvas.height = H
            }
            var fx = c["edge-effect"]
            var useFade = fx === "fade" || fx === "both"
            var useBlur = fx === "blur" || fx === "both"
            var gl = state.gl
            var u = state.u
            gl.viewport(0, 0, W, H)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.uniform2f(u.uRes, W, H)
            gl.uniform2f(u.uCard, L.cardW * dpr, L.cardH * dpr)
            gl.uniform2f(u.uGrid, atlas.cols, atlas.rows)
            gl.uniform1f(u.uOff, off * dpr)
            gl.uniform1f(u.uStep, L.step * dpr)
            gl.uniform1f(u.uK, L.k)
            gl.uniform1f(u.uP, L.p)
            gl.uniform1f(u.uRad, Math.min(c.radius, L.cardW / 2, L.cardH / 2) * dpr)
            gl.uniform1f(u.uCount, this._list.length)
            gl.uniform1f(u.uFade, useFade ? clamp(c["fade-size"], 0, 100) / 100 : 0)
            gl.uniform1f(u.uBlur, useBlur ? Math.max(0, c["edge-blur"]) * dpr : 0)
            gl.uniform1f(u.uBStart, clamp(c["blur-start"], 0, 95) / 100)
            gl.uniform1f(u.uDim, clamp(c["side-dim"], 0, 100) / 100)
            gl.uniform1f(u.uGray, clamp(c["side-grayscale"], 0, 100) / 100)
            gl.uniform1f(u.uShine, shine)
            gl.uniform1f(u.uPhase, this._phase)
            gl.uniform1f(u.uL, L.lens * dpr)
            gl.uniform1i(u.uTex, 0)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            return true
        }

        // Simple fallback when WebGL is missing: plain images placed along the
        // same lens (no blur, no bending).
        _drawFallback(L, off) {
            var c = this._c
            var list = this._list
            var n = list.length
            var count = 16
            while (this._fbPool.length < count) {
                var im = document.createElement("img")
                im.alt = ""
                im.setAttribute("aria-hidden", "true")
                im.draggable = false
                this._fb.appendChild(im)
                this._fbPool.push(im)
            }
            var fx = c["edge-effect"]
            var fade = fx === "fade" || fx === "both" ? c["fade-size"] / 2 : 0
            var mask = fade > 0
                ? "linear-gradient(90deg,transparent 0%,#000 " + fade + "%,#000 " + (100 - fade) + "%,transparent 100%)"
                : ""
            this._fb.style.webkitMaskImage = mask
            this._fb.style.maskImage = mask
            var first = Math.floor(off / L.step) - 7
            for (var i = 0; i < count; i++) {
                var el = this._fbPool[i]
                var s = first + i
                var item = list[mod(s, n)]
                if (el.getAttribute("src") !== item.src) el.setAttribute("src", item.src)
                var x = toScreen(s * L.step - off, L.lens, L.k, L.p)
                var a = Math.min(Math.abs(x) / L.half, 1.5)
                var sc = 1 / (1 + L.k * Math.pow(Math.abs(x) / L.lens, L.p))
                el.style.width = L.cardW + "px"
                el.style.height = L.cardH + "px"
                el.style.marginLeft = -L.cardW / 2 + "px"
                el.style.marginTop = -L.cardH / 2 + "px"
                el.style.borderRadius = c.radius + "px"
                el.style.transform = "translateX(" + x.toFixed(1) + "px) scale(" + sc.toFixed(4) + ")"
                el.style.opacity = a > 1.05 ? "0" : String(1 - (c["side-dim"] / 100) * Math.min(1, a))
            }
            return true
        }
    }

    customElements.define("curved-lens-marquee", CurvedLensMarquee)
})()
