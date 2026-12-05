/*!
 * Edge Blur Carousel — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * An endless row of image cards that slides on its own. The card in the
 * middle stays sharp; near the left and right edges the pictures melt like
 * liquid: they flare taller, smear outward, blur and split into rainbow
 * streaks. Drawn with WebGL, with a simple blurred row as a fallback.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or
 * plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("edge-blur-carousel")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "images-shown": 3, // how many images fit across the width
        "phone-images-shown": 1.4, // the same, on small screens
        "phone-breakpoint": 810, // px, below this width the phone settings are used
        "gap": 48, // px between images (half of this on small screens)
        "card-ratio": 0.78, // width ÷ height: 0.78 portrait, 1 square, 1.5 landscape
        "max-card-height": 74, // %, tallest a card can be compared to the carousel height
        "radius": 18, // px rounded corners
        "edge-blur": 18, // px blur near the edges
        "edge-stretch": 60, // %, how much edge images flare taller
        "liquid-smear": 85, // %, how far edge images melt outward
        "rainbow-edge": 57, // %, colour split in the smear
        "liquid-motion": 25, // %, gentle ripple in the melted edges (0 = still)
        "side-fade": 0, // %, fades the far left and right into the background
        "pause": 2.2, // s, how long each image stays in the middle
        "slide-time": 1.1 // s, how long each slide takes
    }
    var BOOL = {
        "autoplay": true,
        "hover-pause": false, // true = stops while the mouse is over it
        "drag": true, // drag with the mouse, swipe on phones
        "arrows": false,
        "dots": false,
        "reflection": false // soft mirror image under the cards
    }
    var TEXT = {
        "height": "100vh", // any CSS height, or a number in px
        "direction": "left", // left | right
        "ui-color": "#FFFFFF", // arrows, dots and focus ring
        "background": "#0F1013", // any CSS colour, or "transparent"
        "label": "Image carousel" // name read out by screen readers
    }
    var ATTRS = Object.keys(NUM).concat(Object.keys(BOOL), Object.keys(TEXT))

    // Free photos used when no <img> is placed inside the tag
    var IMG = "https://images.unsplash.com/photo-"
    var Q = "?w=900&q=80&auto=format&fit=crop"
    var DEFAULT_IMAGES = [
        { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Pink and teal liquid paint swirl" },
        { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall" },
        { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave" },
        { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk" },
        { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing" },
        { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light" }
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
        c.direction = c.direction.toLowerCase() === "right" ? "right" : "left"
        if (/^[\d.]+$/.test(c.height)) c.height += "px"
        c["card-ratio"] = clamp(c["card-ratio"] || 0.78, 0.2, 5)
        c["images-shown"] = Math.max(1, c["images-shown"])
        c["phone-images-shown"] = Math.max(1, c["phone-images-shown"])
        c["max-card-height"] = clamp(c["max-card-height"], 10, 100)
        c.pause = Math.max(0.3, c.pause)
        c["slide-time"] = Math.max(0.05, c["slide-time"])
        return c
    }

    function mod(n, m) {
        return ((n % m) + m) % m
    }
    function clamp(v, lo, hi) {
        return Math.min(hi, Math.max(lo, v))
    }

    // Smooth in-out curve for each slide: cubic-bezier(0.65, 0, 0.35, 1)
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
    var EASE = bezier(0.65, 0, 0.35, 1)

    // ---------- WebGL ----------
    var VERT = "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }"

    // The whole row is drawn in one pass. For every pixel we work out where it
    // "would" be on a flat, undistorted row (warp), find which card that point
    // lands on, and read that card from one big texture (the atlas).
    // Near the edges we take 12 samples with slightly different warp strength
    // per colour, which gives the liquid smear, blur and rainbow streaks.
    var FRAG = [
        "precision highp float;",
        "uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid;",
        "uniform float uPos; uniform float uStep; uniform float uRadius; uniform float uCount;",
        "uniform float uBlur; uniform float uStretch; uniform float uSmear; uniform float uRainbow;",
        "uniform float uFade; uniform float uReflect; uniform float uRGap; uniform float uTime;",
        "uniform float uWobble; uniform float uEdge; uniform float uYOff; uniform float uStart;",
        "uniform sampler2D uTex;",
        "float box(vec2 p, vec2 b, float r) {",
        "  vec2 q = abs(p) - b + r;",
        "  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;",
        "}",
        "vec4 card(vec2 q) {",
        "  vec2 c = uRes * 0.5;",
        "  float f = (q.x - c.x) / uStep + uPos;",
        "  float s = floor(f + 0.5);",
        "  vec2 l = vec2((f - s) * uStep, q.y - c.y - uYOff);",
        "  vec2 hb = uCard * 0.5;",
        "  float a = clamp(0.5 - box(l, hb, uRadius), 0.0, 1.0);",
        "  if (uReflect > 0.0 && a < 0.01) {",
        "    float top = hb.y + uRGap;",
        "    if (l.y > top) {",
        "      vec2 m = vec2(l.x, 2.0 * hb.y + uRGap - l.y);",
        "      float t = (l.y - top) / (uCard.y * 0.38);",
        "      a = clamp(0.5 - box(m, hb, uRadius), 0.0, 1.0) * clamp(1.0 - t, 0.0, 1.0) * 0.26;",
        "      l = m;",
        "    }",
        "  }",
        "  if (a <= 0.0) return vec4(0.0);",
        "  float idx = mod(s, uCount);",
        "  float col = mod(idx, uGrid.x);",
        "  float row = floor(idx / uGrid.x + 0.001);",
        "  vec2 uv = clamp(l / uCard + 0.5, 0.002, 0.998);",
        "  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) / uGrid).rgb;",
        "  return vec4(rgb * a, a);",
        "}",
        "vec2 warp(vec2 d, float k, float e) {",
        "  float e2 = e * e;",
        "  float ny = min(abs(d.y) / max(1.0, uCard.y * 0.5), 1.6);",
        "  float sy = d.y / (1.0 + uStretch * e2 * k * (0.45 + 0.55 * ny));",
        "  float sx = d.x * (1.0 - uSmear * e2 * k * 0.45);",
        "  sx += uWobble * e * uCard.x * 0.05 * sin(d.y * 6.0 / uCard.y + uTime * 1.3);",
        "  sy += uWobble * e * uCard.y * 0.03 * sin(d.x * 4.0 / uCard.x - uTime * 1.1);",
        "  return uRes * 0.5 + vec2(sx, sy);",
        "}",
        "void main() {",
        "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
        "  vec2 d = p - uRes * 0.5;",
        "  float e = smoothstep(uStart, 1.1, abs(d.x) / uEdge);",
        "  vec4 col;",
        "  if (e < 0.003) {",
        "    col = card(p);",
        "  } else {",
        "    vec3 acc = vec3(0.0); vec3 ws = vec3(0.0); float aSum = 0.0;",
        "    float dir = d.x < 0.0 ? -1.0 : 1.0;",
        "    for (int i = 0; i < 12; i++) {",
        "      float t = float(i) / 11.0;",
        "      float k = 1.0 + (t - 0.5) * uRainbow * 0.9;",
        "      vec2 j = vec2((t - 0.5) * uBlur * e * 2.0 * dir, (fract(t * 7.13) - 0.5) * uBlur * e * 0.7);",
        "      vec4 sm = card(warp(d + j, k, e));",
        "      vec3 w = vec3(1.0 - smoothstep(0.0, 0.55, t), 1.0 - abs(t - 0.5) * 1.8, smoothstep(0.45, 1.0, t));",
        "      w = mix(vec3(1.0), max(w, 0.0), clamp(uRainbow, 0.0, 1.0));",
        "      acc += sm.rgb * w; ws += w; aSum += sm.a;",
        "    }",
        "    col = vec4(acc / max(ws, vec3(0.0001)), aSum / 12.0);",
        "  }",
        "  float fx = p.x / uRes.x;",
        "  float fd = max(uFade, 0.0001);",
        "  col *= smoothstep(0.0, fd, fx) * smoothstep(0.0, fd, 1.0 - fx);",
        "  gl_FragColor = col;",
        "}"
    ].join("\n")

    var UNIFORMS = [
        "uRes", "uCard", "uGrid", "uPos", "uStep", "uRadius", "uCount", "uBlur", "uStretch",
        "uSmear", "uRainbow", "uFade", "uReflect", "uRGap", "uTime", "uWobble", "uEdge",
        "uYOff", "uStart", "uTex"
    ]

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

    // Frees everything the GPU holds for this carousel. Safe to call with any
    // of the parts missing (used on setup failure and when removed from the page).
    function freeGL(gl, parts) {
        if (!gl || gl.isContextLost()) return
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
        var gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true })
        if (!gl) return null
        var vs = compile(gl, gl.VERTEX_SHADER, VERT)
        var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
        var prog = vs && fs ? gl.createProgram() : null
        if (!prog) {
            freeGL(gl, { vs: vs, fs: fs })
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
        UNIFORMS.forEach(function (n) { u[n] = gl.getUniformLocation(prog, n) })
        var maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
        return { gl: gl, prog: prog, vs: vs, fs: fs, buf: buf, tex: tex, u: u, maxTex: maxTex }
    }

    // Loads a picture. With cors=true the picture can be used by WebGL; that
    // only works when the image server allows it (most CDNs do).
    function loadImage(src, cors) {
        return new Promise(function (resolve) {
            var img = new Image()
            if (cors) img.crossOrigin = "anonymous"
            img.decoding = "async"
            img.onload = function () { resolve(img) }
            img.onerror = function () { resolve(null) }
            img.src = src
        })
    }

    // Packs every picture (cropped to the card shape) into one canvas.
    // Resolves to null when a picture can't be shared with WebGL (no CORS),
    // so the carousel switches to the simple fallback instead.
    function buildAtlas(srcs, ratio, maxTex) {
        var n = srcs.length
        var cols = Math.ceil(Math.sqrt(n))
        var rows = Math.ceil(n / cols)
        var cw = Math.min(900, Math.floor(maxTex / cols))
        var ch = Math.round(cw / ratio)
        if (ch * rows > maxTex) {
            ch = Math.floor(maxTex / rows)
            cw = Math.round(ch * ratio)
        }
        return Promise.all(
            srcs.map(function (src) {
                return loadImage(src, true).then(function (img) {
                    if (img) return { img: img }
                    // Failed with CORS: check if it loads without it.
                    return loadImage(src, false).then(function (plain) {
                        return { img: null, blocked: !!plain }
                    })
                })
            })
        ).then(function (res) {
            if (res.some(function (r) { return r.blocked })) return null
            var canvas = document.createElement("canvas")
            canvas.width = cols * cw
            canvas.height = rows * ch
            var ctx = canvas.getContext("2d")
            res.forEach(function (r, i) {
                var x = (i % cols) * cw
                var y = Math.floor(i / cols) * ch
                var img = r.img
                if (!img || !img.naturalWidth) {
                    ctx.fillStyle = "#808080"
                    ctx.fillRect(x, y, cw, ch)
                    return
                }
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
        ":host{display:block;position:relative;width:100%;min-height:200px;contain:content}" +
        ".stage{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;outline:none}" +
        ".stage.can-drag{cursor:grab;touch-action:pan-y}.stage.dragging{cursor:grabbing}" +
        "canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}" +
        ".fb{position:absolute;inset:0;pointer-events:none}" +
        ".fb img{position:absolute;left:50%;top:50%;object-fit:cover}" +
        ".arrow{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:999px;" +
        "background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer;" +
        "z-index:2;opacity:.85;padding:0;transition:opacity .2s}" +
        ".arrow:hover{opacity:1}" +
        ".dots{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:6px;z-index:2}" +
        ".dot{height:8px;border-radius:999px;border:none;padding:0;cursor:pointer;transition:width .3s,opacity .3s}" +
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"

    var CHEVRON_L = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    var CHEVRON_R = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

    class EdgeBlurCarousel extends HTMLElement {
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
                '<div class="ui"></div><div class="sr" aria-live="polite"></div></div>'
            this._shadow.querySelector(".base").textContent = CSS_TEXT
            this._vars = this._shadow.querySelector(".vars")
            this._stage = this._shadow.querySelector(".stage")
            this._canvas = this._shadow.querySelector("canvas")
            this._fb = this._shadow.querySelector(".fb")
            this._ui = this._shadow.querySelector(".ui")
            this._sr = this._shadow.querySelector(".sr")

            this._pos = 0 // which card sits in the middle (between two while sliding)
            this._target = 0
            this._tween = null
            this._active = -1
            this._size = { w: 0, h: 0 }
            this._inView = true
            this._hovered = false
            this._dragging = false
            this._dirty = true
            this._raf = 0
            this._timer = 0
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
            this._reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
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
                this._ro.observe(this)
            } else {
                this._onWinResize = function () { self._measure() }
                window.addEventListener("resize", this._onWinResize)
            }
            this._measure()

            // Pause everything while the carousel is off screen.
            if (window.IntersectionObserver) {
                this._io = new IntersectionObserver(
                    function (entries) {
                        self._inView = entries[entries.length - 1].isIntersecting
                        self._dirty = true
                        self._schedule()
                        self._resetTimer()
                    },
                    { threshold: 0.05 }
                )
                this._io.observe(this)
            }
            this._onVis = function () { self._resetTimer() }
            document.addEventListener("visibilitychange", this._onVis)

            // Pick up <img> tags that are added or changed later.
            this._mo = new MutationObserver(function () { self._readImages() })
            this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "alt"] })

            this._schedule()
            this._resetTimer()
        }

        disconnectedCallback() {
            this._connected = false
            cancelAnimationFrame(this._raf)
            this._raf = 0
            clearTimeout(this._timer)
            if (this._ro) this._ro.disconnect()
            if (this._io) this._io.disconnect()
            if (this._mo) this._mo.disconnect()
            if (this._onWinResize) window.removeEventListener("resize", this._onWinResize)
            document.removeEventListener("visibilitychange", this._onVis)
            // Free the GPU resources; they are set up again if the carousel
            // is put back on the page.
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
            this._schedule()
            this._resetTimer()
        }

        // ---------- Reading settings and images ----------
        _read() {
            this._c = readConfig(this)
            var c = this._c
            this._vars.textContent =
                ":host{height:" + c.height + ";background:" + c.background + "}" +
                ".arrow{border:1px solid " + c["ui-color"] + ";color:" + c["ui-color"] + "}" +
                ".dot{background:" + c["ui-color"] + "}" +
                ".stage" + FOCUS + "{box-shadow:inset 0 0 0 2px " + c["ui-color"] + "}" +
                "button" + FOCUS + "{outline:2px solid " + c["ui-color"] + ";outline-offset:3px}"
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
                this._buildUI()
                this._loadAtlas()
                this._dirty = true
                this._schedule()
            }
        }

        _loadAtlas() {
            var self = this
            var c = this._c
            if (this._useFallback || !this._gl) return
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
                g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas.canvas)
                self._atlas = { cols: atlas.cols, rows: atlas.rows }
                self._dirty = true
                self._schedule()
            })
        }

        _setFallback() {
            this._useFallback = true
            this._canvas.style.display = "none"
            this._fb.hidden = false
            this._dirty = true
            this._schedule()
        }

        _measure() {
            var r = this.getBoundingClientRect()
            if (r.width > 0 && r.height > 0 && (r.width !== this._size.w || r.height !== this._size.h)) {
                this._size = { w: r.width, h: r.height }
                this._buildUI()
                this._dirty = true
                this._schedule()
            }
        }

        // Card size: "images-shown" cards fit across the width (fewer on
        // phones), but never taller than the space available.
        _layout() {
            var c = this._c
            var w = this._size.w || 1200
            var h = this._size.h || 640
            var small = w < c["phone-breakpoint"]
            var shown = small ? c["phone-images-shown"] : c["images-shown"]
            var g = small ? Math.round(c.gap * 0.5) : c.gap
            var cardW = w / shown - g
            var cardH = cardW / c["card-ratio"]
            var maxH = h * (c["max-card-height"] / 100) * (c.reflection ? 0.9 : 1)
            if (cardH > maxH) {
                cardH = maxH
                cardW = cardH * c["card-ratio"]
            }
            cardW = Math.max(40, cardW)
            cardH = Math.max(40, cardH)
            return { w: w, h: h, small: small, shown: shown, cardW: cardW, cardH: cardH, step: cardW + g, half: w / 2 }
        }

        // ---------- Arrows, dots and screen-reader text ----------
        _buildUI() {
            var self = this
            var c = this._c
            if (!c || !this._list) return
            var small = this._size.w > 0 && this._size.w < c["phone-breakpoint"]
            var html = ""
            if (c.arrows) {
                var side = small ? 12 : 28
                html +=
                    '<button type="button" class="arrow" data-go="-1" aria-label="Previous image" style="left:' + side + 'px">' + CHEVRON_L + "</button>" +
                    '<button type="button" class="arrow" data-go="1" aria-label="Next image" style="right:' + side + 'px">' + CHEVRON_R + "</button>"
            }
            if (c.dots) {
                html += '<div class="dots" style="bottom:' + (small ? 14 : 24) + 'px">'
                this._list.forEach(function (_, i) {
                    html += '<button type="button" class="dot" data-dot="' + i + '" aria-label="Go to image ' + (i + 1) + '"></button>'
                })
                html += "</div>"
            }
            this._ui.innerHTML = html
            this._ui.querySelectorAll("[data-go]").forEach(function (b) {
                b.addEventListener("click", function () { self._go(+b.getAttribute("data-go")) })
            })
            this._ui.querySelectorAll("[data-dot]").forEach(function (b) {
                b.addEventListener("click", function () {
                    // Take the shortest way round the loop.
                    var n = self._list.length
                    var diff = +b.getAttribute("data-dot") - self._active
                    if (diff > n / 2) diff -= n
                    if (diff < -n / 2) diff += n
                    self._goTo(Math.round(self._target) + diff)
                })
            })
            this._active = -1
            this._updateActive()
        }

        _updateActive() {
            var n = this._list.length
            var a = mod(Math.round(this._pos), n)
            if (a === this._active) return
            this._active = a
            this._ui.querySelectorAll("[data-dot]").forEach(function (b, i) {
                var on = i === a
                b.style.width = on ? "22px" : "8px"
                b.style.opacity = on ? "0.95" : "0.35"
                if (on) b.setAttribute("aria-current", "true")
                else b.removeAttribute("aria-current")
            })
            var item = this._list[a]
            this._sr.textContent = "Image " + (a + 1) + " of " + n + (item && item.alt ? ": " + item.alt : "")
        }

        // ---------- Moving ----------
        _goTo(to, fast) {
            var c = this._c
            this._target = to
            if (this._reduce) {
                this._tween = null
                this._pos = to
                this._dirty = true
            } else {
                this._tween = {
                    from: this._pos,
                    to: to,
                    start: performance.now(),
                    dur: (fast ? Math.min(c["slide-time"], 0.6) : c["slide-time"]) * 1000
                }
            }
            this._schedule()
            this._resetTimer()
        }

        _go(delta) {
            this._goTo(Math.round(this._target) + delta)
        }

        // Autoplay: only while on screen, tab visible, not dragged
        // (and not hovered, if hover-pause is on).
        _resetTimer() {
            var self = this
            var c = this._c
            clearTimeout(this._timer)
            if (!c || !this._connected) return
            var playing =
                c.autoplay && !this._reduce && this._inView && !document.hidden &&
                !this._dragging && !(c["hover-pause"] && this._hovered)
            if (!playing) return
            this._timer = setTimeout(function () {
                self._go(c.direction === "right" ? -1 : 1)
            }, (c.pause + c["slide-time"]) * 1000)
        }

        _bindInput() {
            var self = this
            var st = this._stage
            var d = { x: 0, start: 0, lastX: 0, lastT: 0, v: 0 }

            st.addEventListener("mouseenter", function () {
                self._hovered = true
                if (self._c && self._c["hover-pause"]) self._resetTimer()
            })
            st.addEventListener("mouseleave", function () {
                self._hovered = false
                if (self._c && self._c["hover-pause"]) self._resetTimer()
            })

            // Drag / swipe. Vertical page scroll on phones still works (pan-y).
            st.addEventListener("pointerdown", function (e) {
                if (!self._c || !self._c.drag || e.button !== 0) return
                if (e.target.closest && e.target.closest("button")) return
                self._tween = null
                d.x = e.clientX
                d.start = self._pos
                d.lastX = e.clientX
                d.lastT = performance.now()
                d.v = 0
                self._dragging = true
                st.classList.add("dragging")
                clearTimeout(self._timer)
                st.setPointerCapture(e.pointerId)
            })
            st.addEventListener("pointermove", function (e) {
                if (!self._dragging) return
                var now = performance.now()
                d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT)
                d.lastX = e.clientX
                d.lastT = now
                self._pos = d.start - (e.clientX - d.x) / self._layout().step
                self._dirty = true
                self._schedule()
            })
            var up = function () {
                if (!self._dragging) return
                self._dragging = false
                st.classList.remove("dragging")
                // Flick: a fast swipe moves one extra card.
                var fling = clamp((-d.v * 260) / self._layout().step, -2, 2)
                self._goTo(Math.round(self._pos + fling), true)
            }
            st.addEventListener("pointerup", up)
            st.addEventListener("pointercancel", up)

            st.addEventListener("keydown", function (e) {
                if (e.key === "ArrowRight") {
                    e.preventDefault()
                    self._go(1)
                } else if (e.key === "ArrowLeft") {
                    e.preventDefault()
                    self._go(-1)
                }
            })
        }

        // ---------- Drawing ----------
        // One frame loop: it runs while on screen and something is moving;
        // it stops by itself when everything is still.
        _schedule() {
            if (!this._raf && this._connected) this._raf = requestAnimationFrame(this._loop)
        }

        _loop(time) {
            this._raf = 0
            if (!this._connected || !this._c) return
            var t = this._tween
            if (t) {
                var k = Math.min(1, (performance.now() - t.start) / Math.max(1, t.dur))
                this._pos = t.from + (t.to - t.from) * EASE(k)
                this._dirty = true
                if (k >= 1) this._tween = null
            }
            this._updateActive()
            var wobble = this._reduce ? 0 : this._c["liquid-motion"]
            var animating = !!this._tween || this._dragging || (wobble > 0 && !this._useFallback)
            if (this._dirty || animating) {
                var ok = this._useFallback ? this._drawFallback() : this._drawGL(time)
                if (ok) this._dirty = false
            }
            // Keep going while moving, or retry until the pictures have loaded.
            if (this._inView && (animating || this._dirty)) this._schedule()
        }

        _drawGL(time) {
            var state = this._gl
            var atlas = this._atlas
            var canvas = this._canvas
            var c = this._c
            if (!state || !atlas) return false
            var L = this._layout()
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5)
            var W = Math.max(1, Math.round(L.w * dpr))
            var H = Math.max(1, Math.round(L.h * dpr))
            if (canvas.width !== W || canvas.height !== H) {
                canvas.width = W
                canvas.height = H
            }
            var gl = state.gl
            var u = state.u
            gl.viewport(0, 0, W, H)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.uniform2f(u.uRes, W, H)
            gl.uniform2f(u.uCard, L.cardW * dpr, L.cardH * dpr)
            gl.uniform2f(u.uGrid, atlas.cols, atlas.rows)
            gl.uniform1f(u.uPos, this._pos)
            gl.uniform1f(u.uStep, L.step * dpr)
            gl.uniform1f(u.uRadius, Math.min(c.radius, L.cardW / 2, L.cardH / 2) * dpr)
            gl.uniform1f(u.uCount, this._list.length)
            gl.uniform1f(u.uBlur, c["edge-blur"] * dpr)
            gl.uniform1f(u.uStretch, c["edge-stretch"] / 100)
            gl.uniform1f(u.uSmear, c["liquid-smear"] / 100)
            gl.uniform1f(u.uRainbow, c["rainbow-edge"] / 100)
            gl.uniform1f(u.uFade, c["side-fade"] / 100)
            gl.uniform1f(u.uReflect, c.reflection ? 1 : 0)
            gl.uniform1f(u.uRGap, 10 * dpr)
            gl.uniform1f(u.uTime, (time || 0) / 1000)
            gl.uniform1f(u.uWobble, this._reduce ? 0 : c["liquid-motion"] / 100)
            gl.uniform1f(u.uEdge, L.half * dpr)
            // The melt starts just outside the middle card.
            gl.uniform1f(u.uStart, Math.min(0.85, (L.cardW * 0.5) / Math.max(1, L.half) + 0.02))
            gl.uniform1f(u.uYOff, (c.reflection ? -L.cardH * 0.08 : 0) * dpr)
            gl.uniform1i(u.uTex, 0)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            return true
        }

        // Simple fallback when WebGL is missing: flat row, blur grows to the sides.
        _drawFallback() {
            var c = this._c
            var L = this._layout()
            var list = this._list
            var n = list.length
            var range = Math.ceil(L.shown / 2) + 2
            var first = Math.floor(this._pos) - range
            var count = Math.ceil(this._pos) + range - first + 1
            while (this._fbPool.length < count) {
                var im = document.createElement("img")
                im.alt = ""
                im.draggable = false
                this._fb.appendChild(im)
                this._fbPool.push(im)
            }
            var fade = c["side-fade"]
            var mask = fade > 0
                ? "linear-gradient(90deg,transparent 0%,#000 " + fade + "%,#000 " + (100 - fade) + "%,transparent 100%)"
                : ""
            this._fb.style.webkitMaskImage = mask
            this._fb.style.maskImage = mask
            for (var i = 0; i < this._fbPool.length; i++) {
                var el = this._fbPool[i]
                if (i >= count) {
                    el.style.display = "none"
                    continue
                }
                var s = first + i
                var item = list[mod(s, n)]
                if (el.getAttribute("src") !== item.src) el.setAttribute("src", item.src)
                var x = (s - this._pos) * L.step
                // Images on screen are described with their alt text; the extra
                // ones kept just outside the edges (for the loop) are hidden from
                // screen readers so nothing is read twice.
                var onScreen = Math.abs(x) - L.cardW / 2 < L.half
                var alt = onScreen ? item.alt || "" : ""
                if (el.alt !== alt) el.alt = alt
                if (onScreen) el.removeAttribute("aria-hidden")
                else el.setAttribute("aria-hidden", "true")
                var a = Math.min(Math.abs(x) / Math.max(1, L.half, L.step * 1.5), 1.25)
                var b = c["edge-blur"] * Math.pow(a, 1.6)
                el.style.display = "block"
                el.style.width = L.cardW + "px"
                el.style.height = L.cardH + "px"
                el.style.marginLeft = -L.cardW / 2 + "px"
                el.style.marginTop = -L.cardH / 2 + "px"
                el.style.borderRadius = c.radius + "px"
                el.style.transform = "translateX(" + x + "px) scaleY(" + (1 + (c["edge-stretch"] / 100) * a * a * 0.5) + ")"
                el.style.filter = b > 0.2 ? "blur(" + b.toFixed(1) + "px)" : "none"
            }
            return true
        }
    }

    customElements.define("edge-blur-carousel", EdgeBlurCarousel)
})()
