import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { useInView, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Curved Lens Marquee by Cycloto (https://cycloto.com)
// An endless strip of tall cards seen through a curved lens: the card in the
// middle is big and the cards get smaller and bend toward both edges, like a
// curved screen. The strip slides on its own and also moves as you scroll
// (the section stays pinned while you scroll through it).
// The edges can fade out, blur out (progressive blur) or both.
// Pictures come from a connected CMS Collection List (or the Images list).
// Drawn with WebGL; a simple flat row is shown if WebGL is not available.

interface ImageItem {
    src?: string
    srcSet?: string
    alt?: string
}

interface Props {
    cms: React.ReactNode[]
    images: ImageItem[]
    ratio: number
    cardHeight: number
    mobileWidth: number
    gap: number
    radius: number
    edgeSize: number
    curve: number
    edgeEffect: string
    fadeSize: number
    blurAmount: number
    blurStart: number
    sideDim: number
    sideGray: number
    shine: boolean
    shineStrength: number
    autoplay: boolean
    direction: string
    speed: number
    pauseOnHover: boolean
    draggable: boolean
    stickyScroll: boolean
    scrollLength: number
    height: number
    scrollTravel: number
    background: string
    style?: React.CSSProperties
}

const IMG = "https://images.unsplash.com/photo-"
const Q = "?w=800&q=80&auto=format&fit=crop"

// Demo photos, used only when the Images list is empty.
const DEFAULT_IMAGES: ImageItem[] = [
    { src: IMG + "1485965120184-e220f721d03e" + Q, alt: "White vintage road bike against a dark wall" },
    { src: IMG + "1503376780353-7e6692767b70" + Q, alt: "Black sports car driving at dusk" },
    { src: IMG + "1618005182384-a83a8bd57fbe" + Q, alt: "Soft violet and blue abstract wave" },
    { src: IMG + "1517649763962-0c623066013b" + Q, alt: "Group of road cyclists racing" },
    { src: IMG + "1492144534655-ae79c964c9d7" + Q, alt: "Silver muscle car in a dim garage" },
    { src: IMG + "1557672172-298e090bd0f1" + Q, alt: "Deep blue and red abstract gradient" },
    { src: IMG + "1511919884226-fd3cad34687c" + Q, alt: "Yellow supercar parked under trees" },
    { src: IMG + "1534787238916-9ba6764efd4f" + Q, alt: "Empty road curving through a dark forest" },
    { src: IMG + "1544636331-e26879cd4d9b" + Q, alt: "White hypercar front under city lights" },
    { src: IMG + "1494905998402-395d579af36f" + Q, alt: "Black muscle car in warm sunset light" },
]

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

// ---------- Reading images out of a connected Collection List ----------

// Picks a sharp-enough picture from an <img>: a srcset entry at least 800px
// wide if there is one, otherwise the biggest, otherwise its src.
function pickSrc(img: HTMLImageElement) {
    const set = img.getAttribute("srcset")
    if (set) {
        let best = ""
        let bestW = 0
        let fit = ""
        let fitW = Infinity
        set.split(",").forEach((part) => {
            const bits = part.trim().split(" ").filter(Boolean)
            if (!bits.length) return
            const w = parseInt(bits[1] || "0", 10) || 0
            if (w >= bestW) {
                bestW = w
                best = bits[0]
            }
            if (w >= 800 && w < fitW) {
                fitW = w
                fit = bits[0]
            }
        })
        if (fit || best) return fit || best
    }
    return img.currentSrc || img.getAttribute("src") || ""
}

function readPics(el: HTMLElement | null): ImageItem[] {
    if (!el) return []
    const out: ImageItem[] = []
    el.querySelectorAll("img").forEach((img) => {
        const src = pickSrc(img as HTMLImageElement)
        if (!src || src.indexOf("data:") === 0) return
        out.push({ src, alt: (img as HTMLImageElement).alt || "" })
    })
    return out
}

function picsKey(list: ImageItem[]) {
    return list.map((p) => p.src + "#" + p.alt).join("|")
}

// The connected list is rendered here but kept invisible; only its images are used.
const HIDDEN: React.CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: 1,
    height: 1,
    overflow: "hidden",
    opacity: 0,
    visibility: "hidden",
    pointerEvents: "none",
}

// ---------- The lens ----------
// u = how far from the middle (0 = middle, 1 = left/right edge).
// Size at u: 1 / (1 + k * u^p). k comes from "Edge Size", p from "Curve Shape".
// Moving along the strip, the cards squeeze by the same amount, so the
// picture is never stretched, only made smaller.

// Screen x (from the middle) to strip x.
function toStrip(x: number, half: number, k: number, p: number) {
    const a = Math.abs(x) / half
    return x * (1 + (k * Math.pow(a, p)) / (p + 1))
}

// Strip x back to screen x (a few Newton steps; used by the fallback only).
function toScreen(X: number, half: number, k: number, p: number) {
    let x = X / (1 + k / (p + 1))
    for (let i = 0; i < 8; i++) {
        const a = Math.abs(x) / half
        const f = toStrip(x, half, k, p) - X
        const df = 1 + k * Math.pow(a, p)
        x -= f / df
    }
    return x
}

// ---------- WebGL shaders ----------

const VERT = [
    "attribute vec2 aPos;",
    "void main() { gl_Position = vec4(aPos, 0.0, 1.0); }",
].join(" ")

// For every pixel: undo the lens to find the point on the flat strip, find
// the card under it, and read that card from one big picture (the atlas).
// Near the edges the pixel is read 16 times around itself for the blur.
const FRAG = [
    "precision highp float;",
    "uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid; uniform vec2 uCellUV;",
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
    "  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) * uCellUV).rgb;",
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
    mips: boolean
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

// Frees everything the GPU holds for this strip. Safe to call with any of
// the parts missing (used on setup failure and when the component unmounts).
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
    const opts = { premultipliedAlpha: true, antialias: false, alpha: true }
    // WebGL2 can make smaller copies (mipmaps) of any picture size, which keeps
    // the small edge cards from flickering. WebGL1 works too, without them.
    const gl2 = canvas.getContext("webgl2", opts) as WebGLRenderingContext | null
    const gl = gl2 || (canvas.getContext("webgl", opts) as WebGLRenderingContext | null)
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
        "uRes", "uCard", "uGrid", "uCellUV", "uOff", "uStep", "uK", "uP", "uRad", "uCount",
        "uFade", "uBlur", "uBStart", "uDim", "uGray", "uShine", "uPhase", "uL", "uTex",
    ]
    const u: Record<string, WebGLUniformLocation | null> = {}
    names.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)))
    const maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
    return { gl, prog, vs, fs, buf, tex, u, maxTex, mips: !!gl2 }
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
    let cw = Math.min(720, Math.floor(maxTex / cols))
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
    ctx.fillStyle = "#1a1a1a"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    imgs.forEach((img, i) => {
        const x = (i % cols) * cw
        const y = Math.floor(i / cols) * ch
        if (!img || !img.naturalWidth) return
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
 * Curved Lens Marquee
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function CurvedLensMarquee(props: Props) {
    const {
        cms = [],
        images = [],
        ratio = 0.72,
        cardHeight = 70,
        mobileWidth = 46,
        gap = 14,
        radius = 14,
        edgeSize = 30,
        curve = 2,
        edgeEffect = "both",
        fadeSize = 18,
        blurAmount = 12,
        blurStart = 45,
        sideDim = 20,
        sideGray = 0,
        shine = true,
        shineStrength = 30,
        autoplay = true,
        direction = "left",
        speed = 60,
        pauseOnHover = false,
        draggable = true,
        stickyScroll = true,
        scrollLength = 200,
        height = 100,
        scrollTravel = 6,
        background = "#050505",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()
    const uid = "clm" + React.useId().replace(/[^a-zA-Z0-9]/g, "")

    // ---- Images from the connected Collection List ----
    // The list is rendered hidden; we read its <img> tags and keep watching
    // it, so CMS edits and filters show up straight away. On the Framer
    // canvas it is read again only when the connected layers change.
    const slotRef = useRef<HTMLDivElement>(null)
    const [cmsPics, setCmsPics] = useState<ImageItem[]>([])
    useEffect(() => {
        const read = () => {
            const next = readPics(slotRef.current)
            setCmsPics((prev) => (picsKey(prev) === picsKey(next) ? prev : next))
        }
        read()
        if (typeof MutationObserver === "undefined") return
        let t: any = 0
        const mo = new MutationObserver(() => {
            clearTimeout(t)
            t = setTimeout(read, 60)
        })
        if (slotRef.current)
            mo.observe(slotRef.current, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["src", "srcset", "alt"],
            })
        return () => {
            clearTimeout(t)
            mo.disconnect()
        }
    }, [isStatic ? cms : null])

    // Order of preference: CMS list > Images list > demo photos.
    const picked = (images || []).filter((img) => img && img.src)
    const list = cmsPics.length ? cmsPics : picked.length ? picked : DEFAULT_IMAGES
    const count = list.length
    const srcKey = list.map((i) => i.src).join("|")
    const safeRatio = clamp(ratio || 0.72, 0.3, 3)
    const dirSign = direction === "right" ? -1 : 1

    const rootRef = useRef<HTMLDivElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const inView = useInView(stageRef, { amount: 0.02 })

    // Measure the visible stage so the cards fit any screen.
    const [size, setSize] = useState({ w: 1200, h: 800 })
    useEffect(() => {
        const el = stageRef.current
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

    // Card size in the middle: a share of the height, but on phones a share
    // of the width so the middle card never gets too wide.
    const small = size.w < 810
    let cardH = (size.h * clamp(cardHeight, 10, 100)) / 100
    let cardW = cardH * safeRatio
    const maxW = (size.w * clamp(small ? mobileWidth : 46, 10, 100)) / 100
    if (cardW > maxW) {
        cardW = maxW
        cardH = cardW / safeRatio
    }
    cardW = Math.max(30, cardW)
    cardH = Math.max(30, cardH)
    const g = small ? Math.round(gap * 0.7) : gap
    const step = cardW + g
    const half = size.w / 2
    // The lens is never narrower than ~2 cards, so on phones the middle card
    // keeps a gentle curve instead of being squeezed into a point.
    const lens = Math.max(half, cardW * 1.8)
    const k = 100 / clamp(edgeSize, 5, 100) - 1
    const p = clamp(curve, 0.5, 5)
    const useFade = edgeEffect === "fade" || edgeEffect === "both"
    const useBlur = edgeEffect === "blur" || edgeEffect === "both"

    // Scroll: how far through the section we are (0 to 1).
    const { scrollYProgress } = useScroll({
        target: rootRef,
        offset: stickyScroll ? ["start start", "end end"] : ["start end", "end start"],
    })

    // Live motion state (kept outside React so nothing re-renders per frame).
    const st = useRef({
        auto: 0, // distance moved by autoplay
        drag: 0, // distance moved by dragging / flicking
        vel: 0, // flick speed
        scroll: 0, // smoothed scroll progress
        scrollTarget: 0,
        last: 0,
        phase: -0.6, // shine position
    })
    useMotionValueEvent(scrollYProgress, "change", (v: number) => {
        st.current.scrollTarget = v
    })

    const [hovered, setHovered] = useState(false)
    const dragging = useRef(false)

    // WebGL state: null = not tried yet, false = not available (use fallback).
    const [glOk, setGlOk] = useState<boolean | null>(null)
    const glRef = useRef<GLState | null>(null)
    const atlasRef = useRef<{ cols: number; rows: number; w: number; h: number } | null>(null)
    // Asks for one fresh frame while the loop is paused (Framer canvas, off screen).
    const kickRef = useRef<(() => void) | null>(null)
    const fallbackRefs = useRef<(HTMLImageElement | null)[]>([])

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
            if (state.mips) {
                gl.generateMipmap(gl.TEXTURE_2D)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
            }
            atlasRef.current = {
                cols: atlas.cols,
                rows: atlas.rows,
                w: atlas.canvas.width,
                h: atlas.canvas.height,
            }
            if (kickRef.current) kickRef.current()
        })
        return () => {
            cancelled = true
        }
    }, [glOk, srcKey, safeRatio])

    // Everything the draw loop needs, refreshed on every render.
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.75) : 1
    const params = {
        w: size.w, h: size.h, cardW, cardH, step, half, lens, k, p, count,
        radius: Math.min(radius, cardW / 2, cardH / 2),
        fade: useFade ? clamp(fadeSize, 0, 100) / 100 : 0,
        blur: useBlur ? Math.max(0, blurAmount) : 0,
        blurStart: clamp(blurStart, 0, 95) / 100,
        dim: clamp(sideDim, 0, 100) / 100,
        gray: clamp(sideGray, 0, 100) / 100,
        shine: shine && !reduceMotion ? clamp(shineStrength, 0, 100) / 100 : 0,
        speed: Math.max(0, speed) * clamp(size.w / 1200, 0.5, 1),
        play: autoplay && !reduceMotion && !(pauseOnHover && hovered),
        travel: scrollTravel * step,
        dirSign,
        list,
    }
    const paramsRef = useRef(params)
    paramsRef.current = params
    useEffect(() => {
        if (kickRef.current) kickRef.current()
    })

    // Draw loop: runs every frame while on screen (not on the Framer canvas).
    useEffect(() => {
        let raf = 0
        let alive = true
        const offsetNow = () => {
            const s = st.current
            const pr = paramsRef.current
            if (isStatic) return 0
            return s.auto + s.drag + s.scroll * pr.travel * pr.dirSign
        }
        const draw = () => {
            const pr = paramsRef.current
            const off = offsetNow()
            if (glOk === false) {
                // Fallback: position plain images along the same lens.
                const first = Math.floor(off / pr.step) - 7
                fallbackRefs.current.forEach((img, i) => {
                    if (!img) return
                    const slot = first + i
                    const X = slot * pr.step - off
                    const x = toScreen(X, pr.lens, pr.k, pr.p)
                    const a = Math.min(Math.abs(x) / pr.half, 1.5)
                    const sc = 1 / (1 + pr.k * Math.pow(Math.abs(x) / pr.lens, pr.p))
                    const item = pr.list[mod(slot, pr.count)]
                    if (img.getAttribute("src") !== item.src) {
                        img.src = item.src as string
                        img.alt = item.alt || ""
                    }
                    img.style.transform = "translateX(" + x.toFixed(1) + "px) scale(" + sc.toFixed(4) + ")"
                    img.style.opacity = a > 1.05 ? "0" : String(1 - pr.dim * Math.min(1, a))
                })
                return true
            }
            const state = glRef.current
            const atlas = atlasRef.current
            const canvas = canvasRef.current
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
            gl.uniform2f(u.uCellUV, 1 / atlas.cols, 1 / atlas.rows)
            gl.uniform1f(u.uOff, off * dpr)
            gl.uniform1f(u.uStep, pr.step * dpr)
            gl.uniform1f(u.uK, pr.k)
            gl.uniform1f(u.uP, pr.p)
            gl.uniform1f(u.uRad, pr.radius * dpr)
            gl.uniform1f(u.uCount, pr.count)
            gl.uniform1f(u.uFade, pr.fade)
            gl.uniform1f(u.uBlur, pr.blur * dpr)
            gl.uniform1f(u.uBStart, pr.blurStart)
            gl.uniform1f(u.uDim, pr.dim)
            gl.uniform1f(u.uGray, pr.gray)
            gl.uniform1f(u.uShine, isStatic ? 0 : pr.shine)
            gl.uniform1f(u.uPhase, st.current.phase)
            gl.uniform1f(u.uL, pr.lens * dpr)
            gl.uniform1i(u.uTex, 0)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            return true
        }
        const looping = !isStatic && inView && glOk !== null
        const loop = (time: number) => {
            if (!alive) return
            const s = st.current
            const pr = paramsRef.current
            const dt = s.last ? Math.min(0.05, (time - s.last) / 1000) : 0
            s.last = time
            if (pr.play && !dragging.current) s.auto += pr.dirSign * pr.speed * dt
            if (!dragging.current) {
                s.drag += s.vel * dt
                s.vel *= Math.exp(-dt * 3.5)
                if (Math.abs(s.vel) < 1) s.vel = 0
            }
            s.scroll += (s.scrollTarget - s.scroll) * Math.min(1, dt * 9)
            // Shine sweeps across the middle card every ~4 seconds.
            s.phase += dt * 0.55
            if (s.phase > 1.6) s.phase = -0.9
            draw()
            raf = requestAnimationFrame(loop)
        }
        // While the loop is paused, draw a single frame when something
        // changes, retrying until the pictures have loaded.
        const kick = () => {
            if (looping) return
            cancelAnimationFrame(raf)
            const once = () => {
                if (!alive) return
                if (!draw()) raf = requestAnimationFrame(once)
            }
            raf = requestAnimationFrame(once)
        }
        kickRef.current = kick
        st.current.last = 0
        if (looping) raf = requestAnimationFrame(loop)
        else kick()
        return () => {
            alive = false
            kickRef.current = null
            cancelAnimationFrame(raf)
        }
    }, [glOk, inView, isStatic, dpr])

    // Drag / swipe. Vertical page scroll on phones still works (pan-y).
    const dragInfo = useRef({ x: 0, start: 0, lastX: 0, lastT: 0, v: 0 })
    const onPointerDown = (e: React.PointerEvent) => {
        if (!draggable || isStatic || e.button !== 0) return
        dragging.current = true
        st.current.vel = 0
        dragInfo.current = {
            x: e.clientX,
            start: st.current.drag,
            lastX: e.clientX,
            lastT: performance.now(),
            v: 0,
        }
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    const onPointerMove = (e: React.PointerEvent) => {
        if (!dragging.current) return
        const d = dragInfo.current
        const now = performance.now()
        const dt = Math.max(1, now - d.lastT)
        d.v = d.v * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4
        d.lastX = e.clientX
        d.lastT = now
        // Dragging in the middle moves the strip 1:1 with the finger.
        st.current.drag = d.start - (e.clientX - d.x)
    }
    const onPointerUp = () => {
        if (!dragging.current) return
        dragging.current = false
        // Keep gliding a little after letting go (px per second).
        st.current.vel = clamp(-dragInfo.current.v * 1000, -4000, 4000)
    }

    // Arrow keys glide the strip about one card.
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault()
            st.current.vel = (e.key === "ArrowRight" ? 1 : -1) * step * 3.5
            if (kickRef.current) kickRef.current()
        }
    }

    // Fallback (no WebGL): a row of plain images placed along the same lens.
    let fallback: React.ReactNode = null
    if (glOk === false) {
        const slots: React.ReactNode[] = []
        for (let i = 0; i < 16; i++) {
            slots.push(
                <img
                    key={i}
                    ref={(el) => {
                        fallbackRefs.current[i] = el
                    }}
                    src={list[mod(i - 7, count)].src}
                    alt=""
                    aria-hidden="true"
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
                        transform: "translateX(" + (i - 7) * step + "px)",
                    }}
                />
            )
        }
        const fadeMask = useFade
            ? "linear-gradient(90deg, transparent 0%, #000 " +
              fadeSize / 2 +
              "%, #000 " +
              (100 - fadeSize / 2) +
              "%, transparent 100%)"
            : undefined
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
                {slots}
            </div>
        )
    }

    // Height: pinned mode = one screen + the scroll length; otherwise a set height.
    // On the Framer canvas a fixed preview height is used.
    const rootHeight = isStatic
        ? stickyScroll
            ? 800
            : Math.round(clamp(height, 10, 300) * 8)
        : stickyScroll
          ? "calc(100vh + " + clamp(scrollLength, 0, 2000) + "vh)"
          : clamp(height, 10, 300) + "vh"
    const pinned = stickyScroll && !isStatic

    const label =
        "Image strip: " +
        list
            .map((i) => i.alt)
            .filter(Boolean)
            .join(", ")

    return (
        <div
            ref={rootRef}
            className={uid}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: rootHeight,
                background,
            }}
        >
            <style>
                {"." + uid + " .clm-stage" + FOCUS_SELECTOR +
                    "{outline:2px solid #ffffff;outline-offset:-4px}"}
            </style>
            {/* Connected Collection List renders here, hidden. Only its images are used. */}
            <div ref={slotRef} aria-hidden="true" style={HIDDEN}>
                {cms}
            </div>
            <div
                ref={stageRef}
                className="clm-stage"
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
                    position: pinned ? "sticky" : "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: pinned ? "100vh" : "100%",
                    overflow: "hidden",
                    touchAction: "pan-y",
                    cursor: draggable && !isStatic ? "grab" : "default",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                }}
            >
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={label}
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        display: glOk === false ? "none" : "block",
                    }}
                />
                {fallback}
            </div>
        </div>
    )
}

