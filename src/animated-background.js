/*!
 * Animated Background — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * Five moving backgrounds in one tag: Silk, Aurora, Liquid, Grid and Dots.
 * Pick a style, set four colors, and a flat section becomes a slow, living
 * one. A soft glow follows the mouse or finger, the edges can fade into the
 * page, and a little film grain keeps the gradients smooth. It is drawn live
 * in the browser, so there is no video to download. Works on any website.
 * No libraries needed.
 *
 * Put your section inside the tag and it shows on top of the background.
 * Already have a section? Put an empty tag with fill-parent="true" inside
 * it, and the background fills that section behind its content.
 *
 * Accessibility: the background is decorative (hidden from screen readers)
 * and never blocks clicks. With "Reduce motion" turned on it shows a still
 * picture without the glow. It pauses off screen and while the tab is in
 * the background. Browsers without WebGL get a plain gradient.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("animated-background")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "speed": 1, // how fast it moves (0 = still, 4 = fast)
        "scale": 1, // size of the shapes in silk, aurora and liquid (0.3–3)
        "strength": 1, // how strong the colors look (0–1.5)
        "grain": 0.5, // film grain (0 = none, 2 = a lot)
        "quality": 0.75, // sharpness (0.25–1); lower is lighter on phones
        "line-size": 1, // px, grid: thickness of the lines
        "line-space": 48, // px, grid: space between the lines
        "dot-size": 1.6, // px, dots: size of each dot
        "dot-space": 22, // px, dots: space between the dots
        "glow-radius": 260, // px, size of the mouse glow
        "glow-strength": 1, // how bright the mouse glow is (0–2)
    }
    var STR = {
        "look": "silk", // "silk", "aurora", "liquid", "grid" or "dots"
        "base-color": "#04050B", // background color
        "color-1": "#2440FF", // first color to blend (any CSS color)
        "color-2": "#7B5CFF", // second color to blend
        "color-3": "#00B8FF", // third color to blend, also the color of the mouse glow
        "fade": "none", // blend the edges into the page: "none", "bottom", "top-bottom" or "edges"
    }
    var BOOL = {
        "mouse-glow": true, // true = a soft light follows the mouse or finger
        "animate": true, // false = a still background (the mouse glow still works)
        "fill-parent": false, // true = fill the section this tag is in, behind its content
    }

    var MOTION_QUERY = "(prefers-reduced-motion: reduce)"

    var FADES = {
        "bottom": "linear-gradient(to bottom, #000 55%, transparent 100%)",
        "top-bottom": "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
        "edges": "radial-gradient(ellipse 75% 70% at 50% 50%, #000 45%, transparent 100%)",
    }

    var CSS =
        ":host{display:block;position:relative;isolation:isolate;box-sizing:border-box}" +
        ":host([hidden]){display:none}" +
        ':host([fill-parent]:not([fill-parent="false"],[fill-parent="0"])){position:absolute!important;inset:0!important;width:auto!important;height:auto!important;z-index:-1!important;pointer-events:none!important}' +
        ".bg{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:-1}" +
        "canvas{position:absolute;inset:0;width:100%;height:100%;display:block}"

    // ===== SHADERS (the same as in framer/AnimatedBackground.tsx: change both) =====
    var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

    var HEAD = [
        "precision highp float;",
        "uniform vec2 uRes;uniform float uTime;uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;",
        "uniform float uGrain;uniform float uAmount;uniform float uScale;uniform float uDpr;",
        "uniform vec2 uMouse;uniform float uMouseOn;uniform float uRadius;uniform float uSize;uniform float uGap;",
        "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
        "float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.-2.*f);",
        "return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}",
        "float fbm(vec2 p){float v=0.;float a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*noise(p);p=r*p*2.02;a*=.5;}return v;}",
        "float mglow(vec2 px){vec2 d=px-uMouse;return uMouseOn*exp(-dot(d,d)/(uRadius*uRadius));}",
        "vec3 finish(vec3 col,vec2 uv){vec2 c=uv-.5;col*=1.-.55*dot(c,c);",
        "col+=(hash(gl_FragCoord.xy+fract(uTime*7.)*91.)-.5)*uGrain*.09;return col;}",
    ].join("\n")

    var FRAG = {
        // Silk: slow folds of smoke-like fabric
        silk: [
            "void main(){vec2 uv=gl_FragCoord.xy/uRes;",
            "vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y)*(1.8/uScale);",
            "float t=uTime*.06;",
            "vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t));",
            "vec2 r=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+.8*t),fbm(p+2.6*q+vec2(8.3,2.8)-.6*t));",
            "float f=fbm(p+2.4*r);",
            "float fold=smoothstep(.15,.95,f*f*1.9+.35*r.x);",
            "float edge=pow(smoothstep(.55,.95,fold),2.);",
            "vec3 col=mix(uC0,uC1,fold*uAmount);",
            "col=mix(col,uC2,edge*.75*uAmount);",
            "col=mix(col,uC3,smoothstep(.4,.9,q.y)*.2*uAmount);",
            "col+=uC3*mglow(gl_FragCoord.xy/uDpr)*.22;",
            "gl_FragColor=vec4(finish(col,uv),1.);}",
        ].join("\n"),
        // Aurora: soft glows drifting past each other
        aurora: [
            "void main(){vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;",
            "vec2 p=vec2(uv.x*asp,uv.y);float t=uTime*.12;",
            "p+=.2*vec2(fbm(p*1.6/uScale+t),fbm(p*1.6/uScale-t+3.1))-.1;",
            "vec3 col=uC0;",
            "vec2 a=vec2(asp*(.28+.2*sin(t*.9)),.35+.2*cos(t*.7));",
            "vec2 b=vec2(asp*(.72+.18*cos(t*.8+1.)),.62+.22*sin(t*.6+2.));",
            "vec2 c=vec2(asp*(.5+.3*sin(t*.5+4.)),.12+.15*cos(t*.9+1.5));",
            "float k=5.5/(uScale*uScale);",
            "col=mix(col,uC1,exp(-dot(p-a,p-a)*k)*uAmount*.9);",
            "col=mix(col,uC2,exp(-dot(p-b,p-b)*k)*uAmount*.8);",
            "col=mix(col,uC3,exp(-dot(p-c,p-c)*k*1.4)*uAmount*.7);",
            "col=mix(col,uC3,mglow(gl_FragCoord.xy/uDpr)*.35);",
            "gl_FragColor=vec4(finish(col,uv),1.);}",
        ].join("\n"),
        // Liquid: wavy bands of colour flowing sideways
        liquid: [
            "void main(){vec2 uv=gl_FragCoord.xy/uRes;",
            "vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y)*(1.4/uScale);",
            "float t=uTime*.18;",
            "float w=fbm(p*1.3+vec2(t*.3,-t*.2));",
            "float m=mglow(gl_FragCoord.xy/uDpr);",
            "float b=p.y*2.2+.5*sin(p.x*1.8+t)+.25*sin(p.x*3.1-t*1.3)+1.6*w+m*.6;",
            "float s=.5+.5*sin(b*3.1416);",
            "float s2=.5+.5*sin(b*1.1+t*.7+1.);",
            "vec3 col=mix(uC1,uC2,smoothstep(.2,.8,s2));",
            "col=mix(col,uC3,pow(s,6.)*.7);",
            "float band=smoothstep(.15,.85,s);",
            "col=mix(uC0,col,band*uAmount);",
            "gl_FragColor=vec4(finish(col,uv),1.);}",
        ].join("\n"),
        // Grid: thin lines, slow glowing patches and a glow that follows the mouse
        grid: [
            "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 px=gl_FragCoord.xy/uDpr;",
            "vec2 res=uRes/uDpr;vec2 o=mod(res*.5,uGap);",
            "vec2 g=abs(fract((px-o)/uGap+.5)-.5)*uGap;",
            "float aa=.75/uDpr;",
            "float line=max(1.-smoothstep(uSize*.5-aa,uSize*.5+aa,g.x),1.-smoothstep(uSize*.5-aa,uSize*.5+aa,g.y));",
            "vec2 cell=floor((px-o)/uGap);",
            "float t=uTime*.25;",
            "float n=fbm(cell*.18+vec2(t,-t*.7));",
            "float pt=smoothstep(.52,.78,n)*uAmount;",
            "float m=mglow(px);",
            "vec3 col=uC0;",
            "col+=uC1*pt*.10;",
            "vec3 lc=mix(uC1*.38,uC2,pt*.85);",
            "lc=mix(lc,mix(uC3,vec3(1.),.35),m);",
            "col=mix(col,lc,line*clamp(.55+pt*.45+m*1.2,0.,1.));",
            "col+=uC1*m*.10;",
            "gl_FragColor=vec4(finish(col,uv),1.);}",
        ].join("\n"),
        // Dots: a dot grid with a gentle wave; dots near the mouse light up and grow
        dots: [
            "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 px=gl_FragCoord.xy/uDpr;",
            "vec2 res=uRes/uDpr;vec2 o=mod(res*.5,uGap)-uGap*.5;",
            "vec2 cell=floor((px-o)/uGap);vec2 c=(cell+.5)*uGap+o;",
            "float t=uTime*.6;",
            "float w=.5+.5*sin(dot(cell,vec2(.32,.21))-t*1.6+fbm(cell*.08+t*.15)*4.);",
            "float m=mglow(c);",
            "float r=uSize*(1.+.55*w*uAmount+1.4*m);",
            "float aa=.8/uDpr;",
            "float d=length(px-c);",
            "float dot1=1.-smoothstep(r-aa,r+aa,d);",
            "vec3 dc=mix(uC1,uC2,w);",
            "dc=mix(dc,mix(uC3,vec3(1.),.4),m);",
            "float b=.28+.5*w*uAmount+.9*m;",
            "vec3 col=uC0+uC1*m*.08;",
            "col=mix(col,dc,dot1*clamp(b,0.,1.));",
            "gl_FragColor=vec4(finish(col,uv),1.);}",
        ].join("\n"),
    }
    // ===== SHADERS END =====

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }

    // Starts the drawing on a canvas. Returns { redraw, stop }, or null without WebGL.
    // "live" holds the current settings and may change at any time.
    function paint(canvas, look, live) {
        var g = null
        try {
            g = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false })
        } catch (e) {}
        if (!g) return null
        var compile = function (type, src) {
            var s = g.createShader(type)
            if (!s) return null
            g.shaderSource(s, src)
            g.compileShader(s)
            return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null
        }
        var free = function () {
            var x = g.getExtension("WEBGL_lose_context")
            if (x) x.loseContext()
        }
        var vs = compile(g.VERTEX_SHADER, VERT)
        var fs = compile(g.FRAGMENT_SHADER, HEAD + "\n" + FRAG[look])
        var prog = g.createProgram()
        if (!vs || !fs || !prog) return free(), null
        g.attachShader(prog, vs)
        g.attachShader(prog, fs)
        g.linkProgram(prog)
        if (!g.getProgramParameter(prog, g.LINK_STATUS)) return free(), null
        g.useProgram(prog)
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
        var loc = g.getAttribLocation(prog, "p")
        g.enableVertexAttribArray(loc)
        g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
        var u = {}
        ;["Res", "Time", "C0", "C1", "C2", "C3", "Grain", "Amount", "Scale", "Dpr", "Mouse", "MouseOn", "Radius", "Size", "Gap"].forEach(function (n) {
            u[n] = g.getUniformLocation(prog, "u" + n)
        })

        // Mouse (or finger), in CSS pixels from the canvas' bottom-left corner
        var target = { x: 0, y: 0, on: 0 }
        var cur = { x: 0, y: 0, on: 0 }
        var placed = false
        var raf = 0
        var inView = true
        var time = 14
        var last = 0

        var draw = function () {
            var cw = canvas.clientWidth
            var ch = canvas.clientHeight
            if (!cw || !ch) return
            var dpr = Math.min(window.devicePixelRatio || 1, 2) * live.quality
            var w = Math.max(1, Math.round(cw * dpr))
            var h = Math.max(1, Math.round(ch * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            g.viewport(0, 0, w, h)
            g.uniform2f(u.Res, w, h)
            g.uniform1f(u.Time, time)
            for (var i = 0; i < 4; i++) g.uniform3fv(u["C" + i], live.colors[i])
            g.uniform1f(u.Grain, live.grain)
            g.uniform1f(u.Amount, live.strength)
            g.uniform1f(u.Scale, live.scale)
            g.uniform1f(u.Dpr, w / cw)
            g.uniform1f(u.Size, live.size)
            g.uniform1f(u.Gap, live.gap)
            g.uniform1f(u.Radius, live.radius)
            g.uniform2f(u.Mouse, cur.x, cur.y)
            g.uniform1f(u.MouseOn, cur.on * live.glow)
            g.drawArrays(g.TRIANGLES, 0, 3)
        }
        var mouseBusy = function () {
            return Math.abs(cur.on - target.on) > 0.002 || Math.abs(cur.x - target.x) > 0.3 || Math.abs(cur.y - target.y) > 0.3
        }
        var running = function () {
            return inView && !document.hidden && (!live.still || mouseBusy())
        }
        var loop = function (now) {
            raf = 0
            var dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            if (!live.still) time += dt * live.speed
            var k = 1 - Math.exp(-dt * 10)
            cur.x += (target.x - cur.x) * k
            cur.y += (target.y - cur.y) * k
            cur.on += (target.on - cur.on) * (1 - Math.exp(-dt * 5))
            draw()
            if (running()) raf = requestAnimationFrame(loop)
        }
        var start = function () {
            if (!raf && running()) {
                last = 0
                raf = requestAnimationFrame(loop)
            }
        }
        var redraw = function () {
            if (!live.glow) target.on = 0
            if (!raf) draw()
            start()
        }

        // Listens on the window so the glow works under content placed on top
        var onMove = function (e) {
            if (!live.glow || !inView) return
            var r = canvas.getBoundingClientRect()
            var x = e.clientX - r.left
            var y = r.bottom - e.clientY
            var m = live.radius
            target.x = x
            target.y = y
            target.on = x >= -m && y >= -m && x <= r.width + m && y <= r.height + m ? 1 : 0
            if (!placed || cur.on < 0.01) {
                cur.x = x
                cur.y = y
                placed = true
            }
            start()
        }
        var onLeave = function () {
            target.on = 0
            start()
        }
        var onUp = function (e) {
            if (e.pointerType === "touch") onLeave()
        }
        var off = []
        var on = function (el, type, fn) {
            el.addEventListener(type, fn, { passive: true })
            off.push(function () {
                el.removeEventListener(type, fn)
            })
        }
        on(window, "pointermove", onMove)
        on(window, "pointerdown", onMove)
        on(window, "pointerup", onUp)
        on(window, "pointercancel", onLeave)
        on(document.documentElement, "pointerleave", onLeave)
        on(window, "blur", onLeave)
        on(document, "visibilitychange", start)
        if (window.IntersectionObserver) {
            var io = new IntersectionObserver(function (e) {
                inView = e[e.length - 1].isIntersecting
                start()
            })
            io.observe(canvas)
            off.push(function () {
                io.disconnect()
            })
        }
        if (window.ResizeObserver) {
            var ro = new ResizeObserver(function () {
                if (!raf) draw()
            })
            ro.observe(canvas)
            off.push(function () {
                ro.disconnect()
            })
        }
        draw()
        start()
        return {
            redraw: redraw,
            stop: function () {
                cancelAnimationFrame(raf)
                off.forEach(function (f) {
                    f()
                })
                free()
            },
        }
    }

    class AnimatedBackground extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        connectedCallback() {
            var self = this
            if (!this.shadowRoot) {
                this.attachShadow({ mode: "open" }).innerHTML =
                    "<style>" + CSS + '</style><div class="bg" part="background" aria-hidden="true"></div><slot></slot>'
                this._bg = this.shadowRoot.querySelector(".bg")
                this._live = {}
            }
            this._mq = window.matchMedia ? window.matchMedia(MOTION_QUERY) : null
            this._onMotion = function () {
                self._update()
            }
            if (this._mq && this._mq.addEventListener) this._mq.addEventListener("change", this._onMotion)
            this._on = true
            this._update()
        }
        disconnectedCallback() {
            this._on = false
            if (this._mq && this._mq.removeEventListener) this._mq.removeEventListener("change", this._onMotion)
            this._clear()
            this._release()
        }
        attributeChangedCallback() {
            if (!this._on || this._queued) return
            var self = this
            this._queued = true
            Promise.resolve().then(function () {
                self._queued = false
                if (self._on) self._update()
            })
        }
        _get(k) {
            var v = this.getAttribute(k)
            if (k in NUM) return v === null || v.trim() === "" || isNaN(+v) ? NUM[k] : +v
            if (k in BOOL) return v === null ? BOOL[k] : v !== "false" && v !== "0"
            return v === null || v.trim() === "" ? STR[k] : v.trim()
        }
        // Any CSS color (names, hsl, oklch, var(--brand)…) as a safe CSS color and as [r, g, b] from 0 to 1
        _color(k) {
            var probe = document.createElement("i")
            probe.style.color = STR[k]
            probe.style.color = this._get(k)
            this._bg.appendChild(probe)
            var css = getComputedStyle(probe).color
            probe.remove()
            var m = css.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/)
            if (m) return { css: css, rgb: [m[1] / 255, m[2] / 255, m[3] / 255] }
            var x = document.createElement("canvas").getContext("2d")
            x.fillStyle = css
            x.fillRect(0, 0, 1, 1)
            var d = x.getImageData(0, 0, 1, 1).data
            return { css: css, rgb: [d[0] / 255, d[1] / 255, d[2] / 255] }
        }
        // fill-parent: the section must be the frame this tag fills, and keep it above its own background
        _hold(yes) {
            var p = yes ? this.parentElement : null
            if (this._held && this._held.el === p) return
            this._release()
            if (!p) return
            this._held = { el: p, position: p.style.position, isolation: p.style.isolation }
            if (getComputedStyle(p).position === "static") p.style.position = "relative"
            p.style.isolation = "isolate"
        }
        _release() {
            var h = this._held
            if (!h) return
            h.el.style.position = h.position
            h.el.style.isolation = h.isolation
            this._held = null
        }
        _clear() {
            if (this._paint) this._paint.stop()
            this._paint = null
            this._look = ""
            if (this._canvas) this._canvas.remove()
            this._canvas = null
        }
        _update() {
            var self = this
            var live = this._live
            var reduced = !!(this._mq && this._mq.matches)
            var look = this._get("look").toLowerCase()
            if (!Object.prototype.hasOwnProperty.call(FRAG, look)) look = STR["look"]
            var colors = ["base-color", "color-1", "color-2", "color-3"].map(function (k) {
                return self._color(k)
            })
            live.colors = colors.map(function (c) {
                return c.rgb
            })
            live.speed = Math.max(0, this._get("speed"))
            live.scale = Math.max(0.2, this._get("scale"))
            live.strength = Math.max(0, this._get("strength"))
            live.grain = Math.max(0, this._get("grain"))
            live.quality = clamp(this._get("quality"), 0.1, 1)
            live.size = Math.max(0.3, this._get(look === "dots" ? "dot-size" : "line-size"))
            live.gap = Math.max(4, this._get(look === "dots" ? "dot-space" : "line-space"))
            live.radius = Math.max(20, this._get("glow-radius"))
            live.glow = this._get("mouse-glow") && !reduced ? Math.max(0, this._get("glow-strength")) : 0
            live.still = reduced || !this._get("animate") || !live.speed

            this._hold(this._get("fill-parent"))
            var mask = FADES[this._get("fade")] || ""
            var st = this._bg.style
            st.webkitMaskImage = mask
            st.maskImage = mask
            st.background = colors[0].css

            if (this._look !== look) {
                this._clear()
                var canvas = (this._canvas = document.createElement("canvas"))
                this._bg.appendChild(canvas)
                this._paint = paint(canvas, look, live)
                this._look = look
                // The browser can take the graphics away (sleep, too many canvases): start again when it does
                canvas.addEventListener("webglcontextlost", function () {
                    if (self._canvas !== canvas) return
                    self._clear()
                    var now = Date.now()
                    self._tries = now - (self._lostAt || 0) < 10000 ? self._tries + 1 : 1
                    self._lostAt = now
                    self._plain(colors)
                    if (self._tries < 4)
                        setTimeout(function () {
                            if (self._on && !self._canvas) self._update()
                        }, 400)
                })
            } else if (this._paint) this._paint.redraw()
            if (!this._paint) this._plain(colors)
        }
        // Without WebGL: a still gradient in the same colors
        _plain(colors) {
            if (this._canvas) this._canvas.style.display = "none"
            this._bg.style.background =
                "radial-gradient(60% 60% at 25% 30%, " + colors[1].css + ", transparent 70%), radial-gradient(55% 55% at 75% 70%, " +
                colors[2].css + ", transparent 70%), " + colors[0].css
        }
    }
    customElements.define("animated-background", AnimatedBackground)
})()
