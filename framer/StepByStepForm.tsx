// Step by Step Form by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"

// A contact form that asks one question at a time, on a frosted glass card
// over an animated shader, image, video or solid background.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type StepType = "single" | "multi" | "text" | "message" | "email" | "phone" | "details"
type Background = "silk" | "aurora" | "liquid" | "image" | "video" | "color" | "none"
type Status = "idle" | "sending" | "done" | "error"

type Step = {
    type?: StepType
    title?: string
    subtitle?: string
    name?: string
    options?: string
    placeholder?: string
    required?: boolean
    askPhone?: boolean
    askCompany?: boolean
}
type Answers = Record<string, string | string[]>
/** What On Submit receives: one entry per question (multi-choice answers joined with ", ") plus name, email, phone and company. */
export type SubmitData = Record<string, string>

const DEF = {
    texts: {
        stepText: "Step {n} of {total}",
        back: "Back",
        next: "Continue",
        submit: "Send message",
        sending: "Sending…",
        enterHint: "or press Enter ↵",
        nameLabel: "Your name",
        namePlaceholder: "Jane Smith",
        emailLabel: "Email",
        emailPlaceholder: "you@company.com",
        phoneLabel: "Phone (optional)",
        phonePlaceholder: "+1 555 000 0000",
        companyLabel: "Company (optional)",
        companyPlaceholder: "Company name",
    },
    messages: {
        required: "Please fill this in.",
        choose: "Please choose an option.",
        email: "Please enter a valid email address.",
        phone: "Please enter a valid phone number.",
        sendError: "Something went wrong. Please try again.",
    },
    success: {
        title: "Thanks, {name}!",
        text: "Your message is on its way. We'll get back to you within one business day.",
        button: "Send another",
    },
    colors: {
        text: "#FFFFFF",
        muted: "rgba(255, 255, 255, 0.62)",
        accent: "#FFFFFF",
        accentText: "#08090F",
        field: "rgba(255, 255, 255, 0.06)",
        fieldBorder: "rgba(255, 255, 255, 0.14)",
        focus: "rgba(255, 255, 255, 0.7)",
        option: "rgba(255, 255, 255, 0.05)",
        optionHover: "rgba(255, 255, 255, 0.09)",
        optionSelected: "rgba(255, 255, 255, 0.16)",
        selectedBorder: "rgba(255, 255, 255, 0.75)",
        progress: "#FFFFFF",
        error: "#FF8A9B",
    },
    glass: {
        width: 560,
        padding: 40,
        paddingPhone: 22,
        radius: 28,
        tint: "rgba(16, 18, 30, 0.42)",
        blur: 28,
        border: "rgba(255, 255, 255, 0.14)",
        sheen: 0.12,
        shadow: true,
    },
}

type Texts = typeof DEF.texts
type Messages = typeof DEF.messages
type Success = typeof DEF.success
type Colors = typeof DEF.colors
type Glass = typeof DEF.glass
type FontValue = React.CSSProperties
type ResponsiveImage = { src: string; srcSet?: string; alt?: string }

export interface StepByStepFormProps {
    steps?: Step[]
    autoAdvance?: boolean
    /** Called once a visitor sends the form. Return a promise to show "Sending…" until it settles; a rejected promise shows the error message. */
    onSubmit?: (data: SubmitData) => void | Promise<unknown>
    texts?: Partial<Texts>
    messages?: Partial<Messages>
    success?: Partial<Success>
    colors?: Partial<Colors>
    glass?: Partial<Glass>
    titleFont?: FontValue
    bodyFont?: FontValue
    background?: Background
    shaderBase?: string
    shaderColor1?: string
    shaderColor2?: string
    shaderColor3?: string
    shaderSpeed?: number
    shaderScale?: number
    shaderStrength?: number
    shaderGrain?: number
    shaderQuality?: "low" | "medium" | "high"
    bgImage?: ResponsiveImage
    bgVideo?: string
    bgColor?: string
    dim?: string
    fullScreen?: boolean
    outerPadding?: number
    outerPaddingPhone?: number
    previewStep?: number
    previewDone?: boolean
    animate?: boolean
    style?: React.CSSProperties
}

type FieldKind = "text" | "email" | "tel" | "message" | "name" | "company"
type FieldCommon = {
    id: string
    name: string
    className: string
    value: string
    placeholder: string
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
    "aria-invalid"?: boolean
    "aria-describedby"?: string
    "data-first-field"?: string
    readOnly: boolean
}

const DEFAULT_STEPS: Step[] = [
    {
        type: "single",
        title: "What can we help you with?",
        subtitle: "Pick the one that fits best.",
        name: "service",
        options: "Website, Branding, Product design, Something else",
        required: true,
    },
    {
        type: "single",
        title: "What's your budget?",
        subtitle: "A rough range is fine.",
        name: "budget",
        options: "Under $5k, $5k – $15k, $15k – $50k, $50k+",
        required: true,
    },
    {
        type: "message",
        title: "Tell us about your project",
        subtitle: "Goals, timeline, links: anything that helps.",
        name: "message",
        placeholder: "We're launching a new product and need…",
        required: true,
    },
    {
        type: "details",
        title: "How can we reach you?",
        subtitle: "We'll reply within one business day.",
        required: true,
        askPhone: false,
        askCompany: true,
    },
]

const slug = (s: string) =>
    String(s || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40)
const splitOptions = (s?: string) =>
    String(s || "")
        .split(/\n|,/)
        .map((x) => x.trim())
        .filter(Boolean)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const fontPx = (f: FontValue | undefined, fb: number) => {
    const n = parseFloat(String((f && f.fontSize) || fb))
    return isFinite(n) ? n : fb
}
const fill = (tpl: string, vars: Record<string, string | number>) =>
    String(tpl || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m))
const stepKey = (s: Step, i: number) => s.name || slug(s.title || "") || "question_" + (i + 1)

// ---------- Shaders ----------

function parseColor(input: string, fb: number[]): number[] {
    let s = String(input || "").trim()
    const v = s.match(/^var\([^,]+,\s*(.+)\)$/)
    if (v) s = v[1].trim()
    let m = s.match(/^#([0-9a-f]{3,8})$/i)
    if (m) {
        let h = m[1]
        if (h.length === 3 || h.length === 4)
            h = h
                .split("")
                .map((c) => c + c)
                .join("")
        return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]
    }
    m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
    if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255]
    return fb
}

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

const HEAD = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;",
    "uniform float uGrain;uniform float uAmount;uniform float uScale;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.-2.*f);",
    "return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}",
    "float fbm(vec2 p){float v=0.;float a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*noise(p);p=r*p*2.02;a*=.5;}return v;}",
    "vec3 finish(vec3 col,vec2 uv){vec2 c=uv-.5;col*=1.-.55*dot(c,c);",
    "col+=(hash(gl_FragCoord.xy+fract(uTime*7.)*91.)-.5)*uGrain*.09;return col;}",
].join("\n")