addPropertyControls(CurvedLensMarquee, {
    cms: {
        type: ControlType.Array,
        title: "CMS",
        description: "Connect a Collection List with an image in each item.",
        control: { type: ControlType.ComponentInstance },
        maxCount: 5,
    },
    images: {
        type: ControlType.Array,
        title: "Images",
        description: "Used when no CMS list is connected.",
        control: { type: ControlType.ResponsiveImage },
        maxCount: 24,
    },
    ratio: {
        type: ControlType.Number,
        title: "Image Ratio",
        min: 0.4,
        max: 2,
        step: 0.01,
        defaultValue: 0.72,
        description: "Width ÷ height. 0.72 = tall poster.",
    },
    cardHeight: {
        type: ControlType.Number,
        title: "Center Height",
        min: 20,
        max: 95,
        step: 1,
        unit: "%",
        defaultValue: 70,
    },
    mobileWidth: {
        type: ControlType.Number,
        title: "Phone Width",
        min: 20,
        max: 90,
        step: 1,
        unit: "%",
        defaultValue: 46,
        description: "Middle card width on screens under 810px.",
    },
    gap: { type: ControlType.Number, title: "Gap", min: 0, max: 80, step: 1, unit: "px", defaultValue: 14 },
    radius: { type: ControlType.Number, title: "Radius", min: 0, max: 60, step: 1, unit: "px", defaultValue: 14 },
    edgeSize: {
        type: ControlType.Number,
        title: "Edge Size",
        min: 10,
        max: 100,
        step: 1,
        unit: "%",
        defaultValue: 30,
        description: "Card size at the edges. Lower = stronger curve.",
    },
    curve: {
        type: ControlType.Number,
        title: "Curve Shape",
        min: 0.6,
        max: 4,
        step: 0.1,
        defaultValue: 2,
        description: "Low = pointed lens, high = flat middle.",
    },
    edgeEffect: {
        type: ControlType.Enum,
        title: "Edge Effect",
        options: ["both", "fade", "blur", "none"],
        optionTitles: ["Fade + Blur", "Fade", "Progressive Blur", "None"],
        defaultValue: "both",
    },
    fadeSize: {
        type: ControlType.Number,
        title: "Fade Size",
        min: 1,
        max: 80,
        step: 1,
        unit: "%",
        defaultValue: 18,
        hidden: (p: Props) => p.edgeEffect !== "fade" && p.edgeEffect !== "both",
    },
    blurAmount: {
        type: ControlType.Number,
        title: "Blur",
        min: 1,
        max: 40,
        step: 1,
        unit: "px",
        defaultValue: 12,
        hidden: (p: Props) => p.edgeEffect !== "blur" && p.edgeEffect !== "both",
    },
    blurStart: {
        type: ControlType.Number,
        title: "Blur Starts",
        min: 0,
        max: 90,
        step: 1,
        unit: "%",
        defaultValue: 45,
        description: "How far from the middle the blur begins.",
        hidden: (p: Props) => p.edgeEffect !== "blur" && p.edgeEffect !== "both",
    },
    sideDim: {
        type: ControlType.Number,
        title: "Side Dim",
        min: 0,
        max: 90,
        step: 1,
        unit: "%",
        defaultValue: 20,
    },
    sideGray: {
        type: ControlType.Number,
        title: "Side Grayscale",
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
        defaultValue: 0,
    },
    shine: { type: ControlType.Boolean, title: "Center Shine", defaultValue: true },
    shineStrength: {
        type: ControlType.Number,
        title: "Shine",
        min: 5,
        max: 100,
        step: 1,
        unit: "%",
        defaultValue: 30,
        hidden: (p: Props) => !p.shine,
    },
    autoplay: { type: ControlType.Boolean, title: "Autoplay", defaultValue: true },
    direction: {
        type: ControlType.Enum,
        title: "Direction",
        options: ["left", "right"],
        optionTitles: ["Left", "Right"],
        displaySegmentedControl: true,
        defaultValue: "left",
    },
    speed: {
        type: ControlType.Number,
        title: "Speed",
        min: 0,
        max: 400,
        step: 5,
        unit: "px/s",
        defaultValue: 60,
        hidden: (p: Props) => !p.autoplay,
    },
    pauseOnHover: {
        type: ControlType.Boolean,
        title: "Hover Pause",
        defaultValue: false,
        hidden: (p: Props) => !p.autoplay,
    },
    draggable: { type: ControlType.Boolean, title: "Draggable", defaultValue: true },
    stickyScroll: {
        type: ControlType.Boolean,
        title: "Sticky Scroll",
        defaultValue: true,
        description: "Pins the strip while the page scrolls through it.",
    },
    scrollLength: {
        type: ControlType.Number,
        title: "Scroll Length",
        min: 0,
        max: 800,
        step: 10,
        unit: "vh",
        defaultValue: 200,
        hidden: (p: Props) => !p.stickyScroll,
    },
    height: {
        type: ControlType.Number,
        title: "Height",
        min: 20,
        max: 200,
        step: 1,
        unit: "vh",
        defaultValue: 100,
        hidden: (p: Props) => p.stickyScroll,
    },
    scrollTravel: {
        type: ControlType.Number,
        title: "Scroll Travel",
        min: 0,
        max: 30,
        step: 0.5,
        unit: "cards",
        defaultValue: 6,
        description: "Extra cards the strip moves while you scroll.",
    },
    background: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#050505",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
