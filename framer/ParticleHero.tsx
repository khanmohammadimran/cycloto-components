// Particle Hero by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"
import { useReducedMotion } from "framer-motion"

// Your image, photo or logo drawn with thousands of glowing dots. On load the
// dots fly in and assemble the picture, the mouse (or a finger) pushes them
// aside and they drift back, a click sends out a shock wave, and scrolling
// past breaks the picture into dust. Put it in your hero frame and add your
// own headline and buttons on top or beside it with normal Framer layers.

type ResponsiveImage = { src: string; srcSet?: string; alt?: string }
type Intro = "scatter" | "rise" | "explode" | "none"
type Hover = "repel" | "swirl" | "none"
type ColorMode = "image" | "solid" | "gradient"

interface Props {
    image?: ResponsiveImage
    imageScale: number
    particles: number
    dotSize: number
    brightness: number
    sizeByBrightness: boolean
    edgeFade: number
    removeBackground: boolean
    tolerance: number
    colorMode: ColorMode
    color: string
    color2: string
    accent: string
    glow: boolean
    background: string
    intro: Intro
    introDuration: number
    hover: Hover
    radius: number
    force: number
    returnSpeed: number
    drift: number
    clickBurst: boolean
    scrollDissolve: boolean
    style?: React.CSSProperties
}

const DEFAULT_IMAGE = "https://cdn.jsdelivr.net/gh/khanmohammadimran/cycloto-components@main/21st/images/sunflower.webp"

const VERT =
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
const FRAG =
    "precision mediump float;varying vec3 vCol;varying float vA;" +
    "void main(){vec2 p=gl_PointCoord*2.0-1.0;float r=dot(p,p);if(r>1.0)discard;" +
    "float s=(1.0-smoothstep(0.35,1.0,r))*vA;gl_FragColor=vec4(vCol*s,s);}"

function clamp(v: number, a: number, b: number) {
    return Math.min(b, Math.max(a, v))
}

// How far the dots may fly outside the frame on each side: left, top, right, bottom.
// Stops at the first parent that hides its overflow and at the page edge, so the
// page never gets a sideways scrollbar.
type Pad = [number, number, number, number]
function spreadRoom(wrap: HTMLElement, W: number, H: number): Pad {
    const want = Math.round(clamp(Math.max(W, H) * 0.35, 80, window.innerWidth < 810 ? 140 : 300))
    const r = wrap.getBoundingClientRect()
    const sx = r.width / W || 1
    const sy = r.height / H || 1
    const page = document.body.getBoundingClientRect()
    let left = 0
    let right = document.documentElement.clientWidth
    let top = page.top
    let bottom = Math.max(page.bottom, r.bottom)
    for (let el = wrap.parentElement; el && el !== document.body; el = el.parentElement) {
        const cs = getComputedStyle(el)
        const b = el.getBoundingClientRect()
        if (cs.overflowX !== "visible") {
            left = Math.max(left, b.left)
            right = Math.min(right, b.right)
        }
        if (cs.overflowY !== "visible") {
            top = Math.max(top, b.top)
            bottom = Math.min(bottom, b.bottom)
        }
    }
    const room = (v: number) => Math.floor(clamp(v, 0, want))
    return [room((r.left - left) / sx), room((r.top - top) / sy), room((right - r.right) / sx), room((bottom - r.bottom) / sy)]
}

let colorCtx: CanvasRenderingContext2D | null = null
function parseColor(str: string, fallback: string): [number, number, number] {
    try {
        if (!colorCtx) {
            const cv = document.createElement("canvas")
            cv.width = cv.height = 1
            colorCtx = cv.getContext("2d", { willReadFrequently: true })
        }
        if (!colorCtx) return [1, 1, 1]
        colorCtx.clearRect(0, 0, 1, 1)
        colorCtx.fillStyle = fallback
        colorCtx.fillStyle = str
        colorCtx.fillRect(0, 0, 1, 1)
        const d = colorCtx.getImageData(0, 0, 1, 1).data
        return [d[0] / 255, d[1] / 255, d[2] / 255]
    } catch {
        return [1, 1, 1]
    }
}

function rng(seed: number) {
    return function () {
        seed = (seed * 1664525 + 1013904223) >>> 0
        return seed / 4294967296
    }
}