const FRAG: Record<string, string> = {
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
        "gl_FragColor=vec4(finish(col,uv),1.);}",
    ].join("\n"),
    // Liquid: wavy bands of colour flowing sideways
    liquid: [
        "void main(){vec2 uv=gl_FragCoord.xy/uRes;",
        "vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y)*(1.4/uScale);",
        "float t=uTime*.18;",
        "float w=fbm(p*1.3+vec2(t*.3,-t*.2));",
        "float b=p.y*2.2+.5*sin(p.x*1.8+t)+.25*sin(p.x*3.1-t*1.3)+1.6*w;",
        "float s=.5+.5*sin(b*3.1416);",
        "float s2=.5+.5*sin(b*1.1+t*.7+1.);",
        "vec3 col=mix(uC1,uC2,smoothstep(.2,.8,s2));",
        "col=mix(col,uC3,pow(s,6.)*.7);",
        "float band=smoothstep(.15,.85,s);",
        "col=mix(uC0,col,band*uAmount);",
        "gl_FragColor=vec4(finish(col,uv),1.);}",
    ].join("\n"),
}

const FALLBACK_RGB = [
    [0.02, 0.02, 0.05],
    [0.14, 0.25, 1],
    [0.48, 0.36, 1],
    [0, 0.72, 1],
]

function ShaderLayer(p: {
    kind: string
    colors: string[]
    speed: number
    scale: number
    grain: number
    amount: number
    quality: number
    still: boolean
}) {
    const ref = useRef<HTMLCanvasElement>(null)
    const live = useRef(p)
    live.current = p
    const redraw = useRef<() => void>(() => {})
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        const canvas = ref.current
        if (!canvas) return
        let gl: WebGLRenderingContext | null = null
        try {
            gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false }) as WebGLRenderingContext | null
        } catch (e) {}
        if (!gl) {
            setFailed(true)
            return
        }
        const g = gl
        const compile = (type: number, src: string) => {
            const s = g.createShader(type)
            if (!s) return null
            g.shaderSource(s, src)
            g.compileShader(s)
            return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null
        }
        const vs = compile(g.VERTEX_SHADER, VERT)
        const fs = compile(g.FRAGMENT_SHADER, HEAD + "\n" + (FRAG[p.kind] || FRAG.silk))
        const prog = g.createProgram()
        if (!vs || !fs || !prog) {
            setFailed(true)
            return
        }
        g.attachShader(prog, vs)
        g.attachShader(prog, fs)
        g.linkProgram(prog)
        if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
            setFailed(true)
            return
        }
        g.useProgram(prog)
        const buf = g.createBuffer()
        g.bindBuffer(g.ARRAY_BUFFER, buf)
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
        const loc = g.getAttribLocation(prog, "p")
        g.enableVertexAttribArray(loc)
        g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
        const U = (n: string) => g.getUniformLocation(prog, n)
        const u = {
            res: U("uRes"),
            time: U("uTime"),
            c: [U("uC0"), U("uC1"), U("uC2"), U("uC3")],
            grain: U("uGrain"),
            amount: U("uAmount"),
            scale: U("uScale"),
        }

        let raf = 0
        let inView = true
        let time = 14
        let last = 0
        const draw = () => {
            const q = live.current
            const dpr = Math.min(window.devicePixelRatio || 1, 2) * q.quality
            const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
            const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            g.viewport(0, 0, w, h)
            g.uniform2f(u.res, w, h)
            g.uniform1f(u.time, time)
            for (let i = 0; i < 4; i++) {
                const c = parseColor(q.colors[i], FALLBACK_RGB[i])
                g.uniform3f(u.c[i], c[0], c[1], c[2])
            }
            g.uniform1f(u.grain, q.grain)
            g.uniform1f(u.amount, q.amount)
            g.uniform1f(u.scale, Math.max(0.2, q.scale))
            g.drawArrays(g.TRIANGLES, 0, 3)
        }
        const running = () => inView && !document.hidden && !live.current.still
        const loop = (now: number) => {
            raf = 0
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            time += dt * live.current.speed
            draw()
            if (running()) raf = requestAnimationFrame(loop)
        }
        const start = () => {
            if (!raf && running()) {
                last = 0
                raf = requestAnimationFrame(loop)
            }
        }
        redraw.current = () => {
            if (!raf) draw()
            start()
        }
        draw()
        start()

        const io = typeof IntersectionObserver !== "undefined"
            ? new IntersectionObserver((entries) => {
                  inView = entries[0] ? entries[0].isIntersecting : true
                  start()
              })
            : null
        if (io) io.observe(canvas)
        const onVis = () => start()
        document.addEventListener("visibilitychange", onVis)
        const ro = typeof ResizeObserver !== "undefined"
            ? new ResizeObserver(() => {
                  if (!raf) draw()
              })
            : null
        if (ro) ro.observe(canvas)

        return () => {
            cancelAnimationFrame(raf)
            if (io) io.disconnect()
            if (ro) ro.disconnect()
            document.removeEventListener("visibilitychange", onVis)
            redraw.current = () => {}
            const lose = g.getExtension("WEBGL_lose_context")
            if (lose) lose.loseContext()
        }
    }, [p.kind])

    // Settings changed (or paused): draw a fresh frame
    useEffect(() => {
        redraw.current()
    }, [p.colors.join("|"), p.grain, p.amount, p.scale, p.quality, p.still, p.speed])

    if (failed) {
        return (
            <div
                aria-hidden="true"
                style={{
                    position: "absolute",
                    inset: 0,
                    background:
                        "radial-gradient(60% 60% at 25% 30%, " + p.colors[1] + ", transparent 70%), radial-gradient(55% 55% at 75% 70%, " +
                        p.colors[2] + ", transparent 70%), " + p.colors[0],
                }}
            />
        )
    }
    return <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
}

// ---------- Small parts ----------

function Check(p: { size: number; color: string; draw?: boolean }) {
    return (
        <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: "block" }}>
            <motion.path
                d="M5 12.5l4.2 4.2L19 7"
                stroke={p.color}
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={p.draw ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
            />
        </svg>
    )
}

