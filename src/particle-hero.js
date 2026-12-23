/*!
 * Particle Hero — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * An animated hero section where your image, photo or logo is drawn with
 * thousands of glowing dots. On load the dots fly in and assemble the
 * picture, the mouse (or a finger) pushes them aside and they drift back,
 * a click sends out a shock wave, and scrolling down breaks the picture
 * into dust. The dots spread freely past the edges of the hero and fade
 * out softly, so no box shows. Your headline, text and buttons sit beside it (or on top of
 * it) as normal HTML, so search engines read them. Can also remove a
 * plain photo background, so only the subject turns into dots.
 * Works on any website. No libraries needed.
 *
 * Put one <img> inside the tag (the picture to draw) and your headline,
 * text and buttons after it. The image must allow cross-origin use
 * (Unsplash, jsDelivr, Framer and most CDNs do); if not, the plain image
 * is shown instead.
 *
 * Accessibility: the dots are decorative (aria-hidden); the image's alt
 * text stays on the page. With "Reduce motion" turned on the picture is
 * drawn still, without the intro, mouse or scroll effects. It pauses off
 * screen and while the tab is in the background.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("particle-hero")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "particles": 14000, // how many dots on a computer (phones use about half)
        "dot-size": 80, // %, dot size compared to the space between dots (20–200)
        "image-scale": 100, // %, size of the picture inside its area (20–150)
        "brightness": 125, // %, brightness of the dots (50–250)
        "edge-fade": 25, // %, soft fade at the picture's edges so no hard box shows (0–60)
        "tolerance": 18, // %, remove-background: how close to the corner colour a pixel must be to go (1–60)
        "radius": 120, // px, how far the mouse reaches
        "force": 100, // %, how hard the mouse pushes (0–300)
        "return-speed": 100, // %, how fast dots spring back home (20–300)
        "drift": 0.4, // px, gentle floating of every dot at rest (0 = still)
        "intro-duration": 2.2, // seconds the dots take to assemble on load
        "text-delay": 0.5, // seconds before the text fades in
        "height": 100, // vh, height of the hero (it never gets shorter than its text)
    }
    var STR = {
        "layout": "split", // "split" = text left, picture right · "center" = picture behind centred text
        "intro": "scatter", // "scatter", "rise", "explode" or "none"
        "hover": "repel", // "repel", "swirl" or "none"
        "color-mode": "image", // "image" = the picture's own colours · "solid" · "gradient"
        "color": "#ffffff", // dot colour for "solid", first colour for "gradient"
        "color-2": "#4F7CFF", // second colour for "gradient"
        "accent": "#4F7CFF", // colour dots light up with near the mouse
        "background": "transparent", // hero background (any CSS colour or gradient)
        "scrim": "rgba(0, 0, 0, 0.72)", // layout="center": soft shade behind the text so it stays readable ("none" to turn off)
    }
    var BOOL = {
        "remove-background": false, // true = skip pixels that match the picture's corner colour (plain backdrops)
        "size-by-brightness": true, // true = brighter parts get bigger dots, like a halftone print
        "glow": true, // true = dots add up into a glow (best on dark backgrounds)
        "click-burst": true, // true = a click or tap sends a shock wave through the dots
        "scroll-dissolve": true, // true = the picture breaks into dust as you scroll past
    }

    var MOTION_QUERY = "(prefers-reduced-motion: reduce)"

    var CSS =
        ":host{display:block;position:relative;overflow:visible;box-sizing:border-box;isolation:isolate}" +
        ":host([hidden]){display:none}" +
        "canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;z-index:0}" +
        ".grid{position:relative;z-index:1;overflow:hidden;display:grid;box-sizing:border-box;min-height:inherit;height:100%;" +
        "padding:clamp(24px,6vw,96px);gap:clamp(24px,4vw,64px);align-items:center}" +
        ".split{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}" +
        ".center{grid-template-columns:1fr;justify-items:center;text-align:center}" +
        ".center .stage{position:absolute;inset:clamp(16px,4vw,48px)}" +
        ".center .text{position:relative;max-width:820px}" +
        ".center .text::before{content:'';position:absolute;inset:-22% -18%;z-index:-1;background:radial-gradient(closest-side,var(--ph-scrim) 35%,transparent);pointer-events:none}" +
        ".center ::slotted(*){margin-left:auto!important;margin-right:auto!important}" +
        ".stage{pointer-events:none;align-self:stretch;min-height:280px;position:relative}" +
        ".fallback{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:none}" +
        ".nogl .fallback{display:block}" +
        ".text{opacity:0;transform:translateY(18px);transition:opacity .9s ease,transform .9s cubic-bezier(.2,.8,.2,1)}" +
        ".text.in{opacity:1;transform:none}" +
        "::slotted(img){display:none!important}" +
        "@media (max-width:760px){.split{grid-template-columns:1fr;grid-template-rows:auto minmax(260px,1fr);align-items:start}" +
        ".split .stage{grid-row:1;min-height:42vh}.split .text{grid-row:2}}" +
        "@media (prefers-reduced-motion:reduce){.text{transition:none}}"

    var VERT =
        "attribute vec2 aPos;attribute vec2 aHome;attribute vec3 aCol;attribute float aSize;attribute float aDelay;" +
        "uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform float uFade;uniform vec2 uMouse;" +
        "uniform float uRadius;uniform vec3 uAccent;uniform vec4 uPad;uniform float uSoft;varying vec3 vCol;varying float vA;" +
        "void main(){vec2 c=(aPos+uPad.xy)/(uRes+uPad.xy+uPad.zw)*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);" +
        "float a=clamp((uTime-aDelay)/0.7,0.0,1.0);" +
        "float h=1.0-smoothstep(0.0,uRadius,distance(aPos,uMouse));h*=h;" +
        // Dots that left their place fade out softly before the edge of the drawing area
        "vec2 q=clamp(1.0-min(aPos+uPad.xy,uRes+uPad.zw-aPos)/uSoft,0.0,1.0);" +
        "float e=mix(1.0,1.0-smoothstep(0.0,1.0,length(q)),smoothstep(4.0,48.0,distance(aPos,aHome)));" +
        "vCol=mix(aCol,uAccent,h*0.85);vA=a*uFade*e;gl_PointSize=max(1.0,aSize*uDpr*(1.0+h*0.5));}"
    var FRAG =
        "precision mediump float;varying vec3 vCol;varying float vA;" +
        "void main(){vec2 p=gl_PointCoord*2.0-1.0;float r=dot(p,p);if(r>1.0)discard;" +
        "float s=(1.0-smoothstep(0.35,1.0,r))*vA;gl_FragColor=vec4(vCol*s,s);}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }

    // How far the dots may fly outside the hero on each side: [left, top, right, bottom].
    // Stops at the first parent that hides its overflow and at the page edge, so the
    // page never gets a sideways scrollbar.
    function spreadRoom(host, r) {
        var want = Math.round(clamp(Math.max(r.width, r.height) * 0.35, 80, window.innerWidth < 810 ? 140 : 300))
        var page = document.body.getBoundingClientRect()
        var left = 0, right = document.documentElement.clientWidth
        var top = page.top, bottom = Math.max(page.bottom, r.bottom)
        for (var el = host.parentElement; el && el !== document.body; el = el.parentElement) {
            var cs = getComputedStyle(el), b = el.getBoundingClientRect()
            if (cs.overflowX !== "visible") {
                left = Math.max(left, b.left)
                right = Math.min(right, b.right)
            }
            if (cs.overflowY !== "visible") {
                top = Math.max(top, b.top)
                bottom = Math.min(bottom, b.bottom)
            }
        }
        var room = function (v) {
            return Math.floor(clamp(v, 0, want))
        }
        return [room(r.left - left), room(r.top - top), room(right - r.right), room(bottom - r.bottom)]
    }

    // Any CSS colour → [r, g, b] in 0–1
    var colorCtx = null
    function parseColor(str, fallback) {
        try {
            if (!colorCtx) {
                var cv = document.createElement("canvas")
                cv.width = cv.height = 1
                colorCtx = cv.getContext("2d", { willReadFrequently: true })
            }
            colorCtx.clearRect(0, 0, 1, 1)
            colorCtx.fillStyle = fallback
            colorCtx.fillStyle = str
            colorCtx.fillRect(0, 0, 1, 1)
            var d = colorCtx.getImageData(0, 0, 1, 1).data
            return [d[0] / 255, d[1] / 255, d[2] / 255]
        } catch (e) {
            return [1, 1, 1]
        }
    }

    // Small repeatable random numbers, so the same picture always scatters the same way
    function rng(seed) {
        return function () {
            seed = (seed * 1664525 + 1013904223) >>> 0
            return seed / 4294967296
        }
    }

    function compile(gl, type, src) {
        var s = gl.createShader(type)
        gl.shaderSource(s, src)
        gl.compileShader(s)
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }

    // ---------- The element ----------
    class ParticleHero extends HTMLElement {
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
            if (c.layout !== "center") c.layout = "split"
            this.c = c
        }

        connectedCallback() {
            if (!this._root) {
                this.readConfig()
                this._root = this.attachShadow({ mode: "open" })
                this._root.innerHTML =
                    "<style>" + CSS + "</style>" +
                    '<canvas aria-hidden="true"></canvas>' +
                    '<div class="grid" part="grid"><div class="text" part="text"><slot></slot></div>' +
                    '<div class="stage" part="stage"><img class="fallback" alt="" aria-hidden="true"></div></div>'
                this.canvas = this._root.querySelector("canvas")
                this.grid = this._root.querySelector(".grid")
                this.stage = this._root.querySelector(".stage")
                this.textEl = this._root.querySelector(".text")
                this.fallback = this._root.querySelector(".fallback")
                this.n = 0
                this.mouse = { x: -1e5, y: -1e5, tx: -1e5, ty: -1e5, on: false }
                this.visible = false
                this.fade = 1
                this._tick = this.tick.bind(this)
                this._onMove = this.onMove.bind(this)
                this._onTouch = this.onTouch.bind(this)
                this._onLeave = this.onLeave.bind(this)
                this._onDown = this.onDown.bind(this)
                this._onScroll = this.onScroll.bind(this)
                this._onResize = this.onResize.bind(this)
                this._onSlot = this.loadImage.bind(this)
                this._root.querySelector("slot").addEventListener("slotchange", this._onSlot)
                this.applyLayout()
            }
            try {
                this.mq = window.matchMedia(MOTION_QUERY)
                this.reduce = this.mq.matches
            } catch (e) {
                this.reduce = false
            }
            this.initGL()
            this.listen()
            this.loadImage()
        }

        disconnectedCallback() {
            this.unlisten()
            this.stop()
            if (this.textTimer) clearTimeout(this.textTimer)
        }

        attributeChangedCallback(name) {
            if (!this._root) return
            this.readConfig()
            this.applyLayout()
            if (name === "scrim") return
            if (name === "background" || name === "layout" || name === "height") return this.queueRebuild()
            if (name === "accent" || name === "radius" || name === "force" || name === "return-speed" ||
                name === "drift" || name === "hover" || name === "glow" || name === "click-burst" ||
                name === "scroll-dissolve" || name === "text-delay" || name === "intro-duration" || name === "intro") return
            this.queueRebuild()
        }

        applyLayout() {
            var c = this.c
            this.grid.className = "grid " + c.layout
            this.style.background = c.background
            this.grid.style.setProperty("--ph-scrim", c.scrim === "none" ? "transparent" : c.scrim)
            this.style.minHeight = clamp(c.height, 20, 200) + "vh"
            this.accentRGB = parseColor(c.accent, "#4F7CFF")
        }

        // ---------- WebGL ----------
        initGL() {
            if (this.gl) return
            var gl = null
            try {
                gl = this.canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false })
            } catch (e) {}
            if (!gl) return this.noGL()
            var vs = compile(gl, gl.VERTEX_SHADER, VERT)
            var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
            if (!vs || !fs) return this.noGL()
            var p = gl.createProgram()
            gl.attachShader(p, vs)
            gl.attachShader(p, fs)
            gl.linkProgram(p)
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return this.noGL()
            this.gl = gl
            this.prog = p
            this.loc = {}
            var names = ["aPos", "aHome", "aCol", "aSize", "aDelay"]
            for (var i = 0; i < names.length; i++) this.loc[names[i]] = gl.getAttribLocation(p, names[i])
            var uni = ["uRes", "uDpr", "uTime", "uFade", "uMouse", "uRadius", "uAccent", "uPad", "uSoft"]
            for (i = 0; i < uni.length; i++) this.loc[uni[i]] = gl.getUniformLocation(p, uni[i])
            this.posBuf = gl.createBuffer()
            this.attrBuf = gl.createBuffer()
            this.homeBuf = gl.createBuffer()
            this.grid.classList.remove("nogl")
        }

        noGL() {
            this.gl = null
            this.grid.classList.add("nogl")
        }

        // ---------- The picture ----------
        loadImage() {
            var img = this.querySelector("img")
            var src = img ? img.currentSrc || img.src : ""
            if (!src) return
            this.fallback.src = src
            if (src === this.src && this.pic) return
            this.src = src
            var self = this
            var pic = new Image()
            pic.crossOrigin = "anonymous"
            pic.decoding = "async"
            pic.onload = function () {
                if (self.src !== src) return
                self.pic = pic
                self.started = false
                self.rebuild()
            }
            pic.onerror = function () {
                self.noGL()
                self.showText()
            }
            pic.src = src
        }

        queueRebuild() {
            var self = this
            if (this.rebuildTimer) clearTimeout(this.rebuildTimer)
            this.rebuildTimer = setTimeout(function () {
                self.rebuildTimer = 0
                self.rebuild()
            }, 120)
        }

        // Turn the picture into dots: one dot per cell of an even grid over the picture
        rebuild() {
            var c = this.c
            var pic = this.pic
            if (!pic || !this.gl) {
                this.showText()
                return
            }
            var host = this.getBoundingClientRect()
            var W = Math.max(1, host.width), H = Math.max(1, host.height)
            this.W = W
            this.H = H
            this.dpr = Math.min(2, window.devicePixelRatio || 1)
            // The canvas is larger than the hero, so dots can fly past its edges
            var pad = (this.pad = this.reduce ? [0, 0, 0, 0] : spreadRoom(this, host))
            var cw = W + pad[0] + pad[2], chh = H + pad[1] + pad[3]
            this.canvas.width = Math.round(cw * this.dpr)
            this.canvas.height = Math.round(chh * this.dpr)
            var cst = this.canvas.style
            cst.left = -pad[0] + "px"
            cst.top = -pad[1] + "px"
            cst.width = cw + "px"
            cst.height = chh + "px"

            // Where the picture goes: inside the stage, kept in proportion
            var st = this.stage.getBoundingClientRect()
            var sw = Math.max(40, st.width), sh = Math.max(40, st.height)
            var iw = pic.naturalWidth || 1, ih = pic.naturalHeight || 1
            var fit = Math.min(sw / iw, sh / ih) * clamp(c["image-scale"], 20, 150) / 100
            var pw = iw * fit, ph = ih * fit
            var ox = st.left - host.left + (sw - pw) / 2
            var oy = st.top - host.top + (sh - ph) / 2

            var want = clamp(c.particles, 500, 60000) * (W < 760 ? 0.5 : 1)
            var gap = Math.max(2, Math.sqrt((pw * ph) / want))
            var cols = Math.max(2, Math.floor(pw / gap)), rows = Math.max(2, Math.floor(ph / gap))
            var data
            try {
                var cv = document.createElement("canvas")
                cv.width = cols
                cv.height = rows
                var cx = cv.getContext("2d", { willReadFrequently: true })
                cx.imageSmoothingQuality = "high"
                cx.drawImage(pic, 0, 0, cols, rows)
                data = cx.getImageData(0, 0, cols, rows).data
            } catch (e) {
                // The image server does not allow reading its pixels: show the plain image
                this.noGL()
                this.showText()
                return
            }

            // Background colour to remove: the average of the four corners
            var bg = null
            if (c["remove-background"]) {
                bg = [0, 0, 0]
                var corners = [0, cols - 1, (rows - 1) * cols, rows * cols - 1]
                for (var q = 0; q < 4; q++) for (var ch = 0; ch < 3; ch++) bg[ch] += data[corners[q] * 4 + ch] / 4
            }
            var tol = clamp(c.tolerance, 1, 60) / 100 * 441
            var fadeE = clamp(c["edge-fade"], 0, 60) / 100
            var mode = c["color-mode"]
            var c1 = parseColor(c.color, "#ffffff"), c2 = parseColor(c["color-2"], "#4F7CFF")
            var dot = gap * clamp(c["dot-size"], 20, 200) / 100
            var byBright = c["size-by-brightness"]
            var boost = clamp(c.brightness, 50, 250) / 100
            var jit = rng(cols * 31 + rows)

            var max = cols * rows
            var home = new Float32Array(max * 2)
            var attr = new Float32Array(max * 5)
            var n = 0, x, y, i
            for (y = 0; y < rows; y++) {
                for (x = 0; x < cols; x++) {
                    i = (y * cols + x) * 4
                    var a = data[i + 3] / 255
                    if (a < 0.1) continue
                    var r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255
                    if (bg) {
                        var dr = data[i] - bg[0], dg = data[i + 1] - bg[1], db = data[i + 2] - bg[2]
                        if (Math.sqrt(dr * dr + dg * dg + db * db) < tol) continue
                    }
                    // Soft oval fade towards the edges of the picture
                    var e = 1
                    if (fadeE > 0) {
                        var ux = (x + 0.5) / cols * 2 - 1, uy = (y + 0.5) / rows * 2 - 1
                        var d = Math.max(Math.abs(ux), Math.abs(uy)) * 0.55 + Math.sqrt(ux * ux + uy * uy) * 0.45
                        e = clamp((1 - d) / fadeE, 0, 1)
                        if (e <= 0.02) continue
                    }
                    var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
                    var size = dot * (byBright ? 0.3 + 0.85 * Math.pow(lum, 0.8) : 1) * (0.4 + 0.6 * e) * a
                    if (size < 0.6) continue
                    var col
                    if (mode === "solid") col = c1
                    else if (mode === "gradient") {
                        var t = x / Math.max(1, cols - 1)
                        col = [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]
                    } else col = [r, g, b]
                    var k = e * boost * (mode === "image" ? 1 : 0.35 + 0.65 * lum)
                    // A little random offset, so the dots look like sand rather than a screen grid
                    home[n * 2] = ox + (x + 0.2 + jit() * 0.6) * (pw / cols)
                    home[n * 2 + 1] = oy + (y + 0.2 + jit() * 0.6) * (ph / rows)
                    attr[n * 5] = col[0] * k
                    attr[n * 5 + 1] = col[1] * k
                    attr[n * 5 + 2] = col[2] * k
                    attr[n * 5 + 3] = size
                    n++
                }
            }
            this.n = n
            this.home = home
            this.attr = attr

            // Moving state. Keep where the dots are when only the layout changed.
            var old = this.pos, oldN = this.oldN || 0
            this.pos = new Float32Array(n * 2)
            this.vel = new Float32Array(n * 2)
            this.phase = new Float32Array(n)
            this.scat = new Float32Array(n * 2)
            var rand = rng(n * 7 + cols)
            for (i = 0; i < n; i++) {
                this.phase[i] = rand() * 6.283
                var ang = rand() * 6.283, mag = 0.3 + rand() * 0.7
                this.scat[i * 2] = Math.cos(ang) * mag
                this.scat[i * 2 + 1] = Math.sin(ang) * mag - 0.6
            }
            var intro = this.reduce ? "none" : c.intro
            var replay = !this.started
            for (i = 0; i < n; i++) {
                var hx = home[i * 2], hy = home[i * 2 + 1], px = hx, py = hy, delay = 0
                if (replay) {
                    var u = rand(), v = rand(), w = rand()
                    if (intro === "scatter") {
                        // A round, uneven cloud: thick in the middle, thin outside
                        var ca = u * 6.283
                        var wob = 0.86 + 0.1 * Math.sin(ca * 2 + 1) + 0.07 * Math.sin(ca * 5 + 2)
                        var cr = Math.pow(v, 0.6) * (0.65 + 0.6 * rand()) * wob
                        var reach = Math.max(80, Math.max(sw, sh) * 0.25)
                        px = ox + pw / 2 + Math.cos(ca) * cr * (pw / 2 + reach)
                        py = oy + ph / 2 + Math.sin(ca) * cr * (ph / 2 + reach)
                        delay = w * 0.55 + (hx / W) * 0.45
                    } else if (intro === "rise") {
                        px = hx + (u - 0.5) * 120
                        py = H + 20 + v * H * 0.6
                        delay = (1 - hy / H) * 0.6 + w * 0.4
                    } else if (intro === "explode") {
                        var cxp = ox + pw / 2, cyp = oy + ph / 2, aa = u * 6.283, rr = Math.pow(v, 3) * 8
                        px = cxp + Math.cos(aa) * rr
                        py = cyp + Math.sin(aa) * rr
                        delay = w * 0.25
                    }
                    delay *= Math.max(0, c["intro-duration"]) * 0.6
                } else if (old && i < oldN) {
                    px = old[i * 2]
                    py = old[i * 2 + 1]
                }
                this.pos[i * 2] = px
                this.pos[i * 2 + 1] = py
                attr[i * 5 + 4] = replay ? delay : -10
            }
            this.oldN = n

            var gl = this.gl
            gl.bindBuffer(gl.ARRAY_BUFFER, this.attrBuf)
            gl.bufferData(gl.ARRAY_BUFFER, attr, gl.STATIC_DRAW)
            gl.bindBuffer(gl.ARRAY_BUFFER, this.homeBuf)
            gl.bufferData(gl.ARRAY_BUFFER, home, gl.STATIC_DRAW)
            gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
            gl.bufferData(gl.ARRAY_BUFFER, this.pos, gl.DYNAMIC_DRAW)

            if (replay) {
                this.started = true
                this.t0 = performance.now()
                this.showText()
            }
            this.onScroll()
            if (this.reduce) this.draw(1e3)
            else this.start()
        }

        showText() {
            var self = this
            if (this.textEl.classList.contains("in")) return
            if (this.textTimer) clearTimeout(this.textTimer)
            this.textTimer = setTimeout(function () {
                self.textEl.classList.add("in")
            }, this.reduce ? 0 : Math.max(0, this.c["text-delay"]) * 1000)
        }

        // ---------- Input ----------
        listen() {
            if (this.listening) return
            this.listening = true
            var self = this
            this.addEventListener("pointermove", this._onMove)
            this.addEventListener("pointerleave", this._onLeave)
            this.addEventListener("pointerdown", this._onDown)
            this.addEventListener("touchmove", this._onTouch, { passive: true })
            this.addEventListener("touchend", this._onLeave, { passive: true })
            window.addEventListener("scroll", this._onScroll, { passive: true })
            this.winW = window.innerWidth
            window.addEventListener("resize", this._onResize)
            this.io = new IntersectionObserver(function (en) {
                self.visible = en[en.length - 1].isIntersecting
                if (self.visible) self.start()
                else self.stop()
            })
            this.io.observe(this)
            if (window.ResizeObserver) {
                var first = true
                this.ro = new ResizeObserver(function () {
                    if (first) return (first = false)
                    self.queueRebuild()
                })
                this.ro.observe(this)
            }
        }

        unlisten() {
            this.listening = false
            this.removeEventListener("pointermove", this._onMove)
            this.removeEventListener("pointerleave", this._onLeave)
            this.removeEventListener("pointerdown", this._onDown)
            this.removeEventListener("touchmove", this._onTouch)
            this.removeEventListener("touchend", this._onLeave)
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onResize)
            if (this.io) this.io.disconnect()
            if (this.ro) this.ro.disconnect()
            this.io = this.ro = null
            if (this.rebuildTimer) clearTimeout(this.rebuildTimer)
        }

        // A wider or narrower window changes the free space around the hero
        onResize() {
            if (window.innerWidth === this.winW) return
            this.winW = window.innerWidth
            this.queueRebuild()
        }

        local(cx, cy) {
            var r = this.getBoundingClientRect()
            return [cx - r.left, cy - r.top]
        }

        onMove(e) {
            if (e.pointerType === "touch") return
            var p = this.local(e.clientX, e.clientY)
            this.setMouse(p[0], p[1])
        }

        onTouch(e) {
            var t = e.touches && e.touches[0]
            if (!t) return
            var p = this.local(t.clientX, t.clientY)
            this.setMouse(p[0], p[1])
        }

        setMouse(x, y) {
            var m = this.mouse
            if (!m.on) {
                m.x = x
                m.y = y
            }
            m.tx = x
            m.ty = y
            m.on = true
        }

        onLeave() {
            this.mouse.on = false
        }

        // A shock wave from the click point
        onDown(e) {
            if (!this.c["click-burst"] || this.reduce || !this.n) return
            var t = e.target
            if (t && t !== this && t.closest && t.closest("a,button,input,select,textarea,label")) return
            var p = this.local(e.clientX, e.clientY)
            var R = clamp(this.c.radius, 20, 600) * 2.6, R2 = R * R
            var pos = this.pos, vel = this.vel, power = 26 * clamp(this.c.force, 0, 300) / 100
            for (var i = 0; i < this.n; i++) {
                var dx = pos[i * 2] - p[0], dy = pos[i * 2 + 1] - p[1], d2 = dx * dx + dy * dy
                if (d2 > R2) continue
                var d = Math.sqrt(d2) + 0.01, f = (1 - d / R) * power
                vel[i * 2] += (dx / d) * f
                vel[i * 2 + 1] += (dy / d) * f
            }
            this.start()
        }

        // 0 at the top, 1 once the hero has scrolled out of view
        onScroll() {
            if (!this.c["scroll-dissolve"] || this.reduce) {
                this.scrollT = 0
                return
            }
            var r = this.getBoundingClientRect()
            this.scrollT = clamp(-r.top / Math.max(1, r.height), 0, 1)
        }

        // ---------- Animation ----------
        start() {
            if (this.raf || !this.visible || !this.n || !this.gl || this.reduce) return
            this.last = 0
            this.raf = requestAnimationFrame(this._tick)
        }

        stop() {
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
        }

        tick(now) {
            this.raf = 0
            if (!this.gl || !this.n) return
            var dt = this.last ? Math.min(50, now - this.last) : 16.7
            this.last = now
            // Slow frames are split into small steps, so the motion stays smooth and steady
            var steps = Math.max(1, Math.ceil(dt / 17))
            var f = dt / 16.7 / steps
            var c = this.c
            var time = (now - (this.t0 || now)) / 1000
            var m = this.mouse
            var ms = 1 - Math.pow(0.7, f * steps)
            m.x += (m.tx - m.x) * ms
            m.y += (m.ty - m.y) * ms
            var mx = m.on ? m.x : -1e5, my = m.on ? m.y : -1e5

            var s = this.scrollT || 0
            s = s * s // starts gently, speeds up as the hero leaves
            var spread = Math.max(this.W, this.H) * 0.55
            var k = 0.045 * clamp(c["return-speed"], 20, 300) / 100 * f
            var fr = Math.pow(0.86, f)
            var drift = Math.max(0, c.drift)
            var R = clamp(c.radius, 20, 600), R2 = R * R
            var power = c.hover === "none" ? 0 : 5 * clamp(c.force, 0, 300) / 100 * f
            var swirl = c.hover === "swirl"
            var intro = Math.max(0, c["intro-duration"])
            var pos = this.pos, vel = this.vel, home = this.home, attr = this.attr, ph = this.phase, dir = this.scat
            var tt = time * 0.9

            for (var sub = 0; sub < steps; sub++)
            for (var i = 0; i < this.n; i++) {
                var j = i * 2
                var delay = attr[i * 5 + 4]
                if (time < delay) continue
                // During the intro the spring starts soft and firms up, so dots glide in
                var grow = intro > 0 ? clamp((time - delay) / (intro * 0.5), 0, 1) : 1
                var tx = home[j], ty = home[j + 1]
                if (drift) {
                    tx += Math.sin(tt + ph[i]) * drift
                    ty += Math.cos(tt * 0.8 + ph[i] * 1.3) * drift
                }
                if (s > 0) {
                    tx += dir[j] * s * spread
                    ty += dir[j + 1] * s * spread
                }
                var x = pos[j], y = pos[j + 1]
                var vx = vel[j] + (tx - x) * k * (0.25 + 0.75 * grow)
                var vy = vel[j + 1] + (ty - y) * k * (0.25 + 0.75 * grow)
                if (power) {
                    var dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy
                    if (d2 < R2) {
                        var d = Math.sqrt(d2) + 0.01, t = 1 - d / R, p = t * t * power
                        if (swirl) {
                            vx += (-dy / d * 1.1 + dx / d * 0.35) * p
                            vy += (dx / d * 1.1 + dy / d * 0.35) * p
                        } else {
                            vx += (dx / d) * p
                            vy += (dy / d) * p
                        }
                    }
                }
                vx *= fr
                vy *= fr
                vel[j] = vx
                vel[j + 1] = vy
                pos[j] = x + vx * f
                pos[j + 1] = y + vy * f
            }
            this.fade = 1 - s * 0.95
            this.draw(time)
            this.raf = requestAnimationFrame(this._tick)
        }

        draw(time) {
            var gl = this.gl, L = this.loc, c = this.c
            if (!gl) return
            gl.viewport(0, 0, this.canvas.width, this.canvas.height)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.enable(gl.BLEND)
            if (c.glow) gl.blendFunc(gl.ONE, gl.ONE)
            else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            gl.useProgram(this.prog)
            gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pos)
            gl.enableVertexAttribArray(L.aPos)
            gl.vertexAttribPointer(L.aPos, 2, gl.FLOAT, false, 0, 0)
            gl.bindBuffer(gl.ARRAY_BUFFER, this.homeBuf)
            gl.enableVertexAttribArray(L.aHome)
            gl.vertexAttribPointer(L.aHome, 2, gl.FLOAT, false, 0, 0)
            gl.bindBuffer(gl.ARRAY_BUFFER, this.attrBuf)
            gl.enableVertexAttribArray(L.aCol)
            gl.vertexAttribPointer(L.aCol, 3, gl.FLOAT, false, 20, 0)
            gl.enableVertexAttribArray(L.aSize)
            gl.vertexAttribPointer(L.aSize, 1, gl.FLOAT, false, 20, 12)
            gl.enableVertexAttribArray(L.aDelay)
            gl.vertexAttribPointer(L.aDelay, 1, gl.FLOAT, false, 20, 16)
            gl.uniform2f(L.uRes, this.W, this.H)
            gl.uniform4f(L.uPad, this.pad[0], this.pad[1], this.pad[2], this.pad[3])
            gl.uniform1f(L.uSoft, clamp(Math.max(this.W, this.H) * 0.16, 48, 140))
            gl.uniform1f(L.uDpr, this.dpr)
            gl.uniform1f(L.uTime, time)
            gl.uniform1f(L.uFade, this.reduce ? 1 : this.fade)
            var m = this.mouse
            gl.uniform2f(L.uMouse, m.on && c.hover !== "none" ? m.x : -1e5, m.on && c.hover !== "none" ? m.y : -1e5)
            gl.uniform1f(L.uRadius, clamp(c.radius, 20, 600))
            gl.uniform3f(L.uAccent, this.accentRGB[0], this.accentRGB[1], this.accentRGB[2])
            gl.drawArrays(gl.POINTS, 0, this.n)
        }
    }

    customElements.define("particle-hero", ParticleHero)
})()