interface Dots {
    n: number
    home: Float32Array
    attr: Float32Array // r, g, b, size, delay per dot
    ox: number
    oy: number
    pw: number
    ph: number
}

// Turn the picture into dots: one dot per cell of an even grid over the picture
function sampleImage(pic: HTMLImageElement, W: number, H: number, p: Props): Dots | null {
    const iw = pic.naturalWidth || 1
    const ih = pic.naturalHeight || 1
    const fit = (Math.min(W / iw, H / ih) * clamp(p.imageScale, 20, 150)) / 100
    const pw = iw * fit
    const ph = ih * fit
    const ox = (W - pw) / 2
    const oy = (H - ph) / 2
    const want = clamp(p.particles, 500, 60000) * (W < 760 ? 0.5 : 1)
    const gap = Math.max(2, Math.sqrt((pw * ph) / want))
    const cols = Math.max(2, Math.floor(pw / gap))
    const rows = Math.max(2, Math.floor(ph / gap))
    let data: Uint8ClampedArray
    try {
        const cv = document.createElement("canvas")
        cv.width = cols
        cv.height = rows
        const cx = cv.getContext("2d", { willReadFrequently: true })
        if (!cx) return null
        cx.imageSmoothingQuality = "high"
        cx.drawImage(pic, 0, 0, cols, rows)
        data = cx.getImageData(0, 0, cols, rows).data
    } catch {
        return null // the image server does not allow reading its pixels
    }
    let bg: number[] | null = null
    if (p.removeBackground) {
        bg = [0, 0, 0]
        const corners = [0, cols - 1, (rows - 1) * cols, rows * cols - 1]
        for (const q of corners) for (let ch = 0; ch < 3; ch++) bg[ch] += data[q * 4 + ch] / 4
    }
    const tol = (clamp(p.tolerance, 1, 60) / 100) * 441
    const fadeE = clamp(p.edgeFade, 0, 60) / 100
    const c1 = parseColor(p.color, "#ffffff")
    const c2 = parseColor(p.color2, "#4F7CFF")
    const dot = (gap * clamp(p.dotSize, 20, 200)) / 100
    const boost = clamp(p.brightness, 50, 250) / 100
    const jit = rng(cols * 31 + rows)
    const home = new Float32Array(cols * rows * 2)
    const attr = new Float32Array(cols * rows * 5)
    let n = 0
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const i = (y * cols + x) * 4
            const a = data[i + 3] / 255
            if (a < 0.1) continue
            const r = data[i] / 255
            const g = data[i + 1] / 255
            const b = data[i + 2] / 255
            if (bg) {
                const dr = data[i] - bg[0]
                const dg = data[i + 1] - bg[1]
                const db = data[i + 2] - bg[2]
                if (Math.sqrt(dr * dr + dg * dg + db * db) < tol) continue
            }
            let e = 1
            if (fadeE > 0) {
                const ux = ((x + 0.5) / cols) * 2 - 1
                const uy = ((y + 0.5) / rows) * 2 - 1
                const d = Math.max(Math.abs(ux), Math.abs(uy)) * 0.55 + Math.sqrt(ux * ux + uy * uy) * 0.45
                e = clamp((1 - d) / fadeE, 0, 1)
                if (e <= 0.02) continue
            }
            const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
            const size = dot * (p.sizeByBrightness ? 0.3 + 0.85 * Math.pow(lum, 0.8) : 1) * (0.4 + 0.6 * e) * a
            if (size < 0.6) continue
            let col: [number, number, number]
            if (p.colorMode === "solid") col = c1
            else if (p.colorMode === "gradient") {
                const t = x / Math.max(1, cols - 1)
                col = [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]
            } else col = [r, g, b]
            const k = e * boost * (p.colorMode === "image" ? 1 : 0.35 + 0.65 * lum)
            home[n * 2] = ox + (x + 0.2 + jit() * 0.6) * (pw / cols)
            home[n * 2 + 1] = oy + (y + 0.2 + jit() * 0.6) * (ph / rows)
            attr[n * 5] = col[0] * k
            attr[n * 5 + 1] = col[1] * k
            attr[n * 5 + 2] = col[2] * k
            attr[n * 5 + 3] = size
            n++
        }
    }
    return { n, home, attr, ox, oy, pw, ph }
}

