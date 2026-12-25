// Animated Background by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { useReducedMotion } from "framer-motion"

// Five animated backgrounds in one component: Silk, Aurora, Liquid, Grid and Dots.
// Put it behind your content. It pauses off-screen and shows a still frame in the editor.

type Style = "silk" | "aurora" | "liquid" | "grid" | "dots"

const DEF = {
    colors: { base: "#04050B", color1: "#2440FF", color2: "#7B5CFF", color3: "#00B8FF" },
    pattern: { size: 1, spacing: 48 },
    dots: { size: 1.6, spacing: 22 },
    mouse: { on: true, radius: 260, strength: 1 },
}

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

const FALLBACK_RGB = [
    [0.02, 0.02, 0.05],
    [0.14, 0.25, 1],
    [0.48, 0.36, 1],
    [0, 0.72, 1],
]

type LayerProps = {
    kind: string
    colors: string[]
    speed: number
    scale: number
    grain: number
    amount: number
    quality: number
    still: boolean
    size: number
    gap: number
    mouseOn: boolean
    radius: number
    mouseStrength: number
    previewMouse: boolean
}

function ShaderLayer(p: LayerProps) {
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
            dpr: U("uDpr"),
            mouse: U("uMouse"),
            mouseOn: U("uMouseOn"),
            radius: U("uRadius"),
            size: U("uSize"),
            gap: U("uGap"),
        }

        // Mouse (or finger), in CSS pixels from the canvas' bottom-left corner
        const target = { x: 0, y: 0, on: 0 }
        const cur = { x: 0, y: 0, on: 0 }
        let placed = false

        let raf = 0
        let inView = true
        let time = 14
        let last = 0
        const draw = () => {
            const q = live.current
            const dpr = Math.min(window.devicePixelRatio || 1, 2) * q.quality
            const cw = canvas.clientWidth
            const ch = canvas.clientHeight
            const w = Math.max(1, Math.round(cw * dpr))
            const h = Math.max(1, Math.round(ch * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            const sx = w / Math.max(1, cw)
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
            g.uniform1f(u.dpr, sx)
            g.uniform1f(u.size, Math.max(0.3, q.size))
            g.uniform1f(u.gap, Math.max(4, q.gap))
            g.uniform1f(u.radius, Math.max(20, q.radius))
            if (q.previewMouse) {
                g.uniform2f(u.mouse, cw * 0.62, ch * 0.55)
                g.uniform1f(u.mouseOn, q.mouseStrength)
            } else {
                g.uniform2f(u.mouse, cur.x, cur.y)
                g.uniform1f(u.mouseOn, cur.on * q.mouseStrength)
            }
            g.drawArrays(g.TRIANGLES, 0, 3)
        }
        const mouseBusy = () => Math.abs(cur.on - target.on) > 0.002 || Math.abs(cur.x - target.x) > 0.3 || Math.abs(cur.y - target.y) > 0.3
        const running = () => inView && !document.hidden && (!live.current.still || mouseBusy())
        const loop = (now: number) => {
            raf = 0
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            if (!live.current.still) time += dt * live.current.speed
            const k = 1 - Math.exp(-dt * 10)
            cur.x += (target.x - cur.x) * k
            cur.y += (target.y - cur.y) * k
            cur.on += (target.on - cur.on) * (1 - Math.exp(-dt * 5))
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

        // Listen on the window so the glow works under content placed on top
        const onMove = (e: PointerEvent) => {
            const q = live.current
            if (!q.mouseOn || q.previewMouse) return
            const r = canvas.getBoundingClientRect()
            const x = e.clientX - r.left
            const y = r.bottom - e.clientY
            const inside = x >= -q.radius && y >= -q.radius && x <= r.width + q.radius && y <= r.height + q.radius
            target.x = x
            target.y = y
            target.on = inside ? 1 : 0
            if (!placed || cur.on < 0.01) {
                cur.x = x
                cur.y = y
                placed = true
            }
            start()
        }
        const onLeave = () => {
            target.on = 0
            start()
        }
        const onUp = (e: PointerEvent) => {
            if (e.pointerType === "touch") onLeave()
        }
        window.addEventListener("pointermove", onMove, { passive: true })
        window.addEventListener("pointerdown", onMove, { passive: true })
        window.addEventListener("pointerup", onUp, { passive: true })
        window.addEventListener("pointercancel", onLeave, { passive: true })
        document.documentElement.addEventListener("pointerleave", onLeave)
        window.addEventListener("blur", onLeave)

        const io =
            typeof IntersectionObserver !== "undefined"
                ? new IntersectionObserver((entries) => {
                      inView = entries[0] ? entries[0].isIntersecting : true
                      start()
                  })
                : null
        if (io) io.observe(canvas)
        const onVis = () => start()
        document.addEventListener("visibilitychange", onVis)
        const ro =
            typeof ResizeObserver !== "undefined"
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
            window.removeEventListener("pointermove", onMove)
            window.removeEventListener("pointerdown", onMove)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onLeave)
            document.documentElement.removeEventListener("pointerleave", onLeave)
            window.removeEventListener("blur", onLeave)
            redraw.current = () => {}
            const lose = g.getExtension("WEBGL_lose_context")
            if (lose) lose.loseContext()
        }
    }, [p.kind])

    // Settings changed (or paused): draw a fresh frame
    useEffect(() => {
        redraw.current()
    }, [p.colors.join("|"), p.grain, p.amount, p.scale, p.quality, p.still, p.speed, p.size, p.gap, p.radius, p.mouseStrength, p.previewMouse, p.mouseOn])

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

