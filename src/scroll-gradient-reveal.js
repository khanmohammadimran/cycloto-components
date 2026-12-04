/*!
 * Scroll Gradient Reveal — by Cycloto · https://cycloto.com
 * Version 1.0 · Nov 2026
 *
 * A scroll-driven "rising hill" gradient. The section starts as one calm
 * solid colour. As you scroll, a soft hill of colour rises from the bottom
 * of the screen: its edge is a smooth blurred band of your gradient colours
 * and its inside is the "after" colour. One scroll-wheel click shows a faint
 * glow; keep scrolling and the hill grows until it fills the screen.
 * The screen stays pinned (sticky) while this happens. Optional text before
 * and after the reveal. Works on any website: Webflow, WordPress, Shopify,
 * Squarespace or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("scroll-gradient-reveal")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "scroll-length": 3, // how many screens of scrolling the reveal lasts
        "wave-height": 0.6, // hill height (0 = flat, 1.5 = very tall)
        "wave-width": 0.25, // hill width (0.05 = narrow spike, 1 = wide dome)
        "wave-position": 0.5, // 0 = left edge, 0.5 = middle, 1 = right edge
        "softness": 0.38, // how wide the coloured edge is (0.05 – 1)
        "grain": 4, // film grain, also hides colour banding (0 – 20)
        "smoothness": 0.12, // how gently it follows your scrolling (0 – 0.95)
        "font-size": 56, // px, screens 1200px wide or more
        "tablet-font-size": 48, // px, 810px – 1199px
        "phone-font-size": 34, // px, below 810px
        "font-weight": 600,
    }
    var STR = {
        "before-color": "#F7F3F0",
        "gradient": "#F1E3DC, #D9A48C, #B0603F, #5E2A1B", // up to 6, comma separated
        "after-color": "#120A07",
        "show-before-text": "true",
        "before-text": "Scroll to",
        "before-text-2": "reveal the glow",
        "before-text-color": "#1A0F0B",
        "before-text-color-2": "rgba(26, 15, 11, 0.45)",
        "before-position": "center",
        "show-after-text": "true",
        "after-text": "For more",
        "after-text-2": "cycloto.com",
        "after-text-color": "#F3F5F9",
        "after-text-color-2": "rgba(243, 245, 249, 0.5)",
        "after-position": "center",
        "font-family": "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
        "letter-spacing": "-0.06em",
        "line-height": "1.05",
    }
    var POSITIONS = ["top-left", "top-center", "center", "bottom-left", "bottom-center"]
    var MAX_COLORS = 8 // before + up to 6 gradient colours + after

    // ---------- Small helpers ----------
    function clamp01(v) {
        return Math.min(1, Math.max(0, v))
    }
    function smooth(a, b, v) {
        var t = clamp01((v - a) / (b - a))
        return t * t * (3 - 2 * t)
    }
    // The gradient uses the first 85% of the scroll; the last 15% is a calm
    // hold on the after colour so the after text can be read.
    function revealOf(raw) {
        return clamp01(raw / 0.85)
    }

    // Turn any CSS colour into [r, g, b] numbers between 0 and 1.
    var colorCtx = null
    function toRGB(input) {
        var str = String(input || "#000").trim()
        if (!colorCtx) colorCtx = document.createElement("canvas").getContext("2d")
        if (colorCtx) {
            colorCtx.fillStyle = "#000"
            colorCtx.fillStyle = str
            str = String(colorCtx.fillStyle)
        }
        if (str[0] === "#") {
            var n = parseInt(str.slice(1, 7), 16)
            return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
        }
        var nums = str.match(/[\d.]+/g)
        if (nums && nums.length >= 3) return [+nums[0] / 255, +nums[1] / 255, +nums[2] / 255]
        return [0, 0, 0]
    }

    // ---------- The shader (runs on the graphics card) ----------
    var VERT = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}"
    var FRAG = [
        "precision highp float;",
        "uniform vec2 uRes;",
        "uniform float uP;", // reveal progress 0..1
        "uniform vec3 uCol[" + MAX_COLORS + "];",
        "uniform float uCount;", // how many colours are used
        "uniform float uAmp;", // hill height
        "uniform float uWidth;", // hill width
        "uniform float uCenter;", // hill left/right position
        "uniform float uBand;", // softness of the coloured edge
        "uniform float uGrain;", // film grain
        "float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}",
        // Walk through the colour list: 0 = before colour, 1 = after colour.
        "vec3 ramp(float t){",
        "  float seg=t*(uCount-1.0);",
        "  vec3 c=uCol[0];",
        "  for(int i=1;i<" + MAX_COLORS + ";i++){",
        "    if(float(i)<uCount){",
        "      float k=clamp(seg-float(i-1),0.0,1.0);",
        "      c=mix(c,uCol[i],k);",
        "    }",
        "  }",
        "  return c;",
        "}",
        "void main(){",
        "  vec2 uv=gl_FragCoord.xy/uRes;", // (0,0) = bottom-left
        "  float p=clamp(uP,0.0,1.0);",
        // The hill grows quickly at first (one scroll click shows a glow)...
        "  float g=clamp(p/0.5,0.0,1.0);",
        "  float grow=1.0-(1.0-g)*(1.0-g);",
        // ...while the whole thing rises slowly, then faster, to cover the screen.
        "  float rise=p*p*(3.0-2.0*p);",
        "  rise=pow(rise,1.35);",
        // On tall (portrait) screens, widen the hill so it doesn't look like a spike.
        "  float aspect=uRes.x/uRes.y;",
        "  float w=uWidth*clamp(1.6/aspect,1.0,1.9);",
        "  float a=(uv.x-uCenter)/max(w,0.01);",
        "  float bell=exp(-a*a);",
        "  float edge=rise*(1.0+uBand+0.02)+uAmp*grow*bell;",
        "  float t=clamp((edge-uv.y)/max(uBand,0.001),0.0,1.0);",
        "  t=t*t*(3.0-2.0*t);",
        "  vec3 col=ramp(t);",
        "  col+=(hash(gl_FragCoord.xy+fract(uP*97.0))-0.5)*(uGrain/255.0);",
        "  gl_FragColor=vec4(col,1.0);",
        "}",
    ].join("\n")

    // ---------- Styles inside the component ----------
    var CSS = [
        ":host{display:block;position:relative;width:100%}",
        ".track{position:relative;width:100%}",
        // 100lvh = full screen height even when a phone's address bar hides
        ".stage{position:sticky;top:0;width:100%;height:100vh;height:100lvh;overflow:hidden}",
        "canvas{position:absolute;inset:0;width:100%;height:100%;display:block}",
        ".fade{position:absolute;inset:0;opacity:0}",
        ".label{position:absolute;pointer-events:none;will-change:opacity,transform;",
        "  font-family:var(--sgr-font);font-weight:var(--sgr-weight);font-size:var(--sgr-size);",
        "  letter-spacing:var(--sgr-spacing);line-height:var(--sgr-line)}",
        ".label p{margin:0}",
        ".label[hidden]{display:none}",
        "@media (max-width:1199px){.label{font-size:var(--sgr-size-tablet)}}",
        "@media (max-width:809px){.label{font-size:var(--sgr-size-phone)}}",
    ].join("\n")

    // ---------- The component ----------
    class ScrollGradientReveal extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR))
        }

        constructor() {
            super()
            this._shown = 0 // progress currently drawn
            this._target = 0 // progress the scroll position asks for
            this._raf = 0
            this._visible = true
            this._gl = null
            var root = this.attachShadow({ mode: "open" })
            root.innerHTML =
                "<style>" + CSS + "</style>" +
                '<div class="track"><div class="stage">' +
                '<canvas aria-hidden="true"></canvas><div class="fade"></div>' +
                '<div class="label before"><p class="l1"></p><p class="l2"></p></div>' +
                '<div class="label after"><p class="l1"></p><p class="l2"></p></div>' +
                "</div></div>"
            this._track = root.querySelector(".track")
            this._stage = root.querySelector(".stage")
            this._canvas = root.querySelector("canvas")
            this._fade = root.querySelector(".fade")
            this._before = root.querySelector(".before")
            this._after = root.querySelector(".after")
            this._onScroll = this._kick.bind(this)
            this._tick = this._tick.bind(this)
        }

        // Read one setting, falling back to its default.
        _num(name) {
            var v = parseFloat(this.getAttribute(name))
            return isFinite(v) ? v : NUM[name]
        }
        _str(name) {
            var v = this.getAttribute(name)
            return v === null ? STR[name] : v
        }

        connectedCallback() {
            this._reduce =
                window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
            this._setupGL()
            this._applySettings()
            var self = this
            this._io = new IntersectionObserver(function (entries) {
                self._visible = entries[0].isIntersecting
                if (self._visible) self._kick()
            })
            this._io.observe(this)
            this._ro = new ResizeObserver(function () {
                self._draw()
                self._kick()
            })
            this._ro.observe(this._stage)
            window.addEventListener("scroll", this._onScroll, { passive: true })
            window.addEventListener("resize", this._onScroll)
            this._read()
            this._shown = this._target
            this._tick()
        }

        disconnectedCallback() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this._io) this._io.disconnect()
            if (this._ro) this._ro.disconnect()
            if (this._raf) cancelAnimationFrame(this._raf)
            this._raf = 0
            if (this._gl) {
                var lose = this._gl.ctx.getExtension("WEBGL_lose_context")
                if (lose) lose.loseContext()
                this._gl = null
            }
        }

        attributeChangedCallback() {
            if (this.isConnected) {
                this._applySettings()
                this._kick()
            }
        }

        // Copy the attributes into the canvas, text and styles.
        _applySettings() {
            var colors = [this._str("before-color")]
                .concat(
                    this._str("gradient")
                        .split(",")
                        .map(function (c) {
                            return c.trim()
                        })
                        .filter(Boolean)
                        .slice(0, MAX_COLORS - 2)
                )
                .concat([this._str("after-color")])
            var data = new Float32Array(MAX_COLORS * 3)
            colors.forEach(function (c, i) {
                data.set(toRGB(c), i * 3)
            })
            this._colors = data
            this._count = colors.length

            this._stage.style.background = this._str("before-color")
            this._fade.style.background = this._str("after-color")
            this._track.style.height = Math.max(1.5, this._num("scroll-length")) * 100 + "vh"

            var s = this.style
            s.setProperty("--sgr-font", this._str("font-family"))
            s.setProperty("--sgr-weight", String(this._num("font-weight")))
            s.setProperty("--sgr-size", this._num("font-size") + "px")
            s.setProperty("--sgr-size-tablet", this._num("tablet-font-size") + "px")
            s.setProperty("--sgr-size-phone", this._num("phone-font-size") + "px")
            s.setProperty("--sgr-spacing", this._str("letter-spacing"))
            s.setProperty("--sgr-line", this._str("line-height"))

            this._label(this._before, "before")
            this._label(this._after, "after")
            this._draw()
        }

        // Fill in one text label and place it.
        _label(el, which) {
            var t1 = this._str(which + "-text")
            var t2 = this._str(which + "-text-2")
            var show = this._str("show-" + which + "-text") !== "false"
            el.hidden = !show || (!t1 && !t2)
            var p1 = el.querySelector(".l1")
            var p2 = el.querySelector(".l2")
            p1.textContent = t1
            p2.textContent = t2
            p1.hidden = !t1
            p2.hidden = !t2
            p1.style.color = this._str(which + "-text-color")
            p2.style.color = this._str(which + "-text-color-2")

            var pos = this._str(which + "-position")
            if (POSITIONS.indexOf(pos) < 0) pos = "center"
            var isCenter = pos === "center"
            var isTop = pos.indexOf("top") === 0
            var midX = isCenter || pos.slice(-6) === "center"
            var pad = "clamp(20px, 3.5vw, 48px)"
            var st = el.style
            st.left = midX ? "50%" : pad
            st.right = midX ? "auto" : pad
            st.top = isCenter ? "50%" : isTop ? pad : "auto"
            st.bottom = !isCenter && !isTop ? pad : "auto"
            st.textAlign = midX ? "center" : "left"
            st.maxWidth = midX ? "90%" : ""
            st.width = midX ? "max-content" : ""
            el._base = "translate(" + (midX ? "-50%" : "0") + "," + (isCenter ? "-50%" : "0") + ")"
        }

        // Set up WebGL once. Falls back to a simple fade if it isn't available.
        _setupGL() {
            if (this._gl || this._noGL) return
            var canvas = this._canvas
            var ctx = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false })
            if (!ctx) return this._fallback()
            function make(type, src) {
                var sh = ctx.createShader(type)
                ctx.shaderSource(sh, src)
                ctx.compileShader(sh)
                return sh
            }
            var prog = ctx.createProgram()
            ctx.attachShader(prog, make(ctx.VERTEX_SHADER, VERT))
            ctx.attachShader(prog, make(ctx.FRAGMENT_SHADER, FRAG))
            ctx.linkProgram(prog)
            if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) return this._fallback()
            ctx.useProgram(prog)
            ctx.bindBuffer(ctx.ARRAY_BUFFER, ctx.createBuffer())
            ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW)
            var loc = ctx.getAttribLocation(prog, "aPos")
            ctx.enableVertexAttribArray(loc)
            ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0)
            var u = {}
            ;["uRes", "uP", "uCol", "uCount", "uAmp", "uWidth", "uCenter", "uBand", "uGrain"].forEach(function (n) {
                u[n] = ctx.getUniformLocation(prog, n)
            })
            this._gl = { ctx: ctx, u: u }
            var self = this
            canvas.addEventListener("webglcontextlost", function (e) {
                e.preventDefault()
                self._gl = null
            })
            canvas.addEventListener("webglcontextrestored", function () {
                self._setupGL()
                self._draw()
            })
        }
        _fallback() {
            this._noGL = true
            this._canvas.style.display = "none"
        }

        // Draw one frame at the current progress.
        _draw() {
            var reveal = revealOf(this._shown)
            if (this._noGL) this._fade.style.opacity = String(reveal)
            var g = this._gl
            if (!g || !this._colors) return
            var canvas = this._canvas
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5)
            var w = Math.max(1, Math.round(canvas.clientWidth * dpr))
            var h = Math.max(1, Math.round(canvas.clientHeight * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            var c = g.ctx
            c.viewport(0, 0, w, h)
            c.uniform2f(g.u.uRes, w, h)
            c.uniform1f(g.u.uP, reveal)
            c.uniform3fv(g.u.uCol, this._colors)
            c.uniform1f(g.u.uCount, this._count)
            c.uniform1f(g.u.uAmp, this._num("wave-height"))
            c.uniform1f(g.u.uWidth, this._num("wave-width"))
            c.uniform1f(g.u.uCenter, this._num("wave-position"))
            c.uniform1f(g.u.uBand, Math.max(0.02, this._num("softness")))
            c.uniform1f(g.u.uGrain, this._num("grain"))
            c.drawArrays(c.TRIANGLES, 0, 3)
        }

        // Fade and slide the text labels.
        _moveText() {
            var reveal = revealOf(this._shown)
            var out = smooth(0.12, 0.45, reveal)
            var inn = smooth(0.78, 1.0, reveal)
            this._place(this._before, 1 - out, -out * 24, out * 6)
            this._place(this._after, inn, (1 - inn) * 24, (1 - inn) * 6)
        }
        _place(el, opacity, shift, blur) {
            el.style.opacity = String(opacity)
            el.style.transform = (el._base || "") + " translateY(" + shift + "px)"
            el.style.filter = blur > 0.05 ? "blur(" + blur + "px)" : "none"
        }

        // Work out how far through the section the page has scrolled.
        _read() {
            var rect = this._track.getBoundingClientRect()
            var total = rect.height - this._stage.offsetHeight
            this._target = total > 0 ? clamp01(-rect.top / total) : 0
        }

        _kick() {
            if (!this._visible) return
            this._read()
            if (!this._raf) this._raf = requestAnimationFrame(this._tick)
        }

        _tick() {
            this._raf = 0
            // Ease the drawn value toward the real scroll value.
            var k = this._reduce ? 1 : 1 - clamp01(this._num("smoothness")) * 0.9
            var diff = this._target - this._shown
            this._shown = Math.abs(diff) < 0.0005 ? this._target : this._shown + diff * k
            this._draw()
            this._moveText()
            if (this._shown !== this._target) this._raf = requestAnimationFrame(this._tick)
        }
    }

    customElements.define("scroll-gradient-reveal", ScrollGradientReveal)
})()
