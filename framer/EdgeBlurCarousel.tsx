import * as React from "react"
import { useEffect, useRef, useState } from "react"
import {
    animate,
    useInView,
    useMotionValue,
    useMotionValueEvent,
    useReducedMotion,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Edge Blur Carousel by Cycloto (https://cycloto.com)
// An endless row of cards that slides on its own. The card in the middle is
// sharp. Near the left and right edges the picture melts like liquid: it
// flares taller, smears outward, blurs and splits into rainbow streaks.
// The effect is drawn with WebGL; if WebGL is not available a simple
// blurred row is shown instead.

interface ImageItem {
    src?: string
    srcSet?: string
    alt?: string
}

interface Props {
    images: ImageItem[]
    visible: number
    mobileVisible: number
    gap: number
    ratio: number
    radius: number
    blur: number
    stretch: number
    bend: number
    glow: number
    wobble: number
    fade: number
    reflection: boolean
    autoplay: boolean
    interval: number
    duration: number
    direction: string
    pauseOnHover: boolean
    draggable: boolean
    arrows: boolean
    dots: boolean
    uiColor: string
    background: string
    style?: React.CSSProperties
}

const IMG = "https://images.unsplash.com/photo-"
const Q = "?w=900&q=80&auto=format&fit=crop"

// Fallback photos, used only when the Images list is empty.
const DEFAULT_IMAGES: ImageItem[] = [
    { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Pink and teal liquid paint swirl" },
    { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall" },
    { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave" },
    { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk" },
    { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing" },
    { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light" },
]

// Smooth in-out curve for each slide.
const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1]

function mod(n: number, m: number) {
    return ((n % m) + m) % m
}

function clamp(v: number, lo: number, hi: number) {
    return Math.min(hi, Math.max(lo, v))
}

// Show the focus ring only for keyboard users. Older browsers without
// :focus-visible get a plain :focus ring instead (checked, not guessed).
const FOCUS_SELECTOR =
    typeof CSS !== "undefined" && CSS.supports && CSS.supports("selector(:focus-visible)")
        ? ":focus-visible"
        : ":focus"

// ---------- WebGL shaders ----------

const VERT = [
    "attribute vec2 aPos;",
    "void main() { gl_Position = vec4(aPos, 0.0, 1.0); }",
].join(" ")

// The whole row is drawn in one pass. For every pixel we work out where it
// "would" be on a flat, undistorted row (warp), find which card that point
// lands on, and read that card from one big texture (the atlas).
// Near the edges we take 12 samples with slightly different warp strength
// per colour, which gives the liquid smear, blur and rainbow streaks.
const FRAG = [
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
    "}",
].join(" ")

interface GLState {
    gl: WebGLRenderingContext
    prog: WebGLProgram
    vs: WebGLShader
    fs: WebGLShader
    buf: WebGLBuffer
    tex: WebGLTexture
    u: Record<string, WebGLUniformLocation | null>
    maxTex: number
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
    const sh = gl.createShader(type)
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
// of the parts missing (used on setup failure and when the component unmounts).
function freeGL(
    gl: WebGLRenderingContext,
    parts: {
        prog?: WebGLProgram | null
        vs?: WebGLShader | null
        fs?: WebGLShader | null
        buf?: WebGLBuffer | null
        tex?: WebGLTexture | null
    }
) {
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

function initGL(canvas: HTMLCanvasElement): GLState | null {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) return null
    const vs = compile(gl, gl.VERTEX_SHADER, VERT)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    const prog = vs && fs ? gl.createProgram() : null
    if (!vs || !fs || !prog) {
        freeGL(gl, { vs, fs, prog })
        return null
    }
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        freeGL(gl, { vs, fs, prog })
        return null
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    const tex = gl.createTexture()
    if (!buf || !tex) {
        freeGL(gl, { vs, fs, prog, buf, tex })
        return null
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "aPos")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const names = [
        "uRes", "uCard", "uGrid", "uPos", "uStep", "uRadius", "uCount", "uBlur", "uStretch",
        "uSmear", "uRainbow", "uFade", "uReflect", "uRGap", "uTime", "uWobble", "uEdge",
        "uYOff", "uStart", "uTex",
    ]
    const u: Record<string, WebGLUniformLocation | null> = {}
    names.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)))
    const maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
    return { gl, prog, vs, fs, buf, tex, u, maxTex }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.decoding = "async"
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
    })
}

// Packs every picture (cropped to the card shape) into one canvas.
async function buildAtlas(srcs: string[], ratio: number, maxTex: number) {
    const n = srcs.length
    const cols = Math.ceil(Math.sqrt(n))
    const rows = Math.ceil(n / cols)
    let cw = Math.min(900, Math.floor(maxTex / cols))
    let ch = Math.round(cw / ratio)
    if (ch * rows > maxTex) {
        ch = Math.floor(maxTex / rows)
        cw = Math.round(ch * ratio)
    }
    const canvas = document.createElement("canvas")
    canvas.width = cols * cw
    canvas.height = rows * ch
    const ctx = canvas.getContext("2d")
    const imgs = await Promise.all(srcs.map(loadImage))
    if (!ctx) return null
    imgs.forEach((img, i) => {
        const x = (i % cols) * cw
        const y = Math.floor(i / cols) * ch
        if (!img || !img.naturalWidth) {
            ctx.fillStyle = "#808080"
            ctx.fillRect(x, y, cw, ch)
            return
        }
        // "Cover" crop, like object-fit: cover.
        const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
        const w = img.naturalWidth * s
        const h = img.naturalHeight * s
        // Clip to this cell so wide photos don't spill into the next one.
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, cw, ch)
        ctx.clip()
        ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h)
        ctx.restore()
    })
    return { canvas, cols, rows }
}

/**
 * Edge Blur Carousel
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 640
 */
export default function EdgeBlurCarousel(props: Props) {
    const {
        images = [],
        visible = 3,
        mobileVisible = 1.4,
        gap = 48,
        ratio = 0.78,
        radius = 18,
        blur = 18,
        stretch = 60,
        bend = 60,
        glow = 70,
        wobble = 25,
        fade = 6,
        reflection = false,
        autoplay = true,
        interval = 2.2,
        duration = 1.1,
        direction = "left",
        pauseOnHover = false,
        draggable = true,
        arrows = false,
        dots = false,
        uiColor = "#FFFFFF",
        background = "#0F1013",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()
    const uid = "ebc" + React.useId().replace(/[^a-zA-Z0-9]/g, "")

    // Use the images from the panel; fall back to the demo set if empty.
    const picked = (images || []).filter((img) => img && img.src)
    const list = picked.length ? picked : DEFAULT_IMAGES
    const count = list.length
    const srcKey = list.map((i) => i.src).join("|")
    const safeRatio = clamp(ratio || 0.78, 0.2, 5)

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const inView = useInView(rootRef, { amount: 0.05 })

    // Measure the component so cards fit any width or height.
    const [size, setSize] = useState({ w: 1200, h: 640 })
    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const read = () => {
            const r = el.getBoundingClientRect()
            if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height })
        }
        read()
        if (typeof ResizeObserver === "undefined") return
        const observer = new ResizeObserver(read)
        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    // Card size: "Images Shown" cards fit across the width (less on phones),
    // but never taller than the space available.
    const small = size.w < 810
    const shown = Math.max(1, small ? mobileVisible : visible)
    const g = small ? Math.round(gap * 0.5) : gap
    let cardW = size.w / shown - g
    let cardH = cardW / safeRatio
    const maxH = size.h * (reflection ? 0.66 : 0.74)
    if (cardH > maxH) {
        cardH = maxH
        cardW = cardH * safeRatio
    }
    cardW = Math.max(40, cardW)
    cardH = Math.max(40, cardH)
    const step = cardW + g
    const half = size.w / 2

    // pos = which card sits in the middle (can be between two cards while sliding).
    const pos = useMotionValue(0)
    const target = useRef(0)
    const anim = useRef<any>(null)
    // tick restarts the autoplay timer after every move (auto or manual).
    const [tick, setTick] = useState(0)

    // WebGL state: null = not tried yet, false = not available (use fallback).
    const [glOk, setGlOk] = useState<boolean | null>(null)
    const glRef = useRef<GLState | null>(null)
    const atlasRef = useRef<{ cols: number; rows: number } | null>(null)
    const dirty = useRef(true)
    // Asks the draw loop for a fresh frame (used when it is paused, e.g. on the Framer canvas).
    const kickRef = useRef<(() => void) | null>(null)

    // The fallback view needs a re-render every frame; the WebGL view does not.
    const [p, setP] = useState(0)
    const [active, setActive] = useState(0)
    useMotionValueEvent(pos, "change", (v: number) => {
        dirty.current = true
        const a = mod(Math.round(v), count)
        if (a !== active) setActive(a)
        if (glOk === false) setP(v)
    })

    const goTo = (to: number, fast?: boolean) => {
        target.current = to
        setTick((n) => n + 1)
        if (anim.current) anim.current.stop()
        if (reduceMotion) {
            pos.set(to)
            return
        }
        anim.current = animate(pos, to, {
            duration: fast ? Math.min(duration, 0.6) : duration,
            ease: EASE,
        })
    }
    const go = (delta: number) => goTo(Math.round(target.current) + delta)

    // Autoplay: only while on screen, not hovered, not dragged.
    const [hovered, setHovered] = useState(false)
    const [dragging, setDragging] = useState(false)
    const playing =
        autoplay && !isStatic && !reduceMotion && inView && !dragging && !(pauseOnHover && hovered)
    useEffect(() => {
        if (!playing) return
        const t = setTimeout(
            () => go(direction === "right" ? -1 : 1),
            Math.max(0.3, interval) * 1000 + duration * 1000
        )
        return () => clearTimeout(t)
    }, [playing, tick, interval, duration, direction])

    useEffect(() => () => anim.current && anim.current.stop(), [])

    // Set up WebGL once.
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const state = initGL(canvas)
        glRef.current = state
        setGlOk(!!state)
        if (!state) return
        const onLost = (e: Event) => {
            e.preventDefault()
            glRef.current = null
            setGlOk(false)
        }
        canvas.addEventListener("webglcontextlost", onLost)
        return () => {
            canvas.removeEventListener("webglcontextlost", onLost)
            // Free the GPU resources when the component unmounts.
            freeGL(state.gl, state)
            glRef.current = null
        }
    }, [])

    // (Re)build the picture atlas when the images or card shape change.
    useEffect(() => {
        const state = glRef.current
        if (!glOk || !state) return
        let cancelled = false
        buildAtlas(
            list.map((i) => i.src as string),
            safeRatio,
            state.maxTex
        ).then((atlas) => {
            if (cancelled || !atlas || !glRef.current) return
            const gl = state.gl
            gl.bindTexture(gl.TEXTURE_2D, state.tex)
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
            // A picture from a server that blocks sharing would "taint" the
            // canvas and make this upload throw; then use the CSS fallback.
            try {
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas)
            } catch (err) {
                setGlOk(false)
                return
            }
            atlasRef.current = { cols: atlas.cols, rows: atlas.rows }
            dirty.current = true
            if (kickRef.current) kickRef.current()
        })
        return () => {
            cancelled = true
        }
    }, [glOk, srcKey, safeRatio])

    // Everything the draw loop needs, refreshed on every render.
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.5) : 1
    const params = {
        w: size.w, h: size.h, cardW, cardH, step, radius, count,
        edge: half,
        // The melt starts just outside the middle card.
        start: Math.min(0.85, (cardW * 0.5) / Math.max(1, half) + 0.02),
        blur, stretch, bend, glow, wobble: reduceMotion ? 0 : wobble, fade, reflection,
    }
    const paramsRef = useRef(params)
    paramsRef.current = params
    useEffect(() => {
        dirty.current = true
        if (kickRef.current) kickRef.current()
    })

    // Draw loop: runs while on screen; only redraws when something changed
    // (or every frame while Liquid Motion is on).
    useEffect(() => {
        if (!glOk) return
        let raf = 0
        let alive = true
        const draw = (time: number) => {
            const state = glRef.current
            const atlas = atlasRef.current
            const canvas = canvasRef.current
            const pr = paramsRef.current
            if (!state || !atlas || !canvas) return false
            const W = Math.max(1, Math.round(pr.w * dpr))
            const H = Math.max(1, Math.round(pr.h * dpr))
            if (canvas.width !== W || canvas.height !== H) {
                canvas.width = W
                canvas.height = H
            }
            const gl = state.gl
            const u = state.u
            gl.viewport(0, 0, W, H)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.uniform2f(u.uRes, W, H)
            gl.uniform2f(u.uCard, pr.cardW * dpr, pr.cardH * dpr)
            gl.uniform2f(u.uGrid, atlas.cols, atlas.rows)
            gl.uniform1f(u.uPos, isStatic ? 0 : pos.get())
            gl.uniform1f(u.uStep, pr.step * dpr)
            gl.uniform1f(u.uRadius, Math.min(pr.radius, pr.cardW / 2, pr.cardH / 2) * dpr)
            gl.uniform1f(u.uCount, pr.count)
            gl.uniform1f(u.uBlur, pr.blur * dpr)
            gl.uniform1f(u.uStretch, pr.stretch / 100)
            gl.uniform1f(u.uSmear, pr.bend / 100)
            gl.uniform1f(u.uRainbow, pr.glow / 100)
            gl.uniform1f(u.uFade, pr.fade / 100)
            gl.uniform1f(u.uReflect, pr.reflection ? 1 : 0)
            gl.uniform1f(u.uRGap, 10 * dpr)
            gl.uniform1f(u.uTime, isStatic ? 0 : time / 1000)
            gl.uniform1f(u.uWobble, isStatic ? 0 : pr.wobble / 100)
            gl.uniform1f(u.uEdge, pr.edge * dpr)
            gl.uniform1f(u.uStart, pr.start)
            gl.uniform1f(u.uYOff, (pr.reflection ? -pr.cardH * 0.08 : 0) * dpr)
            gl.uniform1i(u.uTex, 0)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            return true
        }
        const looping = !isStatic && inView
        const loop = (time: number) => {
            if (!alive) return
            const pr = paramsRef.current
            if (dirty.current || pr.wobble > 0) {
                if (draw(time)) dirty.current = false
            }
            raf = requestAnimationFrame(loop)
        }
        // When the loop is paused (Framer canvas, or off screen), draw a single
        // frame whenever something changes, retrying until the pictures load.
        const kick = () => {
            if (looping) return
            cancelAnimationFrame(raf)
            const once = () => {
                if (!alive) return
                if (draw(isStatic ? 0 : performance.now())) dirty.current = false
                else raf = requestAnimationFrame(once)
            }
            raf = requestAnimationFrame(once)
        }
        kickRef.current = kick
        if (looping) raf = requestAnimationFrame(loop)
        else kick()
        return () => {
            alive = false
            kickRef.current = null
            cancelAnimationFrame(raf)
        }
    }, [glOk, inView, isStatic, dpr])

    // Drag / swipe. Vertical page scroll on phones still works (pan-y).
    const drag = useRef({ x: 0, start: 0, lastX: 0, lastT: 0, v: 0 })
    const onPointerDown = (e: React.PointerEvent) => {
        if (!draggable || isStatic || e.button !== 0) return
        if ((e.target as HTMLElement).closest("button")) return
        if (anim.current) anim.current.stop()
        drag.current = {
            x: e.clientX,
            start: pos.get(),
            lastX: e.clientX,
            lastT: performance.now(),
            v: 0,
        }
        setDragging(true)
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    const onPointerMove = (e: React.PointerEvent) => {
        if (!dragging) return
        const d = drag.current
        const now = performance.now()
        const dt = Math.max(1, now - d.lastT)
        d.v = (e.clientX - d.lastX) / dt
        d.lastX = e.clientX
        d.lastT = now
        pos.set(d.start - (e.clientX - d.x) / step)
    }
    const onPointerUp = () => {
        if (!dragging) return
        setDragging(false)
        // Flick: a fast swipe moves one extra card.
        const fling = clamp((-drag.current.v * 260) / step, -2, 2)
        goTo(Math.round(pos.get() + fling), true)
    }

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowRight") {
            e.preventDefault()
            go(1)
        } else if (e.key === "ArrowLeft") {
            e.preventDefault()
            go(-1)
        }
    }

    const fadeMask =
        fade > 0
            ? "linear-gradient(90deg, transparent 0%, #000 " +
              fade +
              "%, #000 " +
              (100 - fade) +
              "%, transparent 100%)"
            : undefined

    // Simple fallback when WebGL is missing: flat row, blur grows to the sides.
    let fallback: React.ReactNode = null
    if (glOk === false) {
        const cur = isStatic ? 0 : p
        const range = Math.ceil(shown / 2) + 2
        const items: React.ReactNode[] = []
        for (let s = Math.floor(cur) - range; s <= Math.ceil(cur) + range; s++) {
            const item = list[mod(s, count)]
            const x = (s - cur) * step
            const a = Math.min(Math.abs(x) / Math.max(1, half, step * 1.5), 1.25)
            const b = blur * Math.pow(a, 1.6)
            // Images on screen are described with their alt text; the extra
            // ones kept just outside the edges (for the loop) are hidden from
            // screen readers so nothing is read twice.
            const onScreen = Math.abs(x) - cardW / 2 < half
            items.push(
                <img
                    key={s}
                    src={item.src}
                    srcSet={item.srcSet}
                    alt={onScreen ? item.alt || "" : ""}
                    aria-hidden={onScreen ? undefined : true}
                    draggable={false}
                    style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: cardW,
                        height: cardH,
                        marginLeft: -cardW / 2,
                        marginTop: -cardH / 2,
                        objectFit: "cover",
                        borderRadius: radius,
                        transform:
                            "translateX(" + x + "px) scaleY(" + (1 + (stretch / 100) * a * a * 0.5) + ")",
                        filter: b > 0.2 ? "blur(" + b.toFixed(1) + "px)" : undefined,
                    }}
                />
            )
        }
        fallback = (
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    WebkitMaskImage: fadeMask,
                    maskImage: fadeMask,
                }}
            >
                {items}
            </div>
        )
    }

    const arrowStyle = (sideName: "left" | "right"): React.CSSProperties => ({
        position: "absolute",
        top: "50%",
        [sideName]: small ? 12 : 28,
        transform: "translateY(-50%)",
        width: 44,
        height: 44,
        borderRadius: 999,
        border: "1px solid " + uiColor,
        background: "transparent",
        color: uiColor,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        zIndex: 2,
        opacity: 0.85,
        padding: 0,
    })

    const chevron = (dir: number) => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
                d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )

    const activeItem = list[active] || list[0]

    return (
        <div
            ref={rootRef}
            className={uid}
            role="region"
            aria-roledescription="carousel"
            aria-label="Image carousel"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                background,
                touchAction: draggable ? "pan-y" : "auto",
                cursor: draggable ? (dragging ? "grabbing" : "grab") : "default",
                userSelect: "none",
                outline: "none",
                ...style,
            }}
        >
            <style>
                {"." +
                    uid +
                    FOCUS_SELECTOR +
                    "{box-shadow:inset 0 0 0 2px " +
                    uiColor +
                    "}." +
                    uid +
                    " button" +
                    FOCUS_SELECTOR +
                    "{outline:2px solid " +
                    uiColor +
                    ";outline-offset:3px}"}
            </style>

            <canvas
                ref={canvasRef}
                aria-hidden="true"
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    display: glOk === false ? "none" : "block",
                    pointerEvents: "none",
                }}
            />
            {fallback}

            {arrows && (
                <>
                    <button
                        type="button"
                        aria-label="Previous image"
                        onClick={() => go(-1)}
                        style={arrowStyle("left")}
                    >
                        {chevron(-1)}
                    </button>
                    <button
                        type="button"
                        aria-label="Next image"
                        onClick={() => go(1)}
                        style={arrowStyle("right")}
                    >
                        {chevron(1)}
                    </button>
                </>
            )}

            {dots && (
                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: small ? 14 : 24,
                        display: "flex",
                        justifyContent: "center",
                        gap: 6,
                        zIndex: 2,
                    }}
                >
                    {list.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            aria-label={"Go to image " + (i + 1)}
                            aria-current={i === active ? "true" : undefined}
                            onClick={() => {
                                // Take the shortest way round the loop.
                                let diff = i - active
                                if (diff > count / 2) diff -= count
                                if (diff < -count / 2) diff += count
                                goTo(Math.round(target.current) + diff)
                            }}
                            style={{
                                width: i === active ? 22 : 8,
                                height: 8,
                                borderRadius: 999,
                                border: "none",
                                padding: 0,
                                cursor: "pointer",
                                background: uiColor,
                                opacity: i === active ? 0.95 : 0.35,
                                transition: "width 0.3s, opacity 0.3s",
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Screen readers: says which picture is in the middle */}
            <div
                aria-live="polite"
                style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                }}
            >
                {"Image " +
                    (active + 1) +
                    " of " +
                    count +
                    (activeItem && activeItem.alt ? ": " + activeItem.alt : "")}
            </div>
        </div>
    )
}