// Still picture for the Framer canvas, thumbnails and Reduce Motion
function drawStill(canvas: HTMLCanvasElement, dots: Dots, W: number, H: number, glow: boolean) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const cx = canvas.getContext("2d")
    if (!cx) return
    cx.setTransform(dpr, 0, 0, dpr, 0, 0)
    cx.clearRect(0, 0, W, H)
    cx.globalCompositeOperation = glow ? "lighter" : "source-over"
    for (let i = 0; i < dots.n; i++) {
        const r = Math.round(clamp(dots.attr[i * 5], 0, 1) * 255)
        const g = Math.round(clamp(dots.attr[i * 5 + 1], 0, 1) * 255)
        const b = Math.round(clamp(dots.attr[i * 5 + 2], 0, 1) * 255)
        cx.fillStyle = "rgb(" + r + "," + g + "," + b + ")"
        cx.beginPath()
        cx.arc(dots.home[i * 2], dots.home[i * 2 + 1], dots.attr[i * 5 + 3] * 0.42, 0, 6.2832)
        cx.fill()
    }
}

// ---------- The moving version (WebGL) ----------
class Engine {
    canvas: HTMLCanvasElement
    gl: WebGLRenderingContext
    prog: WebGLProgram
    loc: Record<string, number>
    uni: Record<string, WebGLUniformLocation | null>
    posBuf: WebGLBuffer | null
    attrBuf: WebGLBuffer | null
    homeBuf: WebGLBuffer | null
    pad: Pad = [0, 0, 0, 0]
    p: Props
    dots: Dots | null = null
    pos = new Float32Array(0)
    vel = new Float32Array(0)
    phase = new Float32Array(0)
    scat = new Float32Array(0)
    W = 1
    H = 1
    dpr = 1
    t0 = 0
    last = 0
    raf = 0
    started = false
    visible = true
    scrollT = 0
    fade = 1
    accent: [number, number, number] = [0.31, 0.49, 1]
    mouse = { x: -1e5, y: -1e5, tx: -1e5, ty: -1e5, on: false }