function Arrow(p: { color: string; flip?: boolean }) {
    return (
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: "block", transform: p.flip ? "scaleX(-1)" : undefined }}>
            <path d="M5 12h14M13 6l6 6-6 6" stroke={p.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * Step by Step Form
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 820
 */
export default function StepByStepForm(props: StepByStepFormProps) {
    const steps: Step[] = Array.isArray(props.steps) && props.steps.length ? props.steps : DEFAULT_STEPS
    const T = { ...DEF.texts, ...props.texts }
    const M = { ...DEF.messages, ...props.messages }
    const S = { ...DEF.success, ...props.success }
    const C = { ...DEF.colors, ...props.colors }
    const G = { ...DEF.glass, ...props.glass }
    const titleFont: FontValue = props.titleFont || {}
    const bodyFont: FontValue = props.bodyFont || {}
    const animate = props.animate !== false

    // Static renderers (the canvas, thumbnails, previews) get a fully still result:
    // no animation, no video playback, a single shader frame, no interaction.
    const isStatic = useIsStaticRenderer()
    const reduce = useReducedMotion()
    const moving = animate && !reduce && !isStatic
    const rid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
    const cls = "cyc-msf-" + rid

    const rootRef = useRef<HTMLDivElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const innerRef = useRef<HTMLDivElement>(null)
    const navRef = useRef<HTMLDivElement>(null)
    const trapRef = useRef<HTMLInputElement>(null)
    const interacted = useRef(false)
    const advanceTimer = useRef(0)
    const pointerPick = useRef(false)

    const [rootW, setRootW] = useState(1200)
    const [innerH, setInnerH] = useState<number | "auto">("auto")
    const [canHover, setCanHover] = useState(true)
    const [stepState, setStep] = useState(0)
    const [dir, setDir] = useState(1)
    const [answers, setAnswers] = useState<Answers>({})
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [statusState, setStatus] = useState<Status>("idle")

    const total = steps.length
    const step = isStatic ? Math.min(Math.max(1, Math.round(props.previewStep || 1)), total) - 1 : Math.min(stepState, total - 1)
    const status = isStatic ? (props.previewDone ? "done" : "idle") : statusState
    const current: Step = steps[step] || {}
    const type: StepType = current.type || "single"
    const isLast = step === total - 1

    useEffect(() => {
        try {
            setCanHover(window.matchMedia("(hover: hover) and (pointer: fine)").matches)
        } catch (e) {}
        return () => window.clearTimeout(advanceTimer.current)
    }, [])

    // Width decides the phone layout (measured on the component itself)
    useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(() => setRootW(el.offsetWidth))
        ro.observe(el)
        setRootW(el.offsetWidth)
        return () => ro.disconnect()
    }, [])

    // The card grows and shrinks smoothly to fit each step
    const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect
    useIso(() => {
        const el = innerRef.current
        if (!el) return
        const measure = () => setInnerH(el.offsetHeight)
        measure()
        if (typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    // Phones: when the keyboard opens, keep the Continue button in view
    useEffect(() => {
        if (isStatic || canHover) return
        const vv = window.visualViewport
        if (!vv) return
        const onResize = () => {
            const a = document.activeElement
            const nav = navRef.current
            if (!nav || !a || !cardRef.current || !cardRef.current.contains(a)) return
            if (a.tagName !== "INPUT" && a.tagName !== "TEXTAREA") return
            const r = nav.getBoundingClientRect()
            if (r.bottom > vv.height - 8) window.scrollBy({ top: r.bottom - vv.height + 16, behavior: "smooth" })
        }
        vv.addEventListener("resize", onResize)
        return () => vv.removeEventListener("resize", onResize)
    }, [canHover, isStatic])

    // After a new step has slid in: bring the card into view and focus the question
    const focusStep = (def: unknown) => {
        if (def !== "center" || isStatic || !interacted.current) return
        const card = cardRef.current
        if (!card) return
        const r = card.getBoundingClientRect()
        if (r.top < 0) window.scrollBy({ top: r.top - 16, behavior: moving ? "smooth" : "auto" })
        const target =
            (canHover && (card.querySelector("[data-first-field]") as HTMLElement | null)) ||
            (card.querySelector("[data-step-title]") as HTMLElement | null)
        if (target) target.focus({ preventScroll: true })
    }

    // ---- Answers ----
    const keyFor = (i: number) => stepKey(steps[i] || {}, i)
    const setValue = (k: string, v: string | string[]) => {
        setAnswers((a) => ({ ...a, [k]: v }))
        if (errors[k]) setErrors((e) => {
            const n = { ...e }
            delete n[k]
            return n
        })
    }

    const validate = (i: number, a: Answers) => {
        const s = steps[i] || {}
        const t = s.type || "single"
        const k = keyFor(i)
        const req = s.required !== false
        const e: Record<string, string> = {}
        const str = (x: string | string[] | undefined) => String(x || "").trim()
        if (t === "single") {
            if (req && !str(a[k])) e[k] = M.choose
        } else if (t === "multi") {
            if (req && !(Array.isArray(a[k]) && (a[k] as string[]).length)) e[k] = M.choose
        } else if (t === "email") {
            if (!str(a[k])) {
                if (req) e[k] = M.required
            } else if (!EMAIL_RE.test(str(a[k]))) e[k] = M.email
        } else if (t === "phone") {
            if (!str(a[k])) {
                if (req) e[k] = M.required
            } else if (str(a[k]).replace(/\D/g, "").length < 6) e[k] = M.phone
        } else if (t === "details") {
            if (!str(a.name)) e.name = M.required
            if (!str(a.email)) e.email = M.required
            else if (!EMAIL_RE.test(str(a.email))) e.email = M.email
            if (s.askPhone && str(a.phone) && str(a.phone).replace(/\D/g, "").length < 6) e.phone = M.phone
        } else if (req && !str(a[k])) e[k] = M.required
        return e
    }

    const payload = (a: Answers): SubmitData => {
        const out: SubmitData = {}
        steps.forEach((s, i) => {
            const t = s.type || "single"
            if (t === "details") {
                out.name = String(a.name || "").trim()
                out.email = String(a.email || "").trim()
                if (s.askPhone) out.phone = String(a.phone || "").trim()
                if (s.askCompany) out.company = String(a.company || "").trim()
            } else {
                const v = a[keyFor(i)]
                out[keyFor(i)] = Array.isArray(v) ? v.join(", ") : String(v || "").trim()
            }
        })
        return out
    }

    const send = async (a: Answers) => {
        if (trapRef.current && trapRef.current.value) {
            setStatus("done") // a bot filled the hidden field: pretend it worked, send nothing
            return
        }
        // No network request here: the answers are handed to the project
        // through the On Submit event (props.onSubmit receives them as an object).
        const data = payload(a)
        const handler = props.onSubmit
        if (typeof handler !== "function") {
            setStatus("done")
            return
        }
        setStatus("sending")
        try {
            await Promise.resolve(handler(data))
            setStatus("done")
        } catch (err) {
            setStatus("error")
        }
    }

    const goNext = (override?: Answers) => {
        if (isStatic || statusState === "sending") return
        interacted.current = true
        window.clearTimeout(advanceTimer.current)
        const a = override || answers
        const e = validate(step, a)
        setErrors(e)
        if (Object.keys(e).length) {
            window.setTimeout(() => {
                const first = cardRef.current && (cardRef.current.querySelector('[aria-invalid="true"]') as HTMLElement | null)
                if (first) first.focus({ preventScroll: true })
            }, 0)
            return
        }
        if (isLast) {
            send(a)
            return
        }
        setDir(1)
        setStep(step + 1)
        if (statusState === "error") setStatus("idle")
    }
    const goBack = () => {
        if (isStatic || step === 0) return
        interacted.current = true
        window.clearTimeout(advanceTimer.current)
        setErrors({})
        setDir(-1)
        setStep(step - 1)
        if (statusState === "error") setStatus("idle")
    }
    const restart = () => {
        interacted.current = true
        setAnswers({})
        setErrors({})
        setDir(-1)
        setStep(0)
        setStatus("idle")
    }

    // ---- Layout numbers ----
    const phone = rootW < 600
    const outer = phone ? props.outerPaddingPhone ?? 16 : props.outerPadding ?? 48
    const pad = phone ? G.paddingPhone : G.padding
    const cardW = Math.min(G.width, Math.max(240, rootW - outer * 2))
    const twoCols = cardW - pad * 2 >= 420
    const titlePx = fontPx(titleFont, 28)
    const bodyPx = fontPx(bodyFont, 15)
    const inputPx = Math.max(16, bodyPx) // 16px or more stops iPhones zooming in
    const fieldH = 52

    const fullScreen = props.fullScreen !== false
    const css =
        "." + cls + "{-webkit-tap-highlight-color:transparent}" +
        (fullScreen && !isStatic ? "." + cls + "{min-height:100vh;min-height:100svh}" : "") +
        "." + cls + " *{box-sizing:border-box}" +
        "." + cls + " .msf-field{width:100%;margin:0;border:1px solid " + C.fieldBorder + ";background:" + C.field + ";color:" + C.text +
        ";border-radius:" + Math.round(G.radius * 0.45) + "px;padding:0 16px;height:" + fieldH + "px;font:inherit;font-size:" + inputPx +
        "px;line-height:1.4;outline:none;-webkit-appearance:none;appearance:none;transition:border-color .2s ease,box-shadow .2s ease}" +
        "." + cls + " textarea.msf-field{height:auto;min-height:" + (phone ? 120 : 140) + "px;padding:14px 16px;resize:vertical;display:block}" +
        "." + cls + " .msf-field::placeholder{color:" + C.muted + ";opacity:.75}" +
        "." + cls + " .msf-field:focus{border-color:" + C.focus + ";box-shadow:0 0 0 3px " + C.field + "}" +
        "." + cls + " .msf-field[aria-invalid=true]{border-color:" + C.error + "}" +
        "." + cls + " .msf-field:-webkit-autofill{-webkit-text-fill-color:" + C.text + ";caret-color:" + C.text +
        ";transition:background-color 100000s 0s,color 100000s 0s}" +
        "." + cls + " .msf-opt{background:" + C.option + ";border:1px solid " + C.fieldBorder + ";transition:background .2s ease,border-color .2s ease,transform .15s ease}" +
        "." + cls + " .msf-opt:hover{background:" + C.optionHover + "}" +
        "." + cls + " .msf-opt:active{transform:scale(.985)}" +
        "." + cls + " .msf-opt.is-on{background:" + C.optionSelected + ";border-color:" + C.selectedBorder + "}" +
        "." + cls + " .msf-opt:has(input:focus-visible){outline:2px solid " + C.focus + ";outline-offset:2px}" +
        "." + cls + " .msf-sr{position:absolute;top:0;left:0;width:1px;height:1px;margin:0;padding:0;opacity:0;overflow:hidden;clip:rect(0 0 0 0);pointer-events:none}" +
        "." + cls + " .msf-main{transition:opacity .2s ease,transform .15s ease}" +
        "." + cls + " .msf-main:hover{opacity:.9}" +
        "." + cls + " .msf-main:active{transform:scale(.98)}" +
        "." + cls + " .msf-back:hover{background:" + C.option + "}" +
        "." + cls + " button,." + cls + " .msf-opt{touch-action:manipulation}" +
        "." + cls + " button:focus-visible,." + cls + " [data-step-title]:focus-visible{outline:2px solid " + C.focus + ";outline-offset:3px}" +
        "." + cls + " [data-step-title]:focus{outline:none}"

    const radius = Math.round(G.radius * 0.45)
    const label = (text: string, id: string) => (
        <label htmlFor={id} style={{ display: "block", marginBottom: 8, color: C.muted, fontSize: Math.max(13, bodyPx - 1) }}>
            {text}
        </label>
    )
    const errorText = (k: string) =>
        errors[k] ? (
            <motion.p
                id={cls + "-err-" + k}
                role="alert"
                initial={moving ? { opacity: 0, y: -4 } : false}
                animate={{ opacity: 1, y: 0 }}
                style={{ margin: "8px 0 0", color: C.error, fontSize: Math.max(13, bodyPx - 1), lineHeight: 1.4 }}
            >
                {errors[k]}
            </motion.p>
        ) : null

    const textField = (opts: {
        k: string
        labelText?: string
        placeholder?: string
        kind: FieldKind
        first?: boolean
        lastField?: boolean
    }) => {
        const id = cls + "-f-" + opts.k
        const common: FieldCommon = {
            id,
            name: opts.k,
            className: "msf-field",
            value: String(answers[opts.k] || ""),
            placeholder: opts.placeholder || "",
            onChange: (e) => setValue(opts.k, e.target.value),
            "aria-invalid": errors[opts.k] ? true : undefined,
            "aria-describedby": errors[opts.k] ? cls + "-err-" + opts.k : undefined,
            "data-first-field": opts.first ? "" : undefined,
            readOnly: isStatic,
        }
        let field: React.ReactNode
        if (opts.kind === "message") {
            field = (
                <textarea
                    {...common}
                    rows={5}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                            e.preventDefault()
                            goNext()
                        }
                    }}
                />
            )
        } else {
            const attrs: React.InputHTMLAttributes<HTMLInputElement> =
                opts.kind === "email"
                    ? { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "off", spellCheck: false }
                    : opts.kind === "tel"
                      ? { type: "tel", inputMode: "tel", autoComplete: "tel" }
                      : opts.kind === "name"
                        ? { type: "text", autoComplete: "name", autoCapitalize: "words" }
                        : opts.kind === "company"
                          ? { type: "text", autoComplete: "organization" }
                          : { type: "text", autoComplete: "off" }
            field = <input {...common} {...attrs} enterKeyHint={isLast && opts.lastField ? "send" : "next"} />
        }
        return (
            <div key={opts.k}>
                {opts.labelText ? label(opts.labelText, id) : null}
                {field}
                {errorText(opts.k)}
            </div>
        )
    }

    const titleId = cls + "-title"
    const renderStep = () => {
        const k = keyFor(step)
        if (type === "single" || type === "multi") {
            const options = splitOptions(current.options)
            const value = answers[k]
            const multi = type === "multi"
            const pick = (o: string, viaPointer: boolean) => {
                if (isStatic) return
                interacted.current = true
                if (multi) {
                    const list = Array.isArray(value) ? value.slice() : []
                    const at = list.indexOf(o)
                    if (at >= 0) list.splice(at, 1)
                    else list.push(o)
                    setValue(k, list)
                } else {
                    setValue(k, o)
                    // Only a click or tap moves on by itself; arrow keys just change the choice
                    if (viaPointer && props.autoAdvance !== false && !isLast) {
                        const next: Answers = { ...answers, [k]: o }
                        window.clearTimeout(advanceTimer.current)
                        advanceTimer.current = window.setTimeout(() => goNext(next), moving ? 280 : 0)
                    }
                }
            }
            return (
                <div>
                    <fieldset
                        aria-labelledby={titleId}
                        aria-describedby={errors[k] ? cls + "-err-" + k : undefined}
                        onKeyDown={() => {
                            pointerPick.current = false
                        }}
                        style={{ margin: 0, padding: 0, border: 0, minWidth: 0 }}
                    >
                        <div style={{ display: "grid", gridTemplateColumns: twoCols ? "1fr 1fr" : "1fr", gap: 10 }}>
                            {options.map((o, i) => {
                                const on = multi ? Array.isArray(value) && value.includes(o) : value === o
                                const inputId = cls + "-o-" + step + "-" + i
                                return (
                                    <label
                                        key={o + i}
                                        htmlFor={inputId}
                                        className={"msf-opt" + (on ? " is-on" : "")}
                                        onPointerDown={() => {
                                            pointerPick.current = true
                                        }}
                                        onClick={(e: React.MouseEvent<HTMLLabelElement>) => {
                                            // Clicking the option that is already picked still moves on
                                            if (!multi && on && e.detail > 0) pick(o, true)
                                        }}
                                        style={{
                                            position: "relative",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: 12,
                                            width: "100%",
                                            minHeight: 56,
                                            padding: "14px 16px",
                                            textAlign: "left",
                                            borderRadius: radius,
                                            color: C.text,
                                            cursor: isStatic ? "default" : "pointer",
                                            font: "inherit",
                                            fontSize: Math.max(15, bodyPx),
                                            lineHeight: 1.35,
                                        }}
                                    >
                                        <input
                                            id={inputId}
                                            className="msf-sr"
                                            type={multi ? "checkbox" : "radio"}
                                            name={cls + "-" + k}
                                            value={o}
                                            checked={on}
                                            aria-invalid={errors[k] && i === 0 ? true : undefined}
                                            data-first-field={i === 0 ? "" : undefined}
                                            onChange={() => {
                                                const viaPointer = pointerPick.current
                                                pointerPick.current = false
                                                pick(o, viaPointer)
                                            }}
                                        />
                                        <span>{o}</span>
                                        <span
                                            aria-hidden="true"
                                            style={{
                                                flexShrink: 0,
                                                width: 22,
                                                height: 22,
                                                borderRadius: multi ? 6 : 100,
                                                border: "1.5px solid " + (on ? C.accent : C.fieldBorder),
                                                background: on ? C.accent : "transparent",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                transition: moving ? "background .2s ease, border-color .2s ease" : undefined,
                                            }}
                                        >
                                            {on ? <Check size={14} color={C.accentText} /> : null}
                                        </span>
                                    </label>
                                )
                            })}
                        </div>
                    </fieldset>
                    {errorText(k)}
                </div>
            )
        }
        if (type === "details") {
            const fields: React.ReactNode[] = []
            const extra = [current.askPhone ? "phone" : "", current.askCompany ? "company" : ""].filter(Boolean)
            fields.push(textField({ k: "name", labelText: T.nameLabel, placeholder: T.namePlaceholder, kind: "name", first: true }))
            fields.push(textField({ k: "email", labelText: T.emailLabel, placeholder: T.emailPlaceholder, kind: "email", lastField: !extra.length }))
            if (current.askPhone)
                fields.push(textField({ k: "phone", labelText: T.phoneLabel, placeholder: T.phonePlaceholder, kind: "tel", lastField: extra[extra.length - 1] === "phone" }))
            if (current.askCompany)
                fields.push(textField({ k: "company", labelText: T.companyLabel, placeholder: T.companyPlaceholder, kind: "company", lastField: true }))
            return <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{fields}</div>
        }
        const kind: FieldKind = type === "message" ? "message" : type === "email" ? "email" : type === "phone" ? "tel" : "text"
        return textField({ k, placeholder: current.placeholder, kind, first: true, lastField: true })
    }

    const progress = status === "done" ? 1 : (step + (status === "sending" ? 1 : 0)) / total
    const firstName = String(answers.name || "").trim().split(/\s+/)[0]
    const successTitle = firstName ? fill(S.title, { name: firstName }) : String(S.title || "").replace(/,?\s*\{name\}/g, "")

    const slide = {
        enter: (d: number) => (moving ? { opacity: 0, x: d * 28, filter: "blur(6px)" } : { opacity: 0 }),
        center: { opacity: 1, x: 0, filter: "blur(0px)" },
        exit: (d: number) => (moving ? { opacity: 0, x: d * -28, filter: "blur(6px)" } : { opacity: 0 }),
    }

    // ---- Background ----
    const bgType: Background = props.background || "silk"
    const shaderColors = [props.shaderBase || "#04050B", props.shaderColor1 || "#2440FF", props.shaderColor2 || "#7B5CFF", props.shaderColor3 || "#00B8FF"]
    let bg: React.ReactNode = null
    if (bgType === "silk" || bgType === "aurora" || bgType === "liquid") {
        bg = (
            <ShaderLayer
                kind={bgType}
                colors={shaderColors}
                speed={props.shaderSpeed ?? 1}
                scale={props.shaderScale ?? 1}
                grain={props.shaderGrain ?? 0.5}
                amount={props.shaderStrength ?? 1}
                quality={props.shaderQuality === "high" ? 0.75 : props.shaderQuality === "low" ? 0.35 : 0.5}
                still={isStatic || !moving}
            />
        )
    } else if (bgType === "image" && props.bgImage && props.bgImage.src) {
        bg = (
            <img
                src={props.bgImage.src}
                srcSet={props.bgImage.srcSet}
                alt=""
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
        )
    } else if (bgType === "video" && props.bgVideo && isStatic) {
        // Static fallback: the poster image, or the base color, never a playing video
        bg = props.bgImage && props.bgImage.src ? (
            <img
                src={props.bgImage.src}
                srcSet={props.bgImage.srcSet}
                alt=""
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
        ) : (
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: props.bgColor || "#0B0C12" }} />
        )
    } else if (bgType === "video" && props.bgVideo) {
        bg = (
            <video
                key={props.bgVideo}
                src={props.bgVideo}
                poster={props.bgImage && props.bgImage.src}
                autoPlay={moving}
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
        )
    } else if (bgType === "color") {
        bg = <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: props.bgColor || "#0B0C12" }} />
    }


    return (
        <div
            ref={rootRef}
            className={cls}
            style={{
                ...props.style,
                position: "relative",
                boxSizing: "border-box",
                width: "100%",
                height: "100%",
                minHeight: fullScreen && isStatic ? 820 : undefined,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: outer,
                overflow: "hidden",
                isolation: "isolate",
                color: C.text,
                ...bodyFont,
            }}
        >
            <style>{css}</style>
            {bg}
            {bgType !== "none" && props.dim ? (
                <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: props.dim, pointerEvents: "none" }} />
            ) : null}


            {/* Glass card */}
            <div
                ref={cardRef}
                style={{
                    position: "relative",
                    zIndex: 1,
                    width: "100%",
                    maxWidth: G.width,
                    padding: pad,
                    borderRadius: G.radius,
                    background: G.tint,
                    backdropFilter: G.blur > 0 ? "blur(" + G.blur + "px) saturate(140%)" : undefined,
                    WebkitBackdropFilter: G.blur > 0 ? "blur(" + G.blur + "px) saturate(140%)" : undefined,
                    border: "1px solid " + G.border,
                    boxShadow:
                        "inset 0 1px 0 rgba(255,255,255," + Math.min(0.4, G.sheen * 1.6) + ")" +
                        (G.shadow ? ", 0 30px 80px -24px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.12)" : ""),
                }}
            >
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "inherit",
                        pointerEvents: "none",
                        background:
                            "linear-gradient(155deg, rgba(255,255,255," + G.sheen + ") 0%, rgba(255,255,255,0) 38%, rgba(255,255,255,0) 70%, rgba(255,255,255," +
                            G.sheen * 0.4 + ") 100%)",
                    }}
                />

                <form
                    noValidate
                    onSubmit={(e) => {
                        e.preventDefault()
                        goNext()
                    }}
                    style={{ position: "relative", margin: 0 }}
                >
                    {/* Spam trap: people never see it, bots fill it in */}
                    <input
                        ref={trapRef}
                        type="text"
                        name="_gotcha"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }}
                    />

                    {/* Progress */}
                    <div style={{ marginBottom: phone ? 22 : 28 }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: 10,
                                color: C.muted,
                                fontSize: Math.max(12, bodyPx - 2),
                                fontVariantNumeric: "tabular-nums",
                            }}
                        >
                            <span aria-live="polite">{status === "done" ? " " : fill(T.stepText, { n: step + 1, total })}</span>
                        </div>
                        <div
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={total}
                            aria-valuenow={status === "done" ? total : step}
                            aria-label="Form progress"
                            style={{ height: 3, borderRadius: 3, background: C.fieldBorder, overflow: "hidden" }}
                        >
                            <motion.div
                                initial={false}
                                animate={{ scaleX: Math.max(0.04, progress) }}
                                transition={{ duration: moving ? 0.6 : 0, ease: EASE }}
                                style={{ height: "100%", background: C.progress, borderRadius: 3, transformOrigin: "0% 50%" }}
                            />
                        </div>
                    </div>

                    {/* Steps: the card height follows the content */}
                    <motion.div
                        initial={false}
                        animate={{ height: innerH }}
                        transition={{ duration: moving ? 0.45 : 0, ease: EASE }}
                        style={{ overflow: "hidden", margin: -4 }}
                    >
                        <div ref={innerRef} style={{ padding: 4 }}>
                            <AnimatePresence mode="wait" initial={false} custom={dir}>
                                {status === "done" ? (
                                    <motion.div
                                        key="done"
                                        custom={dir}
                                        variants={slide}
                                        initial="enter"
                                        animate="center"
                                        exit="exit"
                                        transition={{ duration: moving ? 0.35 : 0, ease: EASE }}
                                        onAnimationComplete={focusStep}
                                        style={{ textAlign: "center", padding: phone ? "8px 0 4px" : "16px 0 8px" }}
                                    >
                                        <motion.div
                                            initial={moving ? { scale: 0.6, opacity: 0 } : false}
                                            animate={{ scale: 1, opacity: 1 }}
                                            transition={{ type: "spring", stiffness: 260, damping: 18 }}
                                            style={{
                                                width: 64,
                                                height: 64,
                                                margin: "0 auto 20px",
                                                borderRadius: 100,
                                                background: C.accent,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <Check size={30} color={C.accentText} draw={moving} />
                                        </motion.div>
                                        <h2
                                            data-step-title=""
                                            tabIndex={-1}
                                            style={{ margin: 0, color: C.text, fontSize: phone ? Math.round(titlePx * 0.86) : titlePx, lineHeight: 1.15, fontWeight: 600, ...titleFont, ...(phone ? { fontSize: Math.round(titlePx * 0.86) } : {}) }}
                                        >
                                            {successTitle}
                                        </h2>
                                        {S.text ? (
                                            <p style={{ margin: "10px auto 0", maxWidth: 380, color: C.muted, lineHeight: 1.5 }}>{S.text}</p>
                                        ) : null}
                                        {S.button && !isStatic ? (
                                            <button
                                                type="button"
                                                className="msf-back"
                                                onClick={restart}
                                                style={{
                                                    marginTop: 24,
                                                    minHeight: 48,
                                                    padding: "0 20px",
                                                    borderRadius: 100,
                                                    border: "1px solid " + C.fieldBorder,
                                                    background: "transparent",
                                                    color: C.text,
                                                    font: "inherit",
                                                    cursor: "pointer",
                                                }}
                                            >
                                                {S.button}
                                            </button>
                                        ) : null}
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key={"step-" + step}
                                        custom={dir}
                                        variants={slide}
                                        initial="enter"
                                        animate="center"
                                        exit="exit"
                                        transition={{ duration: moving ? 0.3 : 0, ease: EASE }}
                                        onAnimationComplete={focusStep}
                                    >
                                        <h2
                                            id={titleId}
                                            data-step-title=""
                                            tabIndex={-1}
                                            style={{ margin: 0, color: C.text, fontSize: titlePx, lineHeight: 1.15, fontWeight: 600, ...titleFont, ...(phone ? { fontSize: Math.round(titlePx * 0.86) } : {}) }}
                                        >
                                            {current.title}
                                        </h2>
                                        {current.subtitle ? (
                                            <p style={{ margin: "8px 0 0", color: C.muted, lineHeight: 1.5 }}>{current.subtitle}</p>
                                        ) : null}
                                        <div style={{ marginTop: phone ? 20 : 24 }}>{renderStep()}</div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>

                    {/* Buttons */}
                    {status !== "done" ? (
                        <div ref={navRef} style={{ marginTop: phone ? 24 : 28 }}>
                            {status === "error" ? (
                                <p role="alert" style={{ margin: "0 0 14px", color: C.error, fontSize: Math.max(13, bodyPx - 1) }}>
                                    {M.sendError}
                                </p>
                            ) : null}
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                {step > 0 ? (
                                    <button
                                        type="button"
                                        className="msf-back"
                                        onClick={goBack}
                                        aria-label={T.back}
                                        style={{
                                            flexShrink: 0,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: 8,
                                            minHeight: 52,
                                            minWidth: 52,
                                            padding: phone ? 0 : "0 18px",
                                            borderRadius: 100,
                                            border: "1px solid " + C.fieldBorder,
                                            background: "transparent",
                                            color: C.text,
                                            font: "inherit",
                                            cursor: "pointer",
                                        }}
                                    >
                                        <Arrow color={C.text} flip />
                                        {phone ? null : <span>{T.back}</span>}
                                    </button>
                                ) : null}
                                <button
                                    type="submit"
                                    className="msf-main"
                                    disabled={status === "sending"}
                                    style={{
                                        flex: phone ? "1 1 auto" : "0 0 auto",
                                        marginLeft: phone ? 0 : "auto",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 8,
                                        minHeight: 52,
                                        padding: "0 24px",
                                        borderRadius: 100,
                                        border: "none",
                                        background: C.accent,
                                        color: C.accentText,
                                        font: "inherit",
                                        fontWeight: 600,
                                        cursor: status === "sending" ? "progress" : "pointer",
                                        opacity: status === "sending" ? 0.7 : 1,
                                    }}
                                >
                                    <span>{status === "sending" ? T.sending : isLast ? T.submit : T.next}</span>
                                    {status === "sending" ? null : <Arrow color={C.accentText} />}
                                </button>
                            </div>
                            {canHover && T.enterHint && type !== "message" && !phone ? (
                                <p style={{ margin: "10px 0 0", textAlign: "right", color: C.muted, fontSize: 12, opacity: 0.8 }}>{T.enterHint}</p>
                            ) : null}
                        </div>
                    ) : null}
                </form>
            </div>
        </div>
    )
}

StepByStepForm.displayName = "Step by Step Form"

const isShader = (p: StepByStepFormProps) => !p.background || p.background === "silk" || p.background === "aurora" || p.background === "liquid"

addPropertyControls(StepByStepForm, {
    steps: {
        type: ControlType.Array,
        title: "Steps",
        maxCount: 12,
        control: {
            type: ControlType.Object,
            controls: {
                type: {
                    type: ControlType.Enum,
                    title: "Type",
                    options: ["single", "multi", "text", "message", "email", "phone", "details"],
                    optionTitles: ["Cards: Pick One", "Cards: Pick Many", "Short Answer", "Long Answer", "Email", "Phone", "Contact Details"],
                    defaultValue: "single",
                },
                title: { type: ControlType.String, title: "Question", defaultValue: "Your question" },
                subtitle: { type: ControlType.String, title: "Subtitle", defaultValue: "" },
                options: {
                    type: ControlType.String,
                    title: "Options",
                    defaultValue: "Option 1, Option 2, Option 3",
                    displayTextArea: true,
                    description: "Separate with commas or new lines.",
                    hidden: (p: Step) => p.type !== "single" && p.type !== "multi",
                },
                placeholder: {
                    type: ControlType.String,
                    title: "Placeholder",
                    defaultValue: "",
                    hidden: (p: Step) => p.type === "single" || p.type === "multi" || p.type === "details",
                },
                name: {
                    type: ControlType.String,
                    title: "Answer Name",
                    defaultValue: "",
                    placeholder: "From the question",
                    description: "The field name in the email or sheet, e.g. budget.",
                    hidden: (p: Step) => p.type === "details",
                },
                askPhone: { type: ControlType.Boolean, title: "Ask Phone", defaultValue: false, hidden: (p: Step) => p.type !== "details" },
                askCompany: { type: ControlType.Boolean, title: "Ask Company", defaultValue: true, hidden: (p: Step) => p.type !== "details" },
                required: { type: ControlType.Boolean, title: "Required", defaultValue: true },
            },
        },
        defaultValue: DEFAULT_STEPS,
    },
    autoAdvance: {
        type: ControlType.Boolean,
        title: "Auto Next",
        defaultValue: true,
        description: "Pick-one cards go to the next step on click.",
    },
    onSubmit: {
        type: ControlType.EventHandler,
        title: "On Submit",
    },
    texts: {
        type: ControlType.Object,
        title: "Labels",
        controls: {
            stepText: { type: ControlType.String, title: "Step Text", defaultValue: DEF.texts.stepText, description: "{n} and {total} are replaced." },
            back: { type: ControlType.String, title: "Back", defaultValue: DEF.texts.back },
            next: { type: ControlType.String, title: "Next", defaultValue: DEF.texts.next },
            submit: { type: ControlType.String, title: "Send", defaultValue: DEF.texts.submit },
            sending: { type: ControlType.String, title: "Sending", defaultValue: DEF.texts.sending },
            enterHint: { type: ControlType.String, title: "Enter Hint", defaultValue: DEF.texts.enterHint },
            nameLabel: { type: ControlType.String, title: "Name", defaultValue: DEF.texts.nameLabel },
            namePlaceholder: { type: ControlType.String, title: "Name Hint", defaultValue: DEF.texts.namePlaceholder },
            emailLabel: { type: ControlType.String, title: "Email", defaultValue: DEF.texts.emailLabel },
            emailPlaceholder: { type: ControlType.String, title: "Email Hint", defaultValue: DEF.texts.emailPlaceholder },
            phoneLabel: { type: ControlType.String, title: "Phone", defaultValue: DEF.texts.phoneLabel },
            phonePlaceholder: { type: ControlType.String, title: "Phone Hint", defaultValue: DEF.texts.phonePlaceholder },
            companyLabel: { type: ControlType.String, title: "Company", defaultValue: DEF.texts.companyLabel },
            companyPlaceholder: { type: ControlType.String, title: "Company Hint", defaultValue: DEF.texts.companyPlaceholder },
        },
    },
    success: {
        type: ControlType.Object,
        title: "Success",
        controls: {
            title: { type: ControlType.String, title: "Title", defaultValue: DEF.success.title, description: "{name} becomes their first name." },
            text: { type: ControlType.String, title: "Text", defaultValue: DEF.success.text, displayTextArea: true },
            button: { type: ControlType.String, title: "Button", defaultValue: DEF.success.button, description: "Empty hides it." },
        },
    },
    messages: {
        type: ControlType.Object,
        title: "Errors",
        controls: {
            required: { type: ControlType.String, title: "Required", defaultValue: DEF.messages.required },
            choose: { type: ControlType.String, title: "Choose", defaultValue: DEF.messages.choose },
            email: { type: ControlType.String, title: "Email", defaultValue: DEF.messages.email },
            phone: { type: ControlType.String, title: "Phone", defaultValue: DEF.messages.phone },
            sendError: { type: ControlType.String, title: "Send Failed", defaultValue: DEF.messages.sendError },
        },
    },
    titleFont: {
        type: ControlType.Font,
        title: "Title Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 28, variant: "Semibold", lineHeight: "1.15em", letterSpacing: "-0.02em" },
    },
    bodyFont: {
        type: ControlType.Font,
        title: "Body Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 15, lineHeight: "1.5em" },
    },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        controls: {
            text: { type: ControlType.Color, title: "Text", defaultValue: DEF.colors.text },
            muted: { type: ControlType.Color, title: "Muted", defaultValue: DEF.colors.muted },
            accent: { type: ControlType.Color, title: "Button", defaultValue: DEF.colors.accent },
            accentText: { type: ControlType.Color, title: "Button Text", defaultValue: DEF.colors.accentText },
            field: { type: ControlType.Color, title: "Field", defaultValue: DEF.colors.field },
            fieldBorder: { type: ControlType.Color, title: "Border", defaultValue: DEF.colors.fieldBorder },
            focus: { type: ControlType.Color, title: "Focus", defaultValue: DEF.colors.focus },
            option: { type: ControlType.Color, title: "Card", defaultValue: DEF.colors.option },
            optionHover: { type: ControlType.Color, title: "Card Hover", defaultValue: DEF.colors.optionHover },
            optionSelected: { type: ControlType.Color, title: "Card Picked", defaultValue: DEF.colors.optionSelected },
            selectedBorder: { type: ControlType.Color, title: "Picked Border", defaultValue: DEF.colors.selectedBorder },
            progress: { type: ControlType.Color, title: "Progress", defaultValue: DEF.colors.progress },
            error: { type: ControlType.Color, title: "Error", defaultValue: DEF.colors.error },
        },
    },
    glass: {
        type: ControlType.Object,
        title: "Glass Card",
        controls: {
            width: { type: ControlType.Number, title: "Max Width", defaultValue: DEF.glass.width, min: 300, max: 1000, unit: "px" },
            padding: { type: ControlType.Number, title: "Padding", defaultValue: DEF.glass.padding, min: 12, max: 80, unit: "px" },
            paddingPhone: { type: ControlType.Number, title: "Phone Padding", defaultValue: DEF.glass.paddingPhone, min: 12, max: 60, unit: "px" },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.glass.radius, min: 0, max: 60, unit: "px" },
            tint: { type: ControlType.Color, title: "Tint", defaultValue: DEF.glass.tint },
            blur: { type: ControlType.Number, title: "Blur", defaultValue: DEF.glass.blur, min: 0, max: 80, unit: "px" },
            border: { type: ControlType.Color, title: "Edge", defaultValue: DEF.glass.border },
            sheen: { type: ControlType.Number, title: "Shine", defaultValue: DEF.glass.sheen, min: 0, max: 0.4, step: 0.01 },
            shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: DEF.glass.shadow },
        },
    },
    background: {
        type: ControlType.Enum,
        title: "Background",
        options: ["silk", "aurora", "liquid", "image", "video", "color", "none"],
        optionTitles: ["Shader: Silk", "Shader: Aurora", "Shader: Liquid", "Image", "Video", "Color", "None"],
        defaultValue: "silk",
    },
    shaderBase: { type: ControlType.Color, title: "Base", defaultValue: "#04050B", hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderColor1: { type: ControlType.Color, title: "Color 1", defaultValue: "#2440FF", hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderColor2: { type: ControlType.Color, title: "Color 2", defaultValue: "#7B5CFF", hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderColor3: { type: ControlType.Color, title: "Color 3", defaultValue: "#00B8FF", hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderSpeed: { type: ControlType.Number, title: "Speed", defaultValue: 1, min: 0, max: 4, step: 0.1, hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderScale: { type: ControlType.Number, title: "Scale", defaultValue: 1, min: 0.3, max: 3, step: 0.05, hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderStrength: { type: ControlType.Number, title: "Strength", defaultValue: 1, min: 0, max: 1, step: 0.05, hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderGrain: { type: ControlType.Number, title: "Grain", defaultValue: 0.5, min: 0, max: 1, step: 0.05, hidden: (p: StepByStepFormProps) => !isShader(p) },
    shaderQuality: {
        type: ControlType.Enum,
        title: "Quality",
        options: ["low", "medium", "high"],
        optionTitles: ["Low", "Medium", "High"],
        displaySegmentedControl: true,
        defaultValue: "medium",
        description: "Lower is lighter on phones. The canvas shows a still frame.",
        hidden: (p: StepByStepFormProps) => !isShader(p),
    },
    bgImage: {
        type: ControlType.ResponsiveImage,
        title: "Image",
        hidden: (p: StepByStepFormProps) => p.background !== "image" && p.background !== "video",
        description: "For Video, this is shown while it loads.",
    },
    bgVideo: {
        type: ControlType.File,
        title: "Video",
        allowedFileTypes: ["mp4", "webm", "mov"],
        hidden: (p: StepByStepFormProps) => p.background !== "video",
    },
    bgColor: { type: ControlType.Color, title: "Color", defaultValue: "#0B0C12", hidden: (p: StepByStepFormProps) => p.background !== "color" },
    dim: {
        type: ControlType.Color,
        title: "Dim",
        defaultValue: "rgba(0, 0, 0, 0)",
        description: "Darkens the background so the text stays readable.",
        hidden: (p: StepByStepFormProps) => p.background === "none",
    },
    fullScreen: {
        type: ControlType.Boolean,
        title: "Full Screen",
        defaultValue: true,
        description: "At least as tall as the screen; grows if a step needs more room. Set the height to Fit.",
    },
    outerPadding: { type: ControlType.Number, title: "Outer Padding", defaultValue: 48, min: 0, max: 200, unit: "px" },
    outerPaddingPhone: { type: ControlType.Number, title: "Phone Outer", defaultValue: 16, min: 0, max: 80, unit: "px" },
    previewStep: {
        type: ControlType.Number,
        title: "Preview Step",
        defaultValue: 1,
        min: 1,
        max: 12,
        step: 1,
        displayStepper: true,
        description: "Canvas only: which step to show while you design.",
    },
    previewDone: { type: ControlType.Boolean, title: "Preview Success", defaultValue: false },
    animate: {
        type: ControlType.Boolean,
        title: "Animations",
        defaultValue: true,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
