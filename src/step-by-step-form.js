/*!
 * Step by Step Form — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A multi-step contact form that asks one question at a time, on a frosted
 * glass card over an animated shader, image, video or plain color. A progress
 * bar shows how far visitors are, pick-one cards move on by themselves, and a
 * thank-you screen greets them by name. Seven question types: pick one, pick
 * many, short answer, long answer, email, phone and contact details.
 * Add your questions as child elements (see the example), or leave them out
 * to get a ready-made project enquiry. Set "action" to a Formspree, Getform,
 * Basin, Make or Zapier link to receive the answers by email or in a sheet.
 * Every send also fires a "step-form-submit" event with the answers, for
 * your own code. No libraries needed.
 *
 * Keyboard: Enter goes to the next step, arrow keys move between options,
 * Ctrl/Cmd + Enter sends a long answer. Uses real radio buttons and
 * checkboxes, and announces errors and the step to screen readers.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("step-by-step-form")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 560, // px widest the glass card gets
        "card-padding": 40, // px space inside the card
        "card-padding-phone": 22, // px space inside the card on phones
        "radius": 28, // px rounded corners of the card (fields and cards use about half)
        "blur": 28, // px frosted glass blur behind the card (0 = none)
        "shine": 0.12, // 0 to 0.4, the soft light along the card's top edge
        "title-size": 28, // px size of each question
        "font-size": 15, // px size of the other text (fields never go below 16px so phones don't zoom)
        "title-weight": 600, // boldness of the questions
        "outer-padding": 48, // px space around the card
        "outer-padding-phone": 16, // px space around the card on phones
        "shader-speed": 1, // 0 to 4, how fast the shader moves
        "shader-scale": 1, // 0.3 to 3, size of the shader shapes
        "shader-strength": 1, // 0 to 1, how much color the shader shows
        "shader-grain": 0.5, // 0 to 1, film grain
    }
    var STR = {
        "action": "", // where answers are sent, e.g. your Formspree link (empty = only the step-form-submit event)
        "format": "json", // json or form (form data), whichever your form service expects
        "subject": "New enquiry from your website", // email subject (sent as _subject, used by Formspree and others)
        "background": "silk", // silk, aurora or liquid (animated shaders), image, video, color or none
        "shader-base": "#04050B", // darkest shader color
        "shader-color-1": "#2440FF",
        "shader-color-2": "#7B5CFF",
        "shader-color-3": "#00B8FF",
        "shader-quality": "medium", // low, medium or high (lower is lighter on phones)
        "image": "", // background image link (also the video's poster)
        "video": "", // background video link (MP4 or WebM)
        "bg-color": "#0B0C12", // background when background="color"
        "dim": "rgba(0, 0, 0, 0)", // darkens the background so text stays readable
        "card-tint": "rgba(16, 18, 30, 0.42)", // glass card color
        "card-border": "rgba(255, 255, 255, 0.14)", // glass card edge
        "text-color": "#FFFFFF",
        "muted-color": "rgba(255, 255, 255, 0.62)", // subtitles, labels and the step counter
        "button-color": "#FFFFFF",
        "button-text-color": "#08090F",
        "field-color": "rgba(255, 255, 255, 0.06)",
        "border-color": "rgba(255, 255, 255, 0.14)", // fields, option cards and the Back button
        "focus-color": "rgba(255, 255, 255, 0.7)",
        "option-color": "rgba(255, 255, 255, 0.05)", // option cards
        "option-hover-color": "rgba(255, 255, 255, 0.09)",
        "option-selected-color": "rgba(255, 255, 255, 0.16)",
        "selected-border-color": "rgba(255, 255, 255, 0.75)",
        "progress-color": "#FFFFFF",
        "error-color": "#FF8A9B",
        "font-family": "inherit",
    }
    var TEXT = {
        "step-text": "Step {n} of {total}", // {n} and {total} are replaced
        "back-text": "Back",
        "next-text": "Continue",
        "submit-text": "Send message",
        "sending-text": "Sending…",
        "enter-hint": "or press Enter ↵", // empty = hidden
        "name-label": "Your name",
        "name-placeholder": "Jane Smith",
        "email-label": "Email",
        "email-placeholder": "you@company.com",
        "phone-label": "Phone (optional)",
        "phone-placeholder": "+1 555 000 0000",
        "company-label": "Company (optional)",
        "company-placeholder": "Company name",
        "required-message": "Please fill this in.",
        "choose-message": "Please choose an option.",
        "email-message": "Please enter a valid email address.",
        "phone-message": "Please enter a valid phone number.",
        "error-message": "Something went wrong. Please try again.",
        "success-title": "Thanks, {name}!", // {name} becomes their first name
        "success-text": "Your message is on its way. We'll get back to you within one business day.",
        "success-button": "Send another", // empty = no button
    }
    var BOOL = {
        "auto-next": true, // pick-one cards go to the next step on click
        "full-screen": true, // at least as tall as the screen
        "shadow": true, // soft shadow under the card
        "animate": true, // step slides, the growing card and the moving shader
    }

    var EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    var uid = 0

    // Used when the form has no question elements inside it
    var DEFAULT_STEPS = [
        { type: "single", title: "What can we help you with?", subtitle: "Pick the one that fits best.", name: "service", options: "Website, Branding, Product design, Something else", required: true },
        { type: "single", title: "What's your budget?", subtitle: "A rough range is fine.", name: "budget", options: "Under $5k, $5k – $15k, $15k – $50k, $50k+", required: true },
        { type: "message", title: "Tell us about your project", subtitle: "Goals, timeline, links: anything that helps.", name: "message", placeholder: "We're launching a new product and need…", required: true },
        { type: "details", title: "How can we reach you?", subtitle: "We'll reply within one business day.", required: true, askPhone: false, askCompany: true },
    ]
    var TYPES = ["single", "multi", "text", "message", "email", "phone", "details"]

    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
        })
    }
    function slug(s) {
        return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40)
    }
    function splitOptions(s) {
        return String(s || "").split(/\n|,/).map(function (x) {
            return x.trim()
        }).filter(Boolean)
    }
    function fill(tpl, vars) {
        return String(tpl || "").replace(/\{(\w+)\}/g, function (m, k) {
            return k in vars ? String(vars[k]) : m
        })
    }
    function stepKey(s, i) {
        return s.name || slug(s.title) || "question_" + (i + 1)
    }
    function str(x) {
        return String(x || "").trim()
    }

    // ---------- Shaders ----------
    function parseColor(input, fb) {
        var s = String(input || "").trim()
        var m = s.match(/^#([0-9a-f]{3,8})$/i)
        if (m) {
            var h = m[1]
            if (h.length === 3 || h.length === 4) h = h.split("").map(function (c) {
                return c + c
            }).join("")
            return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]
        }
        m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
        if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255]
        return fb
    }
    var FALLBACK_RGB = [[0.02, 0.02, 0.05], [0.14, 0.25, 1], [0.48, 0.36, 1], [0, 0.72, 1]]
    var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
    var HEAD = [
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
        // Liquid: wavy bands of color flowing sideways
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

    // Starts a shader on a canvas. Returns { redraw, destroy }, or null when WebGL is missing.
    function startShader(canvas, kind, get) {
        var g = null
        try {
            g = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false })
        } catch (e) {}
        if (!g) return null
        function compile(type, src) {
            var s = g.createShader(type)
            if (!s) return null
            g.shaderSource(s, src)
            g.compileShader(s)
            return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null
        }
        var vs = compile(g.VERTEX_SHADER, VERT)
        var fs = compile(g.FRAGMENT_SHADER, HEAD + "\n" + (FRAG[kind] || FRAG.silk))
        var prog = g.createProgram()
        if (!vs || !fs || !prog) return null
        g.attachShader(prog, vs)
        g.attachShader(prog, fs)
        g.linkProgram(prog)
        if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null
        g.useProgram(prog)
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
        var loc = g.getAttribLocation(prog, "p")
        g.enableVertexAttribArray(loc)
        g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
        function U(n) {
            return g.getUniformLocation(prog, n)
        }
        var u = { res: U("uRes"), time: U("uTime"), c: [U("uC0"), U("uC1"), U("uC2"), U("uC3")], grain: U("uGrain"), amount: U("uAmount"), scale: U("uScale") }

        var raf = 0
        var inView = true
        var time = 14
        var last = 0
        function draw() {
            var q = get()
            var dpr = Math.min(window.devicePixelRatio || 1, 2) * q.quality
            var w = Math.max(1, Math.round(canvas.clientWidth * dpr))
            var h = Math.max(1, Math.round(canvas.clientHeight * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            g.viewport(0, 0, w, h)
            g.uniform2f(u.res, w, h)
            g.uniform1f(u.time, time)
            for (var i = 0; i < 4; i++) {
                var c = parseColor(q.colors[i], FALLBACK_RGB[i])
                g.uniform3f(u.c[i], c[0], c[1], c[2])
            }
            g.uniform1f(u.grain, q.grain)
            g.uniform1f(u.amount, q.amount)
            g.uniform1f(u.scale, Math.max(0.2, q.scale))
            g.drawArrays(g.TRIANGLES, 0, 3)
        }
        function running() {
            return inView && !document.hidden && !get().still
        }
        function loop(now) {
            raf = 0
            var dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            time += dt * get().speed
            draw()
            if (running()) raf = requestAnimationFrame(loop)
        }
        function start() {
            if (!raf && running()) {
                last = 0
                raf = requestAnimationFrame(loop)
            }
        }
        draw()
        start()
        // Pause while off screen or in a background tab
        var io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(function (e) {
            inView = e[0] ? e[0].isIntersecting : true
            start()
        }) : null
        if (io) io.observe(canvas)
        function onVis() {
            start()
        }
        document.addEventListener("visibilitychange", onVis)
        var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function () {
            if (!raf) draw()
        }) : null
        if (ro) ro.observe(canvas)
        return {
            redraw: function () {
                if (!raf) draw()
                start()
            },
            destroy: function () {
                cancelAnimationFrame(raf)
                if (io) io.disconnect()
                if (ro) ro.disconnect()
                document.removeEventListener("visibilitychange", onVis)
                var lose = g.getExtension("WEBGL_lose_context")
                if (lose) lose.loseContext()
            },
        }
    }

    // ---------- Icons ----------
    function arrow(flip) {
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : "") +
            '><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
    function check(size, cls) {
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path' + (cls ? ' class="' + cls + '"' : "") +
            ' d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }

    var CSS_TEXT = [
        ":host{display:block}",
        ":host([hidden]){display:none}",
        "*{box-sizing:border-box}",
        ".root{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;padding:var(--op);overflow:hidden;isolation:isolate;color:var(--tx);font-family:var(--ff);font-size:var(--fs);line-height:1.5;-webkit-tap-highlight-color:transparent}",
        ".full{min-height:100vh;min-height:100svh}",
        ".bg,.dim{position:absolute;inset:0;pointer-events:none}",
        ".bg>*{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}",
        ".card{position:relative;z-index:1;width:100%;max-width:var(--cw);padding:var(--cp);border-radius:var(--cr);background:var(--tint);border:1px solid var(--cb);-webkit-backdrop-filter:var(--bf);backdrop-filter:var(--bf);box-shadow:var(--csh)}",
        ".sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:var(--sheen)}",
        "form{position:relative;margin:0}",
        ".trap{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}",
        ".top{margin-bottom:28px}",
        ".count{display:block;min-height:1.4em;margin-bottom:10px;color:var(--mt);font-size:max(12px,calc(var(--fs) - 2px));line-height:1.4;font-variant-numeric:tabular-nums}",
        ".bar{height:3px;border-radius:3px;background:var(--bd);overflow:hidden}",
        ".fill{height:100%;border-radius:3px;background:var(--pg);transform-origin:0 50%;transform:scaleX(.04)}",
        ".anim .fill{transition:transform .6s " + EASE + "}",
        ".clip{margin:-4px;overflow:hidden}",
        ".inner{padding:4px}",
        "h2{margin:0;color:var(--tx);font-size:var(--ts);font-weight:var(--tw);line-height:1.15;letter-spacing:-.02em}",
        "h2:focus{outline:none}", // focused by the form for screen readers, not by Tab
        ".sub{margin:8px 0 0;color:var(--mt)}",
        ".body{margin-top:24px}",
        "fieldset{margin:0;padding:0;border:0;min-width:0}",
        ".opts{display:grid;grid-template-columns:1fr;gap:10px}",
        ".two .opts{grid-template-columns:1fr 1fr}",
        ".opt{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;padding:14px 16px;border-radius:var(--fr);background:var(--oc);border:1px solid var(--bd);color:var(--tx);cursor:pointer;font-size:max(15px,var(--fs));line-height:1.35;touch-action:manipulation;user-select:none;-webkit-user-select:none}",
        ".anim .opt{transition:background .2s ease,border-color .2s ease,transform .15s ease}",
        ".opt:hover{background:var(--oh)}",
        ".opt:active{transform:scale(.985)}",
        ".opt.on{background:var(--os);border-color:var(--sb)}",
        ".opt:has(input:focus-visible){outline:2px solid var(--fc);outline-offset:2px}",
        ".sr{position:absolute;top:0;left:0;width:1px;height:1px;margin:0;padding:0;opacity:0;overflow:hidden;clip:rect(0 0 0 0);pointer-events:none}",
        ".dot{flex:none;width:22px;height:22px;border-radius:100px;border:1.5px solid var(--bd);display:flex;align-items:center;justify-content:center;color:var(--btx)}",
        ".multi .dot{border-radius:6px}",
        ".anim .dot{transition:background .2s ease,border-color .2s ease}",
        ".on .dot{background:var(--btn);border-color:var(--btn)}",
        ".dot svg{display:none}",
        ".on .dot svg{display:block}",
        ".fields{display:flex;flex-direction:column;gap:16px}",
        "label.lb{display:block;margin-bottom:8px;color:var(--mt);font-size:max(13px,calc(var(--fs) - 1px))}",
        ".f{display:block;width:100%;height:52px;margin:0;padding:0 16px;border:1px solid var(--bd);border-radius:var(--fr);background:var(--fcol);color:var(--tx);font:inherit;font-size:max(16px,var(--fs));line-height:1.4;outline:none;-webkit-appearance:none;appearance:none}",
        ".anim .f{transition:border-color .2s ease,box-shadow .2s ease}",
        "textarea.f{height:auto;min-height:140px;padding:14px 16px;resize:vertical}",
        ".f::placeholder{color:var(--mt);opacity:.75}",
        ".f:focus{border-color:var(--fc);box-shadow:0 0 0 3px var(--fcol)}",
        ".f[aria-invalid=true]{border-color:var(--err)}",
        ".f:-webkit-autofill{-webkit-text-fill-color:var(--tx);caret-color:var(--tx);transition:background-color 100000s 0s,color 100000s 0s}",
        ".msg{margin:8px 0 0;color:var(--err);font-size:max(13px,calc(var(--fs) - 1px));line-height:1.4}",
        ".anim .msg{animation:drop .25s " + EASE + "}",
        ".nav{margin-top:28px}",
        ".nav .msg{margin:0 0 14px}",
        ".btns{display:flex;align-items:center;gap:10px}",
        "button{font:inherit;cursor:pointer;touch-action:manipulation}",
        "button:focus-visible{outline:2px solid var(--fc);outline-offset:3px}",
        ".back,.again{display:flex;align-items:center;justify-content:center;gap:8px;flex:none;min-height:52px;min-width:52px;padding:0 18px;border-radius:100px;border:1px solid var(--bd);background:transparent;color:var(--tx)}",
        ".back:hover,.again:hover{background:var(--oc)}",
        ".main{display:flex;align-items:center;justify-content:center;gap:8px;flex:0 0 auto;margin-left:auto;min-height:52px;padding:0 24px;border-radius:100px;border:0;background:var(--btn);color:var(--btx);font-weight:600}",
        ".anim .main{transition:opacity .2s ease,transform .15s ease}",
        ".main:hover{opacity:.9}",
        ".main:active{transform:scale(.98)}",
        ".main[disabled]{opacity:.7;cursor:progress}",
        ".hint{margin:10px 0 0;text-align:right;color:var(--mt);font-size:12px;opacity:.8}",
        ".done{text-align:center;padding:16px 0 8px}",
        ".tick{width:64px;height:64px;margin:0 auto 20px;border-radius:100px;background:var(--btn);color:var(--btx);display:flex;align-items:center;justify-content:center}",
        ".anim .tick{animation:pop .5s cubic-bezier(.34,1.56,.64,1)}",
        ".anim .draw{stroke-dasharray:24;stroke-dashoffset:24;animation:draw .5s " + EASE + " .25s forwards}",
        ".done p{margin:10px auto 0;max-width:380px;color:var(--mt)}",
        ".again{display:inline-flex;margin-top:24px;min-height:48px;padding:0 20px}",
        ".phone{padding:var(--opp)}",
        ".phone .card{padding:var(--cpp)}",
        ".phone h2{font-size:calc(var(--ts) * .86)}",
        ".phone .top{margin-bottom:22px}",
        ".phone .body{margin-top:20px}",
        ".phone textarea.f{min-height:120px}",
        ".phone .nav{margin-top:24px}",
        ".phone .back{padding:0}",
        ".phone .back span,.phone .hint{display:none}",
        ".phone .main{flex:1 1 auto;margin-left:0}",
        ".phone .done{padding:8px 0 4px}",
        "[hidden]{display:none!important}",
        "@keyframes drop{from{opacity:0;transform:translateY(-4px)}}",
        "@keyframes pop{from{opacity:0;transform:scale(.6)}}",
        "@keyframes draw{to{stroke-dashoffset:0}}",
        "@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}",
    ].join("\n")

    class StepByStepForm extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(TEXT), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._id = "sbf" + ++uid
            this._off = []
            this._step = 0
            this._answers = {}
            this._errors = {}
            this._status = "idle" // idle, sending, done or error
            this._interacted = false
            this._pointerPick = false
            this._timer = 0
            this._swap = 0
        }
        connectedCallback() {
            if (!this._built) this._build()
            this._start()
        }
        disconnectedCallback() {
            this._stop()
        }
        attributeChangedCallback(name) {
            if (!this._built || !this.isConnected) return
            var bgChanged = name === "background" || name === "image" || name === "video" || name === "bg-color" || name === "animate"
            this._applyCfg()
            if (bgChanged) this._makeBg()
            else if (this._shader) this._shader.redraw()
            this._renderStep(false)
        }

        // ---- Settings ----
        _cfg() {
            var c = {}
            var self = this
            Object.keys(NUM).forEach(function (k) {
                var v = parseFloat(self.getAttribute(k))
                c[k] = isFinite(v) ? v : NUM[k]
            })
            Object.keys(STR).concat(Object.keys(TEXT)).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? (k in STR ? STR[k] : TEXT[k]) : v
            })
            Object.keys(BOOL).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? BOOL[k] : v !== "false"
            })
            return c
        }
        // Questions come from child elements with data-type, e.g.
        // <div data-type="single" data-question="…" data-options="A, B, C"></div>
        _readSteps() {
            var list = []
            Array.prototype.forEach.call(this.children, function (el) {
                var t = el.getAttribute("data-type")
                if (!t) return
                var d = function (k) {
                    return el.getAttribute("data-" + k)
                }
                list.push({
                    type: TYPES.indexOf(t) >= 0 ? t : "text",
                    title: d("question") || "",
                    subtitle: d("subtitle") || "",
                    name: d("name") || "",
                    options: d("options") || "",
                    placeholder: d("placeholder") || "",
                    required: d("required") !== "false",
                    askPhone: d("ask-phone") === "true",
                    askCompany: d("ask-company") !== "false",
                })
            })
            return list.length ? list : DEFAULT_STEPS
        }
        _applyCfg() {
            var c = (this._c = this._cfg())
            this._steps = this._readSteps()
            if (this._step > this._steps.length - 1) this._step = 0
            var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            this._moving = c.animate && !reduce
            var sheen = Math.max(0, Math.min(0.4, c.shine))
            var vars = {
                "--op": c["outer-padding"] + "px", "--opp": c["outer-padding-phone"] + "px",
                "--cw": c["card-width"] + "px", "--cp": c["card-padding"] + "px", "--cpp": c["card-padding-phone"] + "px",
                "--cr": c.radius + "px", "--fr": Math.round(c.radius * 0.45) + "px",
                "--tint": c["card-tint"], "--cb": c["card-border"],
                "--bf": c.blur > 0 ? "blur(" + c.blur + "px) saturate(140%)" : "none",
                "--csh": "inset 0 1px 0 rgba(255,255,255," + Math.min(0.4, sheen * 1.6) + ")" + (c.shadow ? ",0 30px 80px -24px rgba(0,0,0,0.55),0 2px 6px rgba(0,0,0,0.12)" : ""),
                "--sheen": "linear-gradient(155deg,rgba(255,255,255," + sheen + ") 0%,rgba(255,255,255,0) 38%,rgba(255,255,255,0) 70%,rgba(255,255,255," + sheen * 0.4 + ") 100%)",
                "--ts": c["title-size"] + "px", "--tw": c["title-weight"], "--fs": c["font-size"] + "px", "--ff": c["font-family"],
                "--tx": c["text-color"], "--mt": c["muted-color"], "--btn": c["button-color"], "--btx": c["button-text-color"],
                "--fcol": c["field-color"], "--bd": c["border-color"], "--fc": c["focus-color"], "--oc": c["option-color"],
                "--oh": c["option-hover-color"], "--os": c["option-selected-color"], "--sb": c["selected-border-color"],
                "--pg": c["progress-color"], "--err": c["error-color"],
            }
            var root = this._root
            Object.keys(vars).forEach(function (k) {
                root.style.setProperty(k, vars[k])
            })
            root.classList.toggle("full", c["full-screen"])
            root.classList.toggle("anim", this._moving)
            this._dim.style.background = c.background === "none" ? "transparent" : c.dim
        }

        // ---- Build once ----
        _build() {
            this._built = true
            this.shadowRoot.innerHTML =
                "<style>" + CSS_TEXT + "</style>" +
                '<div class="root" part="root">' +
                '<div class="bg" aria-hidden="true"></div><div class="dim" aria-hidden="true"></div>' +
                '<div class="card" part="card"><div class="sheen" aria-hidden="true"></div>' +
                "<form novalidate>" +
                '<input class="trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">' +
                '<div class="top"><span class="count" aria-live="polite"></span>' +
                '<div class="bar" role="progressbar" aria-label="Form progress" aria-valuemin="0"><div class="fill"></div></div></div>' +
                '<div class="clip"><div class="inner"></div></div>' +
                '<div class="nav"><p class="msg err" role="alert" hidden></p><div class="btns">' +
                '<button type="button" class="back">' + arrow(true) + "<span></span></button>" +
                '<button type="submit" class="main"><span></span>' + arrow(false) + "</button>" +
                '</div><p class="hint"></p></div>' +
                "</form></div></div>"
            var sr = this.shadowRoot
            this._root = sr.querySelector(".root")
            this._bg = sr.querySelector(".bg")
            this._dim = sr.querySelector(".dim")
            this._card = sr.querySelector(".card")
            this._form = sr.querySelector("form")
            this._trap = sr.querySelector(".trap")
            this._count = sr.querySelector(".count")
            this._bar = sr.querySelector(".bar")
            this._fill = sr.querySelector(".fill")
            this._clip = sr.querySelector(".clip")
            this._inner = sr.querySelector(".inner")
            this._nav = sr.querySelector(".nav")
            this._err = sr.querySelector(".nav .err")
            this._backBtn = sr.querySelector(".back")
            this._mainBtn = sr.querySelector(".main")
            this._hint = sr.querySelector(".hint")
        }

        // ---- Start and stop (on connect / disconnect) ----
        _on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts)
            this._off.push(function () {
                el.removeEventListener(type, fn, opts)
            })
        }
        _start() {
            var self = this
            this._applyCfg()
            this._canHover = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches)
            this._makeBg()
            this._renderStep(false)

            var sr = this.shadowRoot
            this._on(this._form, "submit", function (e) {
                e.preventDefault()
                self._next()
            })
            this._on(this._backBtn, "click", function () {
                self._back()
            })
            this._on(sr, "input", function (e) {
                var t = e.target
                if (!t.classList || !t.classList.contains("f")) return
                self._answers[t.name] = t.value
                self._clearError(t.name)
            })
            this._on(sr, "change", function (e) {
                var t = e.target
                if (!t.classList || !t.classList.contains("sr")) return
                var viaPointer = self._pointerPick
                self._pointerPick = false
                self._pick(t.value, viaPointer)
            })
            this._on(sr, "pointerdown", function (e) {
                if (e.target.closest && e.target.closest(".opt")) self._pointerPick = true
            })
            this._on(sr, "keydown", function (e) {
                self._pointerPick = false
                var t = e.target
                if (t.tagName === "TEXTAREA" && e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault()
                    self._next()
                }
            })
            this._on(sr, "click", function (e) {
                var opt = e.target.closest && e.target.closest(".opt")
                // Clicking the option that is already picked still moves on
                if (opt && e.target.tagName !== "INPUT" && e.detail > 0 && opt.classList.contains("on") && !opt.classList.contains("is-multi")) {
                    self._pick(opt.querySelector("input").value, true)
                }
                if (e.target.closest && e.target.closest(".again")) self._restart()
            })

            // Width decides the phone layout and the two-column options
            if (typeof ResizeObserver !== "undefined") {
                var ro = new ResizeObserver(function () {
                    self._layout()
                })
                ro.observe(this._root)
                this._off.push(function () {
                    ro.disconnect()
                })
            }
            this._layout()

            // Phones: when the keyboard opens, keep the Continue button in view
            var vv = window.visualViewport
            if (vv && !this._canHover) {
                this._on(vv, "resize", function () {
                    var a = sr.activeElement
                    if (!a || (a.tagName !== "INPUT" && a.tagName !== "TEXTAREA")) return
                    var r = self._nav.getBoundingClientRect()
                    if (r.bottom > vv.height - 8) window.scrollBy({ top: r.bottom - vv.height + 16, behavior: "smooth" })
                })
            }

            // New question elements added later (frameworks, CMS): start over with them
            if (typeof MutationObserver !== "undefined") {
                var mo = new MutationObserver(function () {
                    self._step = 0
                    self._applyCfg()
                    self._renderStep(false)
                })
                mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-type", "data-question", "data-subtitle", "data-options", "data-placeholder", "data-name", "data-required", "data-ask-phone", "data-ask-company"] })
                this._off.push(function () {
                    mo.disconnect()
                })
            }
        }
        _stop() {
            this._off.forEach(function (f) {
                f()
            })
            this._off = []
            window.clearTimeout(this._timer)
            this._swap++
            this._killBg()
        }
        _layout() {
            var w = this._root.offsetWidth || 1200
            var c = this._c
            var phone = w < 600
            this._root.classList.toggle("phone", phone)
            var outer = phone ? c["outer-padding-phone"] : c["outer-padding"]
            var pad = phone ? c["card-padding-phone"] : c["card-padding"]
            var cardW = Math.min(c["card-width"], Math.max(240, w - outer * 2))
            this._root.classList.toggle("two", cardW - pad * 2 >= 420)
        }

        // ---- Background ----
        _killBg() {
            if (this._shader) this._shader.destroy()
            this._shader = null
            if (this._vidIO) this._vidIO.disconnect()
            this._vidIO = null
            this._bg.innerHTML = ""
        }
        _makeBg() {
            this._killBg()
            var c = this._c
            var self = this
            var type = c.background
            if (type === "silk" || type === "aurora" || type === "liquid" || !type) {
                var canvas = document.createElement("canvas")
                this._bg.appendChild(canvas)
                this._shader = startShader(canvas, type || "silk", function () {
                    var q = self._c
                    return {
                        colors: [q["shader-base"], q["shader-color-1"], q["shader-color-2"], q["shader-color-3"]],
                        speed: q["shader-speed"], scale: q["shader-scale"], grain: q["shader-grain"], amount: q["shader-strength"],
                        quality: q["shader-quality"] === "high" ? 0.75 : q["shader-quality"] === "low" ? 0.35 : 0.5,
                        still: !self._moving,
                    }
                })
                if (!this._shader) {
                    // No WebGL: a soft gradient in the same colors
                    this._bg.innerHTML = '<div style="background:radial-gradient(60% 60% at 25% 30%,' + esc(c["shader-color-1"]) + ",transparent 70%),radial-gradient(55% 55% at 75% 70%," +
                        esc(c["shader-color-2"]) + ",transparent 70%)," + esc(c["shader-base"]) + '"></div>'
                }
            } else if (type === "image" && c.image) {
                this._bg.innerHTML = '<img src="' + esc(c.image) + '" alt="" decoding="async">'
            } else if (type === "video" && c.video) {
                if (!this._moving) {
                    this._bg.innerHTML = c.image ? '<img src="' + esc(c.image) + '" alt="">' : '<div style="background:' + esc(c["bg-color"]) + '"></div>'
                    return
                }
                var v = document.createElement("video")
                v.src = c.video
                if (c.image) v.poster = c.image
                v.muted = true
                v.loop = true
                v.playsInline = true
                v.setAttribute("playsinline", "")
                v.preload = "metadata"
                this._bg.appendChild(v)
                // Play only while on screen
                if (typeof IntersectionObserver !== "undefined") {
                    this._vidIO = new IntersectionObserver(function (e) {
                        if (e[0] && e[0].isIntersecting) {
                            var p = v.play()
                            if (p && p.catch) p.catch(function () {})
                        } else v.pause()
                    })
                    this._vidIO.observe(v)
                } else v.autoplay = true
            } else if (type === "color") {
                this._bg.innerHTML = '<div style="background:' + esc(c["bg-color"]) + '"></div>'
            }
        }

        // ---- Rendering ----
        _key(i) {
            return stepKey(this._steps[i] || {}, i)
        }
        _stepHtml() {
            var c = this._c
            var id = this._id
            if (this._status === "done") {
                var first = str(this._answers.name).split(/\s+/)[0]
                var title = first ? fill(c["success-title"], { name: first }) : String(c["success-title"]).replace(/,?\s*\{name\}/g, "")
                return '<div class="done"><div class="tick">' + check(30, "draw") + "</div>" +
                    '<h2 tabindex="-1" data-step-title>' + esc(title) + "</h2>" +
                    (c["success-text"] ? "<p>" + esc(c["success-text"]) + "</p>" : "") +
                    (c["success-button"] ? '<button type="button" class="again">' + esc(c["success-button"]) + "</button>" : "") +
                    "</div>"
            }
            var s = this._steps[this._step] || {}
            var t = s.type || "single"
            var k = this._key(this._step)
            var errs = this._errors
            var html = '<h2 id="' + id + '-t" tabindex="-1" data-step-title>' + esc(s.title) + "</h2>" +
                (s.subtitle ? '<p class="sub">' + esc(s.subtitle) + "</p>" : "") + '<div class="body">'
            var self = this
            var errP = function (key) {
                return errs[key] ? '<p class="msg" id="' + id + "-e-" + esc(key) + '">' + esc(errs[key]) + "</p>" : ""
            }
            if (t === "single" || t === "multi") {
                var multi = t === "multi"
                var val = this._answers[k]
                html += '<fieldset class="' + (multi ? "multi" : "single") + '" aria-labelledby="' + id + '-t"' + (errs[k] ? ' aria-describedby="' + id + "-e-" + esc(k) + '"' : "") + '><div class="opts">'
                splitOptions(s.options).forEach(function (o, i) {
                    var on = multi ? Array.isArray(val) && val.indexOf(o) >= 0 : val === o
                    var oid = id + "-o-" + self._step + "-" + i
                    html += '<label class="opt' + (on ? " on" : "") + (multi ? " is-multi" : "") + '" for="' + oid + '">' +
                        '<input class="sr" id="' + oid + '" type="' + (multi ? "checkbox" : "radio") + '" name="' + id + "-" + esc(k) + '" value="' + esc(o) + '"' +
                        (on ? " checked" : "") + (errs[k] && i === 0 ? ' aria-invalid="true"' : "") + (i === 0 ? " data-first-field" : "") + ">" +
                        "<span>" + esc(o) + '</span><span class="dot" aria-hidden="true">' + check(14) + "</span></label>"
                })
                html += "</div></fieldset>" + errP(k)
            } else if (t === "details") {
                var fields = [["name", "name"], ["email", "email"]]
                if (s.askPhone) fields.push(["phone", "tel"])
                if (s.askCompany) fields.push(["company", "company"])
                html += '<div class="fields">'
                fields.forEach(function (f, i) {
                    html += self._fieldHtml(f[0], f[1], c[f[0] + "-label"], c[f[0] + "-placeholder"], i === 0, i === fields.length - 1)
                })
                html += "</div>"
            } else {
                var kind = t === "message" ? "message" : t === "email" ? "email" : t === "phone" ? "tel" : "text"
                html += this._fieldHtml(k, kind, "", s.placeholder, true, true)
            }
            return html + "</div>"
        }
        _fieldHtml(k, kind, labelText, placeholder, first, lastField) {
            var id = this._id + "-f-" + k
            var err = this._errors[k]
            var common = ' id="' + id + '" name="' + esc(k) + '" class="f" placeholder="' + esc(placeholder) + '"' +
                (err ? ' aria-invalid="true" aria-describedby="' + this._id + "-e-" + esc(k) + '"' : "") + (first ? " data-first-field" : "") +
                (labelText ? "" : ' aria-labelledby="' + this._id + '-t"')
            var value = esc(this._answers[k] || "")
            var isLast = this._step === this._steps.length - 1
            var field
            if (kind === "message") field = "<textarea" + common + ' rows="5">' + value + "</textarea>"
            else {
                var attrs = kind === "email" ? ' type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"'
                    : kind === "tel" ? ' type="tel" inputmode="tel" autocomplete="tel"'
                    : kind === "name" ? ' type="text" autocomplete="name" autocapitalize="words"'
                    : kind === "company" ? ' type="text" autocomplete="organization"'
                    : ' type="text" autocomplete="off"'
                field = "<input" + common + attrs + ' enterkeyhint="' + (isLast && lastField ? "send" : "next") + '" value="' + value + '">'
            }
            return "<div>" + (labelText ? '<label class="lb" for="' + id + '">' + esc(labelText) + "</label>" : "") + field +
                (err ? '<p class="msg" id="' + this._id + "-e-" + esc(k) + '">' + esc(err) + "</p>" : "") + "</div>"
        }
        // Updates everything around the question: counter, progress, buttons
        _chrome() {
            var c = this._c
            var total = this._steps.length
            var done = this._status === "done"
            var sending = this._status === "sending"
            var isLast = this._step === total - 1
            var s = this._steps[this._step] || {}
            this._count.textContent = done ? "" : fill(c["step-text"], { n: this._step + 1, total: total })
            var progress = done ? 1 : (this._step + (sending ? 1 : 0)) / total
            this._fill.style.transform = "scaleX(" + Math.max(0.04, progress) + ")"
            this._bar.setAttribute("aria-valuemax", total)
            this._bar.setAttribute("aria-valuenow", done ? total : this._step)
            this._nav.hidden = done
            this._err.hidden = this._status !== "error"
            this._err.textContent = c["error-message"]
            this._backBtn.hidden = this._step === 0
            this._backBtn.setAttribute("aria-label", c["back-text"])
            this._backBtn.querySelector("span").textContent = c["back-text"]
            this._mainBtn.disabled = sending
            this._mainBtn.querySelector("span").textContent = sending ? c["sending-text"] : isLast ? c["submit-text"] : c["next-text"]
            this._mainBtn.querySelector("svg").style.display = sending ? "none" : ""
            this._hint.textContent = c["enter-hint"]
            this._hint.hidden = !(this._canHover && c["enter-hint"] && s.type !== "message")
        }
        // Shows the current step; with dir (1 or -1) it slides in that direction
        _renderStep(dir, focus) {
            var self = this
            var inner = this._inner
            var clip = this._clip
            var token = ++this._swap
            this._chrome()
            var put = function () {
                inner.innerHTML = self._stepHtml()
            }
            var after = function () {
                if (focus && self._interacted) self._focusStep()
            }
            if (!dir || !this._moving || !inner.animate) {
                put()
                after()
                return
            }
            var startH = clip.offsetHeight
            var out = inner.animate(
                [{ opacity: 1, transform: "none", filter: "blur(0px)" }, { opacity: 0, transform: "translateX(" + -dir * 28 + "px)", filter: "blur(6px)" }],
                { duration: 180, easing: "ease-in", fill: "forwards" }
            )
            // Finish on the animation's end, or on a timer if animations are paused (background tab)
            var swapped = false
            var swapIn = function () {
                if (swapped || token !== self._swap) return
                swapped = true
                put()
                out.cancel()
                var endH = inner.offsetHeight
                var grow = clip.animate([{ height: startH + "px" }, { height: endH + "px" }], { duration: 450, easing: EASE })
                var inn = inner.animate(
                    [{ opacity: 0, transform: "translateX(" + dir * 28 + "px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }],
                    { duration: 300, easing: EASE }
                )
                var finished = false
                var end = function () {
                    if (finished || token !== self._swap) return
                    finished = true
                    inn.cancel() // a no-op when it already ended; unsticks a paused one
                    window.setTimeout(function () {
                        grow.cancel()
                    }, 150)
                    after()
                }
                inn.onfinish = end
                window.setTimeout(end, 340)
            }
            out.onfinish = swapIn
            window.setTimeout(swapIn, 220)
        }
        _focusStep() {
            var card = this._card
            var r = card.getBoundingClientRect()
            if (r.top < 0) window.scrollBy({ top: r.top - 16, behavior: this._moving ? "smooth" : "auto" })
            var target = (this._canHover && this._inner.querySelector("[data-first-field]")) || this._inner.querySelector("[data-step-title]")
            if (target) target.focus({ preventScroll: true })
        }

        // ---- Answers ----
        _clearError(k) {
            if (!this._errors[k]) return
            delete this._errors[k]
            var p = this.shadowRoot.getElementById(this._id + "-e-" + k)
            if (p) p.remove()
            this._inner.querySelectorAll('[aria-invalid="true"]').forEach(function (el) {
                if (el.name === k || el.classList.contains("sr")) {
                    el.removeAttribute("aria-invalid")
                    el.removeAttribute("aria-describedby")
                }
            })
        }
        // Shows the error messages next to their fields, without redrawing the step
        // (so the text cursor and focus stay where they are)
        _showErrors() {
            var id = this._id
            var errs = this._errors
            var inner = this._inner
            inner.querySelectorAll(".msg").forEach(function (p) {
                p.remove()
            })
            inner.querySelectorAll("[aria-invalid]").forEach(function (el) {
                el.removeAttribute("aria-invalid")
            })
            Object.keys(errs).forEach(function (k) {
                var p = document.createElement("p")
                p.className = "msg"
                p.id = id + "-e-" + k
                p.textContent = errs[k]
                var field = null
                inner.querySelectorAll(".f").forEach(function (f) {
                    if (f.name === k) field = f
                })
                if (field) {
                    field.setAttribute("aria-invalid", "true")
                    field.setAttribute("aria-describedby", p.id)
                    field.parentNode.appendChild(p)
                    return
                }
                var fs = inner.querySelector("fieldset")
                if (fs) {
                    var firstOpt = fs.querySelector("input")
                    if (firstOpt) firstOpt.setAttribute("aria-invalid", "true")
                    fs.setAttribute("aria-describedby", p.id)
                    fs.parentNode.appendChild(p)
                }
            })
        }
        _pick(o, viaPointer) {
            var s = this._steps[this._step] || {}
            var k = this._key(this._step)
            var multi = s.type === "multi"
            var self = this
            this._interacted = true
            if (multi) {
                var list = Array.isArray(this._answers[k]) ? this._answers[k].slice() : []
                var at = list.indexOf(o)
                if (at >= 0) list.splice(at, 1)
                else list.push(o)
                this._answers[k] = list
            } else this._answers[k] = o
            this._clearError(k)
            // Update the cards in place so keyboard focus stays put
            this._inner.querySelectorAll(".opt").forEach(function (l) {
                var inp = l.querySelector("input")
                var on = multi ? list.indexOf(inp.value) >= 0 : inp.value === o
                l.classList.toggle("on", on)
                inp.checked = on
            })
            // Only a click or tap moves on by itself; arrow keys just change the choice
            if (!multi && viaPointer && this._c["auto-next"] && this._step < this._steps.length - 1) {
                window.clearTimeout(this._timer)
                this._timer = window.setTimeout(function () {
                    self._next()
                }, this._moving ? 280 : 0)
            }
        }
        _validate(i) {
            var c = this._c
            var s = this._steps[i] || {}
            var t = s.type || "single"
            var k = this._key(i)
            var a = this._answers
            var req = s.required !== false
            var e = {}
            if (t === "single") {
                if (req && !str(a[k])) e[k] = c["choose-message"]
            } else if (t === "multi") {
                if (req && !(Array.isArray(a[k]) && a[k].length)) e[k] = c["choose-message"]
            } else if (t === "email") {
                if (!str(a[k])) {
                    if (req) e[k] = c["required-message"]
                } else if (!EMAIL_RE.test(str(a[k]))) e[k] = c["email-message"]
            } else if (t === "phone") {
                if (!str(a[k])) {
                    if (req) e[k] = c["required-message"]
                } else if (str(a[k]).replace(/\D/g, "").length < 6) e[k] = c["phone-message"]
            } else if (t === "details") {
                if (!str(a.name)) e.name = c["required-message"]
                if (!str(a.email)) e.email = c["required-message"]
                else if (!EMAIL_RE.test(str(a.email))) e.email = c["email-message"]
                if (s.askPhone && str(a.phone) && str(a.phone).replace(/\D/g, "").length < 6) e.phone = c["phone-message"]
            } else if (req && !str(a[k])) e[k] = c["required-message"]
            return e
        }
        // The answers as one flat object: a key per question plus name, email, phone and company
        _payload() {
            var out = {}
            var a = this._answers
            var self = this
            this._steps.forEach(function (s, i) {
                if ((s.type || "single") === "details") {
                    out.name = str(a.name)
                    out.email = str(a.email)
                    if (s.askPhone) out.phone = str(a.phone)
                    if (s.askCompany) out.company = str(a.company)
                } else {
                    var v = a[self._key(i)]
                    out[self._key(i)] = Array.isArray(v) ? v.join(", ") : str(v)
                }
            })
            return out
        }
        _next() {
            if (this._status === "sending" || this._status === "done") return
            this._interacted = true
            window.clearTimeout(this._timer)
            var e = this._validate(this._step)
            this._errors = e
            if (Object.keys(e).length) {
                this._showErrors()
                var first = this._inner.querySelector('[aria-invalid="true"]')
                if (first) first.focus({ preventScroll: true })
                return
            }
            if (this._step === this._steps.length - 1) {
                this._send()
                return
            }
            this._step++
            if (this._status === "error") this._status = "idle"
            this._renderStep(1, true)
        }
        _back() {
            if (this._step === 0 || this._status === "sending") return
            this._interacted = true
            window.clearTimeout(this._timer)
            this._errors = {}
            this._step--
            if (this._status === "error") this._status = "idle"
            this._renderStep(-1, true)
        }
        _restart() {
            this._interacted = true
            this._answers = {}
            this._errors = {}
            this._step = 0
            this._status = "idle"
            this._renderStep(-1, true)
        }
        _finish(ok) {
            this._status = ok ? "done" : "error"
            if (ok) this._renderStep(1, true)
            else this._chrome() // the error line is read out by screen readers (role="alert")
        }
        _send() {
            var self = this
            // A bot filled the hidden field: pretend it worked, send nothing
            if (this._trap.value) return this._finish(true)
            var data = this._payload()
            this.dispatchEvent(new CustomEvent("step-form-submit", { detail: data, bubbles: true, composed: true }))
            var link = str(this._c.action)
            if (!link) return this._finish(true)
            if (this._c.subject) data._subject = this._c.subject
            this._status = "sending"
            this._chrome()
            var opts = { method: "POST", headers: { Accept: "application/json" } }
            if (this._c.format === "form") {
                var fd = new FormData()
                Object.keys(data).forEach(function (k) {
                    fd.append(k, data[k])
                })
                opts.body = fd
            } else {
                opts.headers["Content-Type"] = "application/json"
                opts.body = JSON.stringify(data)
            }
            fetch(link, opts).then(function (res) {
                self._finish(res.ok)
            }, function () {
                self._finish(false)
            })
        }
    }

    customElements.define("step-by-step-form", StepByStepForm)
})()