    static create(canvas: HTMLCanvasElement, p: Props): Engine | null {
        let gl: WebGLRenderingContext | null = null
        try {
            gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false })
        } catch {
            gl = null
        }
        if (!gl) return null
        const compile = (type: number, src: string) => {
            const s = gl!.createShader(type)
            if (!s) return null
            gl!.shaderSource(s, src)
            gl!.compileShader(s)
            return gl!.getShaderParameter(s, gl!.COMPILE_STATUS) ? s : null
        }
        const vs = compile(gl.VERTEX_SHADER, VERT)
        const fs = compile(gl.FRAGMENT_SHADER, FRAG)
        const prog = gl.createProgram()
        if (!vs || !fs || !prog) return null
        gl.attachShader(prog, vs)
        gl.attachShader(prog, fs)
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
        return new Engine(canvas, gl, prog, p)
    }

    constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, prog: WebGLProgram, p: Props) {
        this.canvas = canvas
        this.gl = gl
        this.prog = prog
        this.p = p
        this.loc = {}
        for (const name of ["aPos", "aHome", "aCol", "aSize", "aDelay"]) this.loc[name] = gl.getAttribLocation(prog, name)
        this.uni = {}
        for (const name of ["uRes", "uDpr", "uTime", "uFade", "uMouse", "uRadius", "uAccent", "uPad", "uSoft"])
            this.uni[name] = gl.getUniformLocation(prog, name)
        this.posBuf = gl.createBuffer()
        this.attrBuf = gl.createBuffer()
        this.homeBuf = gl.createBuffer()
        this.tick = this.tick.bind(this)
    }

    setDots(dots: Dots, W: number, H: number, replay: boolean, pad: Pad) {
        const p = this.p
        const old = this.pos
        const oldN = this.dots ? this.dots.n : 0
        this.dots = dots
        this.W = W
        this.H = H
        this.dpr = Math.min(2, window.devicePixelRatio || 1)
        this.pad = pad
        const cw = W + pad[0] + pad[2]
        const ch = H + pad[1] + pad[3]
        this.canvas.width = Math.round(cw * this.dpr)
        this.canvas.height = Math.round(ch * this.dpr)
        const cs = this.canvas.style
        cs.left = -pad[0] + "px"
        cs.top = -pad[1] + "px"
        cs.width = cw + "px"
        cs.height = ch + "px"
        this.accent = parseColor(p.accent, "#4F7CFF")
        const n = dots.n
        this.pos = new Float32Array(n * 2)
        this.vel = new Float32Array(n * 2)
        this.phase = new Float32Array(n)
        this.scat = new Float32Array(n * 2)
        const rand = rng(n * 7 + 3)
        for (let i = 0; i < n; i++) {
            this.phase[i] = rand() * 6.283
            const ang = rand() * 6.283
            const mag = 0.3 + rand() * 0.7
            this.scat[i * 2] = Math.cos(ang) * mag
            this.scat[i * 2 + 1] = Math.sin(ang) * mag - 0.6
        }
        const intro = p.intro
        for (let i = 0; i < n; i++) {
            const hx = dots.home[i * 2]
            const hy = dots.home[i * 2 + 1]
            let px = hx
            let py = hy
            let delay = 0
            if (replay) {
                const u = rand()
                const v = rand()
                const w = rand()
                if (intro === "scatter") {
                    // A round, uneven cloud: thick in the middle, thin outside
                    const a = u * 6.283
                    const wob = 0.86 + 0.1 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 5 + 2)
                    const r = Math.pow(v, 0.6) * (0.65 + 0.6 * rand()) * wob
                    const reach = Math.max(80, Math.max(W, H) * 0.25)
                    px = dots.ox + dots.pw / 2 + Math.cos(a) * r * (dots.pw / 2 + reach)
                    py = dots.oy + dots.ph / 2 + Math.sin(a) * r * (dots.ph / 2 + reach)
                    delay = w * 0.55 + (hx / W) * 0.45
                } else if (intro === "rise") {
                    px = hx + (u - 0.5) * 120
                    py = H + 20 + v * H * 0.6
                    delay = (1 - hy / H) * 0.6 + w * 0.4
                } else if (intro === "explode") {
                    const a = u * 6.283
                    const r = Math.pow(v, 3) * 8
                    px = dots.ox + dots.pw / 2 + Math.cos(a) * r
                    py = dots.oy + dots.ph / 2 + Math.sin(a) * r
                    delay = w * 0.25
                }
                delay *= Math.max(0, p.introDuration) * 0.6
            } else if (i < oldN) {
                px = old[i * 2]
                py = old[i * 2 + 1]
            }
            this.pos[i * 2] = px
            this.pos[i * 2 + 1] = py
            dots.attr[i * 5 + 4] = replay ? delay : -10
        }
        const gl = this.gl
        gl.bindBuffer(gl.ARRAY_BUFFER, this.attrBuf)
        gl.bufferData(gl.ARRAY_BUFFER, dots.attr, gl.STATIC_DRAW)
        gl.bindBuffer(gl.ARRAY_BUFFER, this.homeBuf)
        gl.bufferData(gl.ARRAY_BUFFER, dots.home, gl.STATIC_DRAW)
        gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf)
        gl.bufferData(gl.ARRAY_BUFFER, this.pos, gl.DYNAMIC_DRAW)
        if (replay) {
            this.started = true
            this.t0 = performance.now()
        }
        this.start()
    }

    start() {
        if (this.raf || !this.visible || !this.dots || !this.dots.n) return
        this.last = 0
        this.raf = requestAnimationFrame(this.tick)
    }

    stop() {
        if (this.raf) cancelAnimationFrame(this.raf)
        this.raf = 0
    }

    burst(x: number, y: number) {
        if (!this.dots) return
        const R = clamp(this.p.radius, 20, 600) * 2.6
        const R2 = R * R
        const power = (26 * clamp(this.p.force, 0, 300)) / 100
        const pos = this.pos
        const vel = this.vel
        for (let i = 0; i < this.dots.n; i++) {
            const dx = pos[i * 2] - x
            const dy = pos[i * 2 + 1] - y
            const d2 = dx * dx + dy * dy
            if (d2 > R2) continue
            const d = Math.sqrt(d2) + 0.01
            const f = (1 - d / R) * power
            vel[i * 2] += (dx / d) * f
            vel[i * 2 + 1] += (dy / d) * f
        }
        this.start()
    }

    tick(now: number) {
        this.raf = 0
        const dots = this.dots
        if (!dots || !dots.n) return
        const dt = this.last ? Math.min(50, now - this.last) : 16.7
        this.last = now
        // Slow frames are split into small steps, so the motion stays smooth and steady
        const steps = Math.max(1, Math.ceil(dt / 17))
        const f = dt / 16.7 / steps
        const p = this.p
        const time = (now - (this.t0 || now)) / 1000
        const m = this.mouse
        const ms = 1 - Math.pow(0.7, f * steps)
        m.x += (m.tx - m.x) * ms
        m.y += (m.ty - m.y) * ms
        const mx = m.on ? m.x : -1e5
        const my = m.on ? m.y : -1e5
        let s = p.scrollDissolve ? this.scrollT : 0
        s = s * s
        const spread = Math.max(this.W, this.H) * 0.55
        const k = ((0.045 * clamp(p.returnSpeed, 20, 300)) / 100) * f
        const fr = Math.pow(0.86, f)
        const drift = Math.max(0, p.drift)
        const R = clamp(p.radius, 20, 600)
        const R2 = R * R
        const power = p.hover === "none" ? 0 : ((5 * clamp(p.force, 0, 300)) / 100) * f
        const swirl = p.hover === "swirl"
        const intro = Math.max(0, p.introDuration)
        const { home, attr } = dots
        const pos = this.pos
        const vel = this.vel
        const ph = this.phase
        const dir = this.scat
        const tt = time * 0.9
        for (let sub = 0; sub < steps; sub++) {
            for (let i = 0; i < dots.n; i++) {
                const j = i * 2
                const delay = attr[i * 5 + 4]
                if (time < delay) continue
                const grow = intro > 0 ? clamp((time - delay) / (intro * 0.5), 0, 1) : 1
                let tx = home[j]
                let ty = home[j + 1]
                if (drift) {
                    tx += Math.sin(tt + ph[i]) * drift
                    ty += Math.cos(tt * 0.8 + ph[i] * 1.3) * drift
                }
                if (s > 0) {
                    tx += dir[j] * s * spread
                    ty += dir[j + 1] * s * spread
                }
                const x = pos[j]
                const y = pos[j + 1]
                let vx = vel[j] + (tx - x) * k * (0.25 + 0.75 * grow)
                let vy = vel[j + 1] + (ty - y) * k * (0.25 + 0.75 * grow)
                if (power) {
                    const dx = x - mx
                    const dy = y - my
                    const d2 = dx * dx + dy * dy
                    if (d2 < R2) {
                        const d = Math.sqrt(d2) + 0.01
                        const t = 1 - d / R
                        const q = t * t * power
                        if (swirl) {
                            vx += ((-dy / d) * 1.1 + (dx / d) * 0.35) * q
                            vy += ((dx / d) * 1.1 + (dy / d) * 0.35) * q
                        } else {
                            vx += (dx / d) * q
                            vy += (dy / d) * q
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
        }
        this.fade = 1 - s * 0.95
        this.draw(time)
        this.raf = requestAnimationFrame(this.tick)
    }

    draw(time: number) {
        const gl = this.gl
        const dots = this.dots
        if (!dots) return
        const L = this.loc
        const U = this.uni
        gl.viewport(0, 0, this.canvas.width, this.canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.enable(gl.BLEND)
        if (this.p.glow) gl.blendFunc(gl.ONE, gl.ONE)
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
        gl.uniform2f(U.uRes, this.W, this.H)
        const pad = this.pad
        gl.uniform4f(U.uPad, pad[0], pad[1], pad[2], pad[3])
        gl.uniform1f(U.uSoft, clamp(Math.max(this.W, this.H) * 0.16, 48, 140))
        gl.uniform1f(U.uDpr, this.dpr)
        gl.uniform1f(U.uTime, time)
        gl.uniform1f(U.uFade, this.fade)
        const m = this.mouse
        const on = m.on && this.p.hover !== "none"
        gl.uniform2f(U.uMouse, on ? m.x : -1e5, on ? m.y : -1e5)
        gl.uniform1f(U.uRadius, clamp(this.p.radius, 20, 600))
        gl.uniform3f(U.uAccent, this.accent[0], this.accent[1], this.accent[2])
        gl.drawArrays(gl.POINTS, 0, dots.n)
    }
}

/**
 * Particle Hero
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 640
 * @framerIntrinsicHeight 720
 */
export default function ParticleHero(props: Props) {
    const wrapRef = useRef<HTMLDivElement>(null)
    const glRef = useRef<HTMLCanvasElement>(null)
    const stillRef = useRef<HTMLCanvasElement>(null)
    const engineRef = useRef<Engine | null>(null)
    const picRef = useRef<HTMLImageElement | null>(null)
    const propsRef = useRef<Props>(props)
    propsRef.current = props
    const isStatic = useIsStaticRenderer()
    const reduce = useReducedMotion()
    const still = isStatic || !!reduce
    const src = (props.image && props.image.src) || DEFAULT_IMAGE
    const [failed, setFailed] = React.useState(false)

    // Anything that changes the dots themselves
    const shapeKey = [
        src,
        props.imageScale,
        props.particles,
        props.dotSize,
        props.brightness,
        props.sizeByBrightness,
        props.edgeFade,
        props.removeBackground,
        props.tolerance,
        props.colorMode,
        props.color,
        props.color2,
        props.glow,
        still,
    ].join("|")

    useEffect(() => {
        const wrap = wrapRef.current
        if (!wrap) return
        let alive = true
        let timer = 0
        setFailed(false)

        const build = (replay: boolean) => {
            const pic = picRef.current
            if (!alive || !pic || !pic.naturalWidth) return
            const r = wrap.getBoundingClientRect()
            const W = Math.max(1, wrap.offsetWidth || r.width)
            const H = Math.max(1, wrap.offsetHeight || r.height)
            const dots = sampleImage(pic, W, H, propsRef.current)
            if (!dots) return setFailed(true)
            if (still) {
                if (stillRef.current) drawStill(stillRef.current, dots, W, H, propsRef.current.glow)
                return
            }
            if (!engineRef.current && glRef.current) engineRef.current = Engine.create(glRef.current, propsRef.current)
            const eng = engineRef.current
            if (!eng) {
                if (stillRef.current) drawStill(stillRef.current, dots, W, H, propsRef.current.glow)
                return
            }
            eng.p = propsRef.current
            eng.setDots(dots, W, H, replay || !eng.started, spreadRoom(wrap, W, H))
        }

        const pic = new Image()
        pic.crossOrigin = "anonymous"
        pic.decoding = "async"
        pic.onload = () => {
            picRef.current = pic
            build(false)
        }
        pic.onerror = () => alive && setFailed(true)
        pic.src = src

        const ro =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(() => {
                      window.clearTimeout(timer)
                      timer = window.setTimeout(() => build(false), 120)
                  })
                : null
        if (ro) ro.observe(wrap)
        // A wider or narrower window changes the free space around the frame
        let winW = window.innerWidth
        const onResize = () => {
            if (window.innerWidth === winW) return
            winW = window.innerWidth
            window.clearTimeout(timer)
            timer = window.setTimeout(() => build(false), 120)
        }
        window.addEventListener("resize", onResize)
        return () => {
            alive = false
            window.removeEventListener("resize", onResize)
            window.clearTimeout(timer)
            if (ro) ro.disconnect()
        }
    }, [shapeKey])

    // Settings that only change the motion take effect at once
    useEffect(() => {
        const eng = engineRef.current
        if (!eng) return
        eng.p = props
        eng.accent = parseColor(props.accent, "#4F7CFF")
    })

    // Replay the intro when its style or length changes
    useEffect(() => {
        const eng = engineRef.current
        const pic = picRef.current
        const wrap = wrapRef.current
        if (!eng || !pic || !wrap || still) return
        const dots = sampleImage(pic, wrap.offsetWidth, wrap.offsetHeight, props)
        if (dots) eng.setDots(dots, wrap.offsetWidth, wrap.offsetHeight, true, spreadRoom(wrap, wrap.offsetWidth, wrap.offsetHeight))
    }, [props.intro, props.introDuration])

    // Mouse, touch, click, scroll and visibility. Listened to on the window, so
    // text layers placed on top of the dots never block the effect.
    useEffect(() => {
        if (still) return
        const wrap = wrapRef.current
        if (!wrap) return
        const local = (cx: number, cy: number) => {
            const r = wrap.getBoundingClientRect()
            const x = cx - r.left
            const y = cy - r.top
            const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
            return { x: (x / Math.max(1, r.width)) * wrap.offsetWidth, y: (y / Math.max(1, r.height)) * wrap.offsetHeight, inside }
        }
        const setMouse = (cx: number, cy: number) => {
            const eng = engineRef.current
            if (!eng) return
            const p = local(cx, cy)
            const m = eng.mouse
            // The push starts a little outside the frame, so it never switches on at a line
            const near = clamp(propsRef.current.radius, 20, 600)
            if (p.x < -near || p.y < -near || p.x > wrap.offsetWidth + near || p.y > wrap.offsetHeight + near) {
                m.on = false
                return
            }
            if (!m.on) {
                m.x = p.x
                m.y = p.y
            }
            m.tx = p.x
            m.ty = p.y
            m.on = true
        }
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "touch") setMouse(e.clientX, e.clientY)
        }
        const onTouch = (e: TouchEvent) => {
            const t = e.touches[0]
            if (t) setMouse(t.clientX, t.clientY)
        }
        const onEnd = () => {
            if (engineRef.current) engineRef.current.mouse.on = false
        }
        const onDown = (e: PointerEvent) => {
            const eng = engineRef.current
            if (!eng || !propsRef.current.clickBurst) return
            const t = e.target as Element | null
            if (t && t.closest && t.closest("a,button,input,select,textarea,label")) return
            const p = local(e.clientX, e.clientY)
            if (p.inside) eng.burst(p.x, p.y)
        }
        const onScroll = () => {
            const eng = engineRef.current
            if (!eng) return
            const r = wrap.getBoundingClientRect()
            eng.scrollT = clamp(-r.top / Math.max(1, r.height), 0, 1)
        }
        const io = new IntersectionObserver((en) => {
            const eng = engineRef.current
            if (!eng) return
            eng.visible = en[en.length - 1].isIntersecting
            if (eng.visible) eng.start()
            else eng.stop()
        })
        io.observe(wrap)
        window.addEventListener("pointermove", onMove, { passive: true })
        window.addEventListener("pointerdown", onDown, { passive: true })
        window.addEventListener("touchmove", onTouch, { passive: true })
        window.addEventListener("touchend", onEnd, { passive: true })
        document.documentElement.addEventListener("pointerleave", onEnd)
        window.addEventListener("scroll", onScroll, { passive: true })
        onScroll()
        return () => {
            io.disconnect()
            window.removeEventListener("pointermove", onMove)
            window.removeEventListener("pointerdown", onDown)
            window.removeEventListener("touchmove", onTouch)
            window.removeEventListener("touchend", onEnd)
            document.documentElement.removeEventListener("pointerleave", onEnd)
            window.removeEventListener("scroll", onScroll)
            if (engineRef.current) engineRef.current.stop()
        }
    }, [still])

    // Free the graphics memory when the component goes away
    useEffect(() => {
        return () => {
            const eng = engineRef.current
            if (eng) {
                eng.stop()
                const ext = eng.gl.getExtension("WEBGL_lose_context")
                if (ext) ext.loseContext()
            }
            engineRef.current = null
        }
    }, [])

    const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }
    return (
        <div
            ref={wrapRef}
            style={{ position: "relative", overflow: "visible", background: props.background, ...props.style }}
            role="img"
            aria-label={(props.image && props.image.alt) || "Picture made of dots"}
        >
            {failed ? (
                <img src={src} alt="" style={{ ...fill, objectFit: "contain" }} />
            ) : (
                <>
                    <canvas ref={stillRef} aria-hidden="true" style={{ ...fill, display: still ? "block" : "none" }} />
                    <canvas ref={glRef} aria-hidden="true" style={{ position: "absolute", pointerEvents: "none", display: still ? "none" : "block" }} />
                </>
            )}
        </div>
    )
}

ParticleHero.defaultProps = {
    imageScale: 100,
    particles: 14000,
    dotSize: 80,
    brightness: 125,
    sizeByBrightness: true,
    edgeFade: 25,
    removeBackground: false,
    tolerance: 18,
    colorMode: "image",
    color: "#FFFFFF",
    color2: "#4F7CFF",
    accent: "#4F7CFF",
    glow: true,
    background: "#0A0A0A",
    intro: "scatter",
    introDuration: 2.2,
    hover: "repel",
    radius: 120,
    force: 100,
    returnSpeed: 100,
    drift: 0.4,
    clickBurst: true,
    scrollDissolve: true,
}

addPropertyControls(ParticleHero, {
    image: {
        type: ControlType.ResponsiveImage,
        title: "Image",
        description: "A photo, product shot or transparent PNG logo. Empty = demo sunflower.",
    },
    imageScale: { type: ControlType.Number, title: "Image Size", defaultValue: 100, min: 20, max: 150, unit: "%" },
    background: { type: ControlType.Color, title: "Background", defaultValue: "#0A0A0A" },
    particles: { type: ControlType.Number, title: "Dots", defaultValue: 14000, min: 1000, max: 40000, step: 500, description: "Phones draw about half." },
    dotSize: { type: ControlType.Number, title: "Dot Size", defaultValue: 80, min: 20, max: 200, unit: "%" },
    brightness: { type: ControlType.Number, title: "Brightness", defaultValue: 125, min: 50, max: 250, unit: "%" },
    sizeByBrightness: { type: ControlType.Boolean, title: "Halftone", defaultValue: true, description: "Brighter parts get bigger dots." },
    edgeFade: { type: ControlType.Number, title: "Edge Fade", defaultValue: 25, min: 0, max: 60, unit: "%" },
    removeBackground: {
        type: ControlType.Boolean,
        title: "Remove BG",
        defaultValue: false,
        description: "Skips the plain backdrop colour (taken from the corners).",
    },
    tolerance: {
        type: ControlType.Number,
        title: "Tolerance",
        defaultValue: 18,
        min: 1,
        max: 60,
        unit: "%",
        hidden: (p: Props) => !p.removeBackground,
    },
    colorMode: {
        type: ControlType.Enum,
        title: "Colours",
        options: ["image", "solid", "gradient"],
        optionTitles: ["Image", "Solid", "Gradient"],
        defaultValue: "image",
        displaySegmentedControl: true,
    },
    color: { type: ControlType.Color, title: "Colour", defaultValue: "#FFFFFF", hidden: (p: Props) => p.colorMode === "image" },
    color2: { type: ControlType.Color, title: "Colour 2", defaultValue: "#4F7CFF", hidden: (p: Props) => p.colorMode !== "gradient" },
    glow: { type: ControlType.Boolean, title: "Glow", defaultValue: true, description: "Dots add up into light. Best on dark backgrounds." },
    intro: {
        type: ControlType.Enum,
        title: "Intro",
        options: ["scatter", "rise", "explode", "none"],
        optionTitles: ["Scatter", "Rise", "Explode", "None"],
        defaultValue: "scatter",
    },
    introDuration: { type: ControlType.Number, title: "Intro Time", defaultValue: 2.2, min: 0, max: 6, step: 0.1, unit: "s", hidden: (p: Props) => p.intro === "none" },
    hover: {
        type: ControlType.Enum,
        title: "Hover",
        options: ["repel", "swirl", "none"],
        optionTitles: ["Repel", "Swirl", "None"],
        defaultValue: "repel",
        displaySegmentedControl: true,
    },
    accent: { type: ControlType.Color, title: "Hover Colour", defaultValue: "#4F7CFF", hidden: (p: Props) => p.hover === "none" },
    radius: { type: ControlType.Number, title: "Radius", defaultValue: 120, min: 20, max: 400, unit: "px", hidden: (p: Props) => p.hover === "none" },
    force: { type: ControlType.Number, title: "Force", defaultValue: 100, min: 0, max: 300, unit: "%", hidden: (p: Props) => p.hover === "none" },
    returnSpeed: { type: ControlType.Number, title: "Return Speed", defaultValue: 100, min: 20, max: 300, unit: "%" },
    drift: { type: ControlType.Number, title: "Float", defaultValue: 0.4, min: 0, max: 4, step: 0.1, unit: "px" },
    clickBurst: { type: ControlType.Boolean, title: "Click Burst", defaultValue: true },
    scrollDissolve: {
        type: ControlType.Boolean,
        title: "Scroll Dust",
        defaultValue: true,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