const FADES: Record<string, string> = {
    bottom: "linear-gradient(to bottom, #000 55%, transparent 100%)",
    topBottom: "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
    edges: "radial-gradient(ellipse 75% 70% at 50% 50%, #000 45%, transparent 100%)",
}

/**
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 720
 */
export default function AnimatedBackground(props: any) {
    const {
        background = "silk",
        speed = 1,
        scale = 1,
        strength = 1,
        grain = 0.5,
        quality = 0.75,
        fade = "none",
        previewMouse = false,
        animate = true,
        style,
    } = props
    const colors = { ...DEF.colors, ...(props.colors || {}) }
    const isDots = background === "dots"
    const pattern = { ...(isDots ? DEF.dots : DEF.pattern), ...((isDots ? props.dots : props.pattern) || {}) }
    const mouse = { ...DEF.mouse, ...(props.mouse || {}) }
    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const reduced = useReducedMotion()
    const still = isCanvas || !animate || !!reduced
    const mask = FADES[fade]

    return (
        <div
            aria-hidden="true"
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                background: colors.base,
                pointerEvents: "none",
                ...style,
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    WebkitMaskImage: mask,
                    maskImage: mask,
                }}
            >
                <ShaderLayer
                    kind={background as Style}
                    colors={[colors.base, colors.color1, colors.color2, colors.color3]}
                    speed={speed}
                    scale={scale}
                    grain={grain}
                    amount={strength}
                    quality={quality}
                    still={still}
                    size={pattern.size}
                    gap={pattern.spacing}
                    mouseOn={!!mouse.on && !reduced && !isCanvas}
                    radius={mouse.radius}
                    mouseStrength={mouse.on ? mouse.strength : 0}
                    previewMouse={isCanvas && previewMouse && !!mouse.on}
                />
            </div>
        </div>
    )
}

const isShader = (p: any) => ["silk", "aurora", "liquid"].includes(p.background || "silk")

addPropertyControls(AnimatedBackground, {
    background: {
        type: ControlType.Enum,
        title: "Style",
        options: ["silk", "aurora", "liquid", "grid", "dots"],
        optionTitles: ["Silk", "Aurora", "Liquid", "Grid", "Dots"],
        defaultValue: "silk",
    },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        controls: {
            base: { type: ControlType.Color, title: "Base", defaultValue: DEF.colors.base },
            color1: { type: ControlType.Color, title: "Color 1", defaultValue: DEF.colors.color1 },
            color2: { type: ControlType.Color, title: "Color 2", defaultValue: DEF.colors.color2 },
            color3: { type: ControlType.Color, title: "Color 3", defaultValue: DEF.colors.color3 },
        },
    },
    pattern: {
        type: ControlType.Object,
        title: "Grid",
        hidden: (p: any) => p.background !== "grid",
        controls: {
            size: { type: ControlType.Number, title: "Line", defaultValue: DEF.pattern.size, min: 0.5, max: 4, step: 0.5, unit: "px" },
            spacing: { type: ControlType.Number, title: "Spacing", defaultValue: DEF.pattern.spacing, min: 12, max: 160, unit: "px" },
        },
    },
    dots: {
        type: ControlType.Object,
        title: "Dots",
        hidden: (p: any) => p.background !== "dots",
        controls: {
            size: { type: ControlType.Number, title: "Dot", defaultValue: DEF.dots.size, min: 0.5, max: 6, step: 0.1, unit: "px" },
            spacing: { type: ControlType.Number, title: "Spacing", defaultValue: DEF.dots.spacing, min: 8, max: 80, unit: "px" },
        },
    },
    speed: { type: ControlType.Number, title: "Speed", defaultValue: 1, min: 0, max: 4, step: 0.1 },
    scale: { type: ControlType.Number, title: "Scale", defaultValue: 1, min: 0.3, max: 3, step: 0.05, hidden: (p: any) => !isShader(p) },
    strength: { type: ControlType.Number, title: "Strength", defaultValue: 1, min: 0, max: 1.5, step: 0.05 },
    grain: { type: ControlType.Number, title: "Grain", defaultValue: 0.5, min: 0, max: 2, step: 0.05 },
    quality: {
        type: ControlType.Number,
        title: "Quality",
        defaultValue: 0.75,
        min: 0.25,
        max: 1,
        step: 0.05,
        description: "Lower is lighter on phones.",
    },
    fade: {
        type: ControlType.Enum,
        title: "Fade Edges",
        options: ["none", "bottom", "topBottom", "edges"],
        optionTitles: ["None", "Bottom", "Top & Bottom", "All Edges"],
        defaultValue: "none",
        description: "Blends the background into the page.",
    },
    mouse: {
        type: ControlType.Object,
        title: "Mouse Glow",
        controls: {
            on: { type: ControlType.Boolean, title: "Enabled", defaultValue: DEF.mouse.on },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: DEF.mouse.radius, min: 40, max: 800, unit: "px" },
            strength: { type: ControlType.Number, title: "Strength", defaultValue: DEF.mouse.strength, min: 0, max: 2, step: 0.05 },
        },
    },
    previewMouse: {
        type: ControlType.Boolean,
        title: "Preview Glow",
        defaultValue: false,
        description: "Canvas only: show the mouse glow while you design.",
    },
    animate: {
        type: ControlType.Boolean,
        title: "Animations",
        defaultValue: true,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