addPropertyControls(EdgeBlurCarousel, {
    images: {
        type: ControlType.Array,
        title: "Images",
        control: { type: ControlType.ResponsiveImage },
        maxCount: 30,
    },
    visible: {
        type: ControlType.Number,
        title: "Images Shown",
        description: "How many images fit across the width.",
        defaultValue: 3,
        min: 1,
        max: 9,
        step: 0.1,
    },
    mobileVisible: {
        type: ControlType.Number,
        title: "Shown (Phone)",
        description: "Images shown when the carousel is under 810px wide.",
        defaultValue: 1.4,
        min: 1,
        max: 5,
        step: 0.1,
    },
    gap: {
        type: ControlType.Number,
        title: "Gap",
        defaultValue: 48,
        min: 0,
        max: 200,
        step: 1,
        unit: "px",
    },
    ratio: {
        type: ControlType.Number,
        title: "Card Ratio",
        description: "Width ÷ height. 0.78 = portrait, 1 = square, 1.5 = landscape.",
        defaultValue: 0.78,
        min: 0.4,
        max: 2.5,
        step: 0.01,
    },
    radius: {
        type: ControlType.Number,
        title: "Radius",
        defaultValue: 18,
        min: 0,
        max: 80,
        step: 1,
        unit: "px",
    },
    blur: {
        type: ControlType.Number,
        title: "Edge Blur",
        description: "Blur on images near the left and right edges.",
        defaultValue: 18,
        min: 0,
        max: 60,
        step: 1,
        unit: "px",
    },
    stretch: {
        type: ControlType.Number,
        title: "Edge Stretch",
        description: "How much edge images flare taller.",
        defaultValue: 60,
        min: 0,
        max: 200,
        step: 1,
        unit: "%",
    },
    bend: {
        type: ControlType.Number,
        title: "Liquid Smear",
        description: "How far edge images melt outward.",
        defaultValue: 60,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
    },
    glow: {
        type: ControlType.Number,
        title: "Rainbow Edge",
        description: "Colour split in the smear.",
        defaultValue: 70,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
    },
    wobble: {
        type: ControlType.Number,
        title: "Liquid Motion",
        description: "Gentle ripple in the melted edges. 0 = still.",
        defaultValue: 25,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
    },
    fade: {
        type: ControlType.Number,
        title: "Side Fade",
        defaultValue: 6,
        min: 0,
        max: 40,
        step: 1,
        unit: "%",
    },
    reflection: {
        type: ControlType.Boolean,
        title: "Reflection",
        defaultValue: false,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    autoplay: {
        type: ControlType.Boolean,
        title: "Autoplay",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    interval: {
        type: ControlType.Number,
        title: "Pause",
        description: "Seconds each image stays in the middle.",
        defaultValue: 2.2,
        min: 0.3,
        max: 15,
        step: 0.1,
        unit: "s",
        hidden: (p: Props) => !p.autoplay,
    },
    direction: {
        type: ControlType.Enum,
        title: "Direction",
        options: ["left", "right"],
        optionTitles: ["Left", "Right"],
        displaySegmentedControl: true,
        defaultValue: "left",
        hidden: (p: Props) => !p.autoplay,
    },
    pauseOnHover: {
        type: ControlType.Boolean,
        title: "Hover Pause",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
        hidden: (p: Props) => !p.autoplay,
    },
    duration: {
        type: ControlType.Number,
        title: "Slide Time",
        defaultValue: 1.1,
        min: 0.2,
        max: 4,
        step: 0.05,
        unit: "s",
    },
    draggable: {
        type: ControlType.Boolean,
        title: "Drag / Swipe",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    arrows: {
        type: ControlType.Boolean,
        title: "Arrows",
        defaultValue: false,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    dots: {
        type: ControlType.Boolean,
        title: "Dots",
        defaultValue: false,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    uiColor: {
        type: ControlType.Color,
        title: "Arrow/Dot Color",
        defaultValue: "#FFFFFF",
    },
    background: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#0F1013",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
