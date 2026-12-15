/*!
 * Hover Button — by Cycloto · https://cycloto.com
 * Version 1.1 · Dec 2026
 *
 * A button pack with 6 hover effects in one component. Pick one with the
 * "effect" setting:
 *   roll       the label rolls up and the same text rolls in from below
 *   fill       a colour fills the button outward from where the mouse enters
 *   magnetic   the button gently follows the mouse
 *   arrow      an arrow slides out and a new one slides in
 *   spotlight  a light on the edge follows the mouse
 *   wave       the letters jump up one after another
 * Works with mouse, touch (a tap plays the effect) and keyboard focus.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * Accessibility: screen readers hear the label once. With "Reduce motion"
 * turned on, effects only change colour (no movement).
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("hover-button")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "font-size": 15, // px
        "font-weight": 500,
        "height": 48, // px
        "padding": 26, // px space left and right of the label
        "radius": 999, // px rounded corners (999 = pill)
        "border-width": 0, // px outline (0 = none; spotlight always shows one)
        "duration": 450, // ms speed of the effect
        "strength": 0.3, // magnetic: how far it follows the mouse (0 – 1)
    }
    var STR = {
        "effect": "roll", // roll, fill, magnetic, arrow, spotlight or wave
        "text": "Get started", // the button label
        "link": "", // web address; empty = a plain button
        "background": "#FFFFFF",
        "text-color": "#000000",
        "hover-background": "", // empty = same as background (fill: the fill colour, default = text colour)
        "hover-text-color": "", // empty = same as text colour (fill: default = background)
        "accent-color": "", // arrow circle and spotlight light; empty = text colour
        "border-color": "rgba(0, 0, 0, 0.12)",
        "font-family": "inherit",
    }
    var BOOL = {
        "show-arrow": false, // small arrow icon after the label (always on for the arrow effect)
        "new-tab": false, // open the link in a new tab
    }
    var EFFECTS = ["roll", "fill", "magnetic", "arrow", "spotlight", "wave"]

    var ARROW =
        '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>'

    var EASE = "cubic-bezier(.7,0,.2,1)"
    var CSS = [
        ":host{display:inline-block;vertical-align:middle;-webkit-tap-highlight-color:transparent}",
        ".b{position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.6em;",
        "  height:var(--h);padding:0 var(--px);border-radius:var(--r);border:0;margin:0;cursor:pointer;text-decoration:none;white-space:nowrap;",
        "  font-family:var(--ff);font-size:var(--fs);font-weight:var(--fw);line-height:1;letter-spacing:-.01em;",
        "  background:var(--bg);color:var(--fg);box-shadow:inset 0 0 0 var(--bw) var(--bd);",
        "  transition:background-color var(--d) ease,color var(--d) ease,transform var(--d) cubic-bezier(.2,.8,.2,1),padding var(--d) " + EASE + "}",
        ".b.on{background:var(--hbg);color:var(--hfg)}",
        ".b:focus{outline:none}.b:focus-visible{outline:2px solid var(--acc);outline-offset:3px}",
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
        ".l{position:relative;display:inline-flex}",
        ".i{display:inline-flex;font-size:1.1em;transition:transform var(--d) " + EASE + "}",
        ".b.on .i{transform:translateX(3px)}",
        // roll
        ".roll .l{flex-direction:column;height:1.2em;line-height:1.2em;overflow:hidden}",
        ".roll .l span{display:block;transition:transform var(--d) " + EASE + "}",
        ".roll.on .l span{transform:translateY(-100%)}",
        // fill
        // the light background sits 1px inside the edge, so only the fill colour reaches the rounded edge (no faint ring)
        ".b.fill,.b.fill.on{background:transparent}",
        ".fill::before{content:\"\";position:absolute;z-index:-2;inset:1px;border-radius:max(0px,calc(var(--r) - 1px));background:var(--bg);pointer-events:none}",
        ".fill.on::before{background:var(--hbg);transition:background-color 0s linear calc(var(--d) * .75)}",
        // fill: the whole button is cut to shape once, after the fill is drawn, so no light edge can show through
        ".fill{border-radius:0;clip-path:inset(0 round var(--r))}.fill:focus-visible{outline-offset:-4px;outline-color:var(--hfg)}",
        ".dot{position:absolute;z-index:-1;left:50%;top:50%;width:0;height:0;border-radius:50%;background:var(--hbg);transform:translate(-50%,-50%);",
        "  transition:width calc(var(--d) * 1.2) ease,height calc(var(--d) * 1.2) ease}",
        ".fill.on .dot{width:var(--grow);height:var(--grow)}",
        // magnetic
        ".magnetic{transition-duration:var(--d),var(--d),.25s,var(--d)}",
        ".magnetic .l{transition:transform .25s cubic-bezier(.2,.8,.2,1)}",
        // arrow
        ".arrow{padding-right:calc((var(--h) - var(--c)) / 2)}",
        ".arrow.on{padding-right:calc((var(--h) - var(--c)) / 2 + 4px)}",
        ".c{position:relative;width:var(--c);height:var(--c);border-radius:50%;background:var(--acc);color:var(--bg);overflow:hidden;flex:none;",
        "  transition:transform var(--d) " + EASE + "}",
        ".c svg{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;transition:transform var(--d) " + EASE + "}",
        ".c svg+svg{transform:translateX(calc(var(--c) * -1))}",
        ".arrow.on .c svg{transform:translateX(var(--c))}",
        ".arrow.on .c svg+svg{transform:translateX(0)}",
        ".arrow.on .c{transform:scale(1.06)}",
        // spotlight
        ".spotlight::before,.spotlight::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none}",
        ".spotlight::before{padding:max(1.5px,var(--bw));z-index:1;background:radial-gradient(var(--spot) circle at var(--x,50%) var(--y,50%),var(--acc),var(--bd) 70%);",
        "  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}",
        ".spotlight::after{z-index:-1;background:radial-gradient(calc(var(--spot) * .75) circle at var(--x,50%) var(--y,50%),var(--acc),transparent);opacity:0;transition:opacity var(--d) ease}",
        ".spotlight.on::after{opacity:.28}",
        // wave
        ".wave .l span{display:inline-block;white-space:pre}",
        ".wave.play .l span{animation:hb-jump calc(var(--d) * 1.2) cubic-bezier(.3,1.5,.5,1) both}",
        "@keyframes hb-jump{0%{transform:translateY(0)}40%{transform:translateY(-.4em)}100%{transform:translateY(0)}}",
        // reduce motion: colour changes only
        "@media (prefers-reduced-motion:reduce){.b,.b *,.b::before,.b::after{transition-duration:0s!important;animation:none!important}",
        "  .roll.on .l span,.arrow.on .c svg,.b.on .i{transform:none}.arrow.on .c svg+svg{transform:translateX(calc(var(--c) * -1))}}",
    ].join("\n")

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
        })
    }
    function safeLink(u) {
        u = String(u || "").trim()
        return /^\s*(javascript|data|vbscript):/i.test(u) ? "" : u
    }
    var reduced = function () {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    }

    class HoverButton extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._off = []
        }
        connectedCallback() {
            this._render()
        }
        disconnectedCallback() {
            this._cleanup()
        }
        attributeChangedCallback() {
            if (this.isConnected && this._ready) this._render()
        }
        _cfg() {
            var c = {}
            var self = this
            Object.keys(NUM).forEach(function (k) {
                var v = parseFloat(self.getAttribute(k))
                c[k] = isFinite(v) ? v : NUM[k]
            })
            Object.keys(STR).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? STR[k] : v
            })
            Object.keys(BOOL).forEach(function (k) {
                var v = self.getAttribute(k)
                c[k] = v == null ? BOOL[k] : v !== "false"
            })
            if (EFFECTS.indexOf(c.effect) < 0) c.effect = "roll"
            return c
        }
        _cleanup() {
            this._off.forEach(function (f) {
                f()
            })
            this._off = []
        }
        _on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts)
            this._off.push(function () {
                el.removeEventListener(type, fn, opts)
            })
        }
        _render() {
            this._cleanup()
            this._ready = true
            var c = this._cfg()
            var fx = c.effect
            var fill = fx === "fill"
            var hbg = c["hover-background"] || (fill ? c["text-color"] : c.background)
            var hfg = c["hover-text-color"] || (fill ? c.background : c["text-color"])
            var text = c.text || ""
            var label
            if (fx === "roll") label = "<span>" + esc(text) + "</span><span>" + esc(text) + "</span>"
            else if (fx === "wave")
                label = Array.from(text)
                    .map(function (ch, i) {
                        return '<span style="animation-delay:' + i * 28 + 'ms">' + esc(ch) + "</span>"
                    })
                    .join("")
            else label = esc(text)

            var link = safeLink(c.link)
            var tag = link ? "a" : "button"
            var attrs = link
                ? ' href="' + esc(link) + '"' + (c["new-tab"] ? ' target="_blank" rel="noopener"' : "")
                : ' type="button"'
            var h = c.height
            var vars = [
                "--bg:" + c.background, "--fg:" + c["text-color"], "--hbg:" + hbg, "--hfg:" + hfg,
                "--acc:" + (c["accent-color"] || c["text-color"]), "--bd:" + c["border-color"],
                "--bw:" + c["border-width"] + "px", "--h:" + h + "px", "--px:" + c.padding + "px",
                "--r:" + c.radius + "px", "--fs:" + c["font-size"] + "px", "--fw:" + c["font-weight"],
                "--ff:" + c["font-family"], "--d:" + c.duration + "ms", "--c:" + Math.max(20, h - 12) + "px",
                "--spot:" + Math.max(60, h * 2.5) + "px",
            ].join(";")

            this.shadowRoot.innerHTML =
                "<style>" + CSS + "</style>" +
                "<" + tag + ' class="b ' + fx + '" part="button" style="' + esc(vars) + '"' + attrs + ">" +
                '<span class="sr">' + esc(text) + "</span>" +
                (fill ? '<span class="dot" aria-hidden="true"></span>' : "") +
                '<span class="l" aria-hidden="true">' + label + "</span>" +
                (fx === "arrow"
                    ? '<span class="c" aria-hidden="true">' + ARROW + ARROW + "</span>"
                    : c["show-arrow"] ? '<span class="i" aria-hidden="true">' + ARROW + "</span>" : "") +
                "</" + tag + ">"

            var b = this.shadowRoot.querySelector(".b")
            var timer = 0
            var at = function (e) {
                var r = b.getBoundingClientRect()
                return { x: e.clientX - r.left, y: e.clientY - r.top, r: r }
            }
            var enter = function (e) {
                if (fill && e && e.clientX != null) {
                    var p = at(e)
                    var dot = b.querySelector(".dot")
                    dot.style.left = p.x + "px"
                    dot.style.top = p.y + "px"
                    // big enough to cover the button from any corner
                    var w = Math.max(p.x, p.r.width - p.x), hh = Math.max(p.y, p.r.height - p.y)
                    b.style.setProperty("--grow", 2.6 * Math.sqrt(w * w + hh * hh) + 4 + "px") // 30% bigger than needed: the edges are covered while the fill is still fast, not in its slow ending
                }
                if (fx === "wave" && !b.classList.contains("on")) {
                    b.classList.remove("play")
                    void b.offsetWidth // restart the animation
                    b.classList.add("play")
                }
                b.classList.add("on")
            }
            var leave = function (e) {
                if (fill && e && e.clientX != null) {
                    var p = at(e)
                    var dot = b.querySelector(".dot")
                    dot.style.left = p.x + "px"
                    dot.style.top = p.y + "px"
                }
                b.classList.remove("on")
            }
            this._on(b, "pointerenter", function (e) {
                if (e.pointerType !== "touch") enter(e)
            })
            this._on(b, "pointerleave", function (e) {
                if (e.pointerType !== "touch") leave(e)
            })
            // Touch: a tap plays the effect briefly (no "stuck" hover)
            this._on(b, "pointerdown", function (e) {
                if (e.pointerType !== "touch") return
                clearTimeout(timer)
                enter(e)
            })
            var touchEnd = function (e) {
                if (e.pointerType !== "touch") return
                clearTimeout(timer)
                timer = setTimeout(function () {
                    leave()
                }, Math.max(350, c.duration + 150))
            }
            this._on(b, "pointerup", touchEnd)
            this._on(b, "pointercancel", touchEnd)
            this._off.push(function () {
                clearTimeout(timer)
            })
            // Keyboard
            this._on(b, "focus", function () {
                if (b.matches(":focus-visible")) enter()
            })
            this._on(b, "blur", function () {
                leave()
            })

            if (fx === "magnetic") {
                // The button starts pulling toward the mouse before it is touched.
                // Measured on the still host element, so the moving button never jitters.
                var host = this
                var lbl = b.querySelector(".l")
                var raf = 0
                var pull = function (dx, dy) {
                    b.style.transform = dx || dy ? "translate(" + dx + "px," + dy + "px)" : ""
                    lbl.style.transform = dx || dy ? "translate(" + dx * 0.35 + "px," + dy * 0.35 + "px)" : ""
                }
                this._on(window, "pointermove", function (e) {
                    if (e.pointerType === "touch" || reduced()) return
                    cancelAnimationFrame(raf)
                    raf = requestAnimationFrame(function () {
                        var r = host.getBoundingClientRect()
                        var m = Math.max(30, h * 0.9) // reach around the button
                        var x = e.clientX, y = e.clientY
                        if (x < r.left - m || x > r.right + m || y < r.top - m || y > r.bottom + m) return pull(0, 0)
                        pull((x - (r.left + r.width / 2)) * c.strength, (y - (r.top + r.height / 2)) * c.strength)
                    })
                }, { passive: true })
                this._on(document.documentElement, "pointerleave", function () {
                    pull(0, 0)
                })
                this._off.push(function () {
                    cancelAnimationFrame(raf)
                })
            }
            if (fx === "spotlight") {
                this._on(b, "pointermove", function (e) {
                    var p = at(e)
                    b.style.setProperty("--x", p.x + "px")
                    b.style.setProperty("--y", p.y + "px")
                })
            }
        }
    }

    customElements.define("hover-button", HoverButton)
})()
