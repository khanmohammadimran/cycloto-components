/*!
 * Card Hover Effects — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * One card, six hover effects: 3D tilt with a soft shine, a spotlight border
 * that follows the mouse, lift and reveal, flip, layer parallax and a gradient
 * border sweep. Use the built-in card or your own design. Works with a mouse,
 * touch and the keyboard.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("card-hover")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "speed": 0.45, // seconds an effect takes to play
        "ratio": 0.78, // card shape, width divided by height (1 = square, below 1 = tall)
        "radius": 20, // px rounded corners
        "padding": 16, // px space inside the card
        "gap": 14, // px between the image and the text
        "image-radius": 12, // px rounded corners of the image
        "tilt-angle": 12, // tilt: degrees the card leans
        "tilt-scale": 1.03, // tilt: how much the card grows (1 = not at all)
        "shine": 35, // tilt: %, strength of the light
        "spotlight-size": 360, // spotlight: px, size of the light
        "spotlight-glow": 28, // spotlight: %, light inside the card
        "spotlight-border": 2, // spotlight: px, thickness of the lit border
        "lift-distance": 10, // lift: px the card rises
        "lift-zoom": 1.08, // lift: how much the image zooms in (1 = not at all)
        "depth": 28, // parallax: px the layers drift apart
        "parallax-angle": 7, // parallax: degrees the card leans
        "sweep-width": 2, // sweep: px, thickness of the moving border
        "sweep-lap": 2.4, // sweep: seconds for one lap around the card
    }
    var STR = {
        "effect": "tilt", // tilt, spotlight, lift, flip, parallax or sweep
        "flip-direction": "horizontal", // flip: horizontal (sideways) or vertical (up and down)
        "flip-trigger": "hover", // flip: hover or click (phones always flip on tap)
        "background": "#111113",
        "border-color": "rgba(255, 255, 255, 0.10)",
        "title-color": "#FFFFFF",
        "text-color": "#8F9999",
        "tag-background": "rgba(0, 0, 0, 0.55)",
        "tag-color": "#FFFFFF",
        "button-background": "#FFFFFF",
        "button-color": "#000000",
        "shadow-color": "rgba(0, 0, 0, 0.35)",
        "lift-shadow-color": "rgba(0, 0, 0, 0.55)", // lift: shadow while the card is raised
        "spotlight-color": "#7B5CFF", // spotlight: color of the light
        "sweep-color-1": "#2440FF",
        "sweep-color-2": "#7B5CFF", // also tints the back of the flip card
        "sweep-color-3": "#00B8FF",
    }
    var BOOL = {
        "sweep-glow": true, // sweep: soft glow around the card
        "link-card": true, // the whole card opens the link inside it (on flip, only the button does)
        "animate": true, // false = no movement
    }
    var EFFECTS = ["tilt", "spotlight", "lift", "flip", "parallax", "sweep"]

    var ARROW =
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 8h10M9 4l4 4-4 4'/%3E%3C/svg%3E\")"
    var BUTTON =
        "display:inline-flex;align-items:center;align-self:flex-start;gap:6px;box-sizing:border-box;height:40px;margin:0;padding:0 16px;border:0;border-radius:999px;background:var(--btn-bg);color:var(--btn-c);font-size:14px;font-weight:600;line-height:1;text-decoration:none;white-space:nowrap;cursor:pointer"
    var FILL = "position:absolute;inset:0;"
    var RING = "linear-gradient(#000 0 0)"

    var CSS =
        ":host{display:grid;position:relative;box-sizing:border-box;min-width:0;perspective:900px;-webkit-tap-highlight-color:transparent;touch-action:manipulation;outline:none}" +
        ":host([hidden]){display:none}" +
        "*{box-sizing:border-box}" +
        ".root,.turn,.face{display:grid;grid-template:minmax(min-content,1fr)/minmax(0,1fr);min-width:0;position:relative}" +
        ".root{border-radius:var(--r);transform-style:preserve-3d;box-shadow:0 1px 2px var(--sh),0 8px 24px -12px var(--sh);transition:translate var(--t) var(--e),scale var(--t) var(--e),box-shadow var(--t) var(--e);user-select:none;-webkit-user-select:none}" +
        ".focus{outline:2px solid currentColor;outline-offset:4px}" +
        ".turn{transform-style:preserve-3d;z-index:1}" +
        ".face{border-radius:var(--r);overflow:hidden;isolation:isolate}" +
        ".built{background:var(--bg);box-shadow:inset 0 0 0 1px var(--bd)}" +
        // The built-in card
        ".card{display:flex;flex-direction:column;gap:var(--g);padding:var(--p);min-width:0}" +
        ".media{position:relative;flex:1 1 0;min-height:80px;border-radius:var(--ir);overflow:hidden;isolation:isolate}" +
        ".img{" + FILL + "background:radial-gradient(120% 90% at 20% 15%,#5B3FD1,transparent 55%),radial-gradient(90% 80% at 85% 90%,#00A6E0,transparent 60%),linear-gradient(160deg,#141A4A,#0B0D1C);transition:scale var(--t) var(--e)}" +
        "::slotted([slot=image]){position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;object-fit:cover;display:block;-webkit-user-drag:none}" +
        ".tag{position:absolute;top:12px;left:12px;display:flex}" +
        "::slotted([slot=tag]){padding:5px 10px;border-radius:999px;background:var(--tag-bg);color:var(--tag-c);font-size:12px;font-weight:500;line-height:1.2;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}" +
        "::slotted([slot=title]),::slotted([slot=back-title]),h3{margin:0!important;color:var(--title);font-size:20px;font-weight:600;line-height:1.2;letter-spacing:-.01em}" +
        "::slotted([slot=text]),::slotted([slot=back-text]),p{margin:0!important;color:var(--text);font-size:15px;line-height:1.5}" +
        "::slotted([slot=button]),::slotted([slot=back-button]){" + BUTTON + "}" +
        "::slotted([slot=button])::after,::slotted([slot=back-button])::after{content:'';flex:none;width:14px;height:14px;background:currentColor;-webkit-mask:" + ARROW + " center/contain no-repeat;mask:" + ARROW + " center/contain no-repeat}" +
        "::slotted(a:focus-visible){outline:2px solid var(--title)!important;outline-offset:-5px}" +
        ".more{display:grid;grid-template-rows:1fr;transition:grid-template-rows var(--t) var(--e),opacity var(--t)}" +
        ".clip{overflow:hidden;min-height:0}" +
        ".text{display:flex;flex-direction:column;gap:14px;padding-top:6px}" +
        ".root:not(.empty) .demo{display:none}" +
        "::slotted([slot=custom]),::slotted([slot=back]){min-width:0;min-height:0}" +
        // Tilt and spotlight: light inside the card
        ".light{" + FILL + "z-index:2;opacity:0;pointer-events:none;transition:opacity .3s}" +
        ".tilt .light{background:radial-gradient(circle at var(--x) var(--y),rgba(255,255,255,var(--shine)),transparent 55%);mix-blend-mode:overlay}" +
        ".spotlight .light{background:radial-gradient(var(--ss) circle at var(--x) var(--y),color-mix(in srgb,var(--sc) var(--sg),transparent),transparent 70%)}" +
        ".on .light,.on .ring{opacity:1}" +
        ".on .halo{opacity:.8}" +
        ".tilt.on:not(.still){scale:var(--ts)}" +
        // Spotlight and sweep: only the edge of this layer shows
        ".ring,.halo{display:none;opacity:0;pointer-events:none;overflow:hidden;transition:opacity .3s}" +
        ".ring{" + FILL + "z-index:3;border-radius:var(--r);padding:var(--rw);-webkit-mask:" + RING + " content-box," + RING + ";-webkit-mask-composite:xor;mask:" + RING + " content-box exclude," + RING + "}" +
        ".spotlight .ring,.sweep .ring,.sweep.glow .halo{display:block}" +
        ".spotlight .ring{background:radial-gradient(calc(var(--ss)*.8) circle at var(--x) var(--y),#fff,var(--sc) 18%,transparent 80%)}" +
        ".halo{position:absolute;inset:-4px;z-index:0;border-radius:calc(var(--r) + 4px);filter:blur(18px)}" +
        ".spin{display:none;position:absolute;left:50%;top:50%;width:250%;aspect-ratio:1;transform:translate(-50%,-50%);background:conic-gradient(transparent,var(--c1) 60deg,var(--c2) 130deg,var(--c3) 200deg,#fff 225deg,transparent 250deg);animation:spin var(--lap) linear infinite paused}" +
        ".sweep .spin{display:block}" +
        ".sweep.on:not(.still) .spin{animation-play-state:running}" +
        "@keyframes spin{to{transform:translate(-50%,-50%) rotate(360deg)}}" +
        // Lift
        ".lift.on{box-shadow:0 2px 4px var(--sh),0 calc(var(--ld) + 18px) calc(var(--ld)*2 + 40px) -14px var(--ls)}" +
        ".lift.on:not(.still){translate:0 calc(var(--ld)*-1)}" +
        ".lift.on:not(.still) .img{scale:var(--lz)}" +
        "@media (hover:hover){.lift:not(.on) .more{grid-template-rows:0fr;opacity:0}}" +
        // Flip
        ".back{display:none}" +
        ".front,.back{grid-area:1/1}" +
        ".flip .back{display:grid}" +
        ".flip .face{-webkit-backface-visibility:hidden;backface-visibility:hidden}" +
        ".flip .turn{transition:transform calc(var(--t)*1.4) var(--e)}" +
        ".flip .back{transform:rotateY(180deg)}" +
        ".flip.turned .turn{transform:rotateY(180deg)}" +
        ".flip.vertical .back,.flip.vertical.turned .turn{transform:rotateX(180deg)}" +
        ".flip.still .turn,.flip.still .back{transform:none!important}" +
        ".flip.still .back,.flip.still.turned .front{opacity:0}" +
        ".flip.still.turned .back{opacity:1}" +
        ".reverse{display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:calc(var(--p) + 8px);background:radial-gradient(120% 70% at 100% 0%,color-mix(in srgb,var(--c2) 35%,transparent),transparent 60%)}" +
        "::slotted([slot=back-button]){margin-top:6px!important}" +
        // Parallax: the image is a little larger, so its edges never show
        ".parallax:not(.still) .img{scale:1.12}" +
        ".still,.still *{transition:none!important}"

    var HTML =
        '<div class="root" part="card"><div class="halo" aria-hidden="true"><div class="spin"></div></div>' +
        '<div class="turn"><div class="face front"></div><div class="face back"></div></div>' +
        '<div class="ring" aria-hidden="true"><div class="spin"></div></div></div>'
    var FRONT =
        '<div class="card"><div class="media"><div class="img"><slot name="image"></slot></div><div class="tag"><slot name="tag"></slot></div></div>' +
        '<div><div class="title"><slot name="title"></slot><h3 class="demo">Card title</h3></div>' +
        '<div class="more"><div class="clip"><div class="text"><slot name="text"></slot><p class="demo">A short line that explains what this card is about.</p><slot name="button"></slot></div></div></div></div></div>'
    var BACK = '<div class="reverse"><slot name="back-title"></slot><slot name="back-text"></slot><slot name="back-button"></slot></div>'
    var LIGHT = '<div class="light" aria-hidden="true"></div>'

    // Layers of the parallax effect and how far each one drifts
    var LAYERS = [[".img", -1], [".tag", 0.7], [".title", 0.45], [".text", 0.25]]

    var clamp = function (v) {
        return Math.min(1, Math.max(0, v))
    }

    // Which part of the card a child is: worked out from its tag name.
    // data-tag = the small label, data-back = belongs on the back of a flip card,
    // data-card = your own design instead of the built-in card.
    function partOf(el) {
        var t = el.tagName
        var back = el.hasAttribute("data-back")
        if (el.hasAttribute("data-card")) return "custom"
        if (el.hasAttribute("data-tag")) return "tag"
        var part = ""
        if (/^H[1-6]$/.test(t)) part = "title"
        else if (t === "P") part = "text"
        else if (t === "A" || t === "BUTTON" || el.hasAttribute("data-button")) part = "button"
        if (back) return part ? "back-" + part : "back"
        return part || (/^(IMG|VIDEO)$/.test(t) ? "image" : "")
    }

    class CardHover extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        connectedCallback() {
            if (!this.box) {
                var root = this.attachShadow({ mode: "open" })
                root.innerHTML = "<style>" + CSS + "</style>" + HTML
                this.box = root.querySelector(".root")
                this.front = root.querySelector(".front")
                this.back = root.querySelector(".back")
                this.pos = { x: 0.5, y: 0.5, vx: 0, vy: 0, tx: 0.5, ty: 0.5 }
                this.tick = this.tick.bind(this)
                this.listen()
            }
            var self = this
            this.motion = window.matchMedia("(prefers-reduced-motion: reduce)")
            this.onMotion = function () {
                self.apply()
            }
            if (this.motion.addEventListener) this.motion.addEventListener("change", this.onMotion)
            // Children can arrive late (while the page is still loading) or change
            this.watch = new MutationObserver(function () {
                self.sort()
            })
            this.watch.observe(this, { childList: true })
            this.apply()
            this.sort()
        }

        disconnectedCallback() {
            if (this.motion.removeEventListener) this.motion.removeEventListener("change", this.onMotion)
            this.watch.disconnect()
            cancelAnimationFrame(this.raf)
            clearTimeout(this.timer)
            this.raf = 0
            this.leave()
        }

        attributeChangedCallback() {
            if (this.box && this.isConnected) this.apply()
        }

        // Puts every child in its place
        sort() {
            var custom = false
            var customBack = false
            for (var i = 0; i < this.children.length; i++) {
                var el = this.children[i]
                var part = partOf(el)
                if (!part) continue
                if (el.slot !== part) el.slot = part
                if (part === "custom") custom = true
                if (part === "back") customBack = true
            }
            var key = custom + "|" + customBack
            if (key !== this.key) {
                this.key = key
                this.custom = custom
                this.front.innerHTML = (custom ? '<slot name="custom"></slot>' : FRONT) + LIGHT
                this.front.classList.toggle("built", !custom)
                this.back.innerHTML = customBack ? '<slot name="back"></slot>' : BACK
                this.back.classList.toggle("built", !customBack)
                this.layers = null
            }
            this.box.classList.toggle("empty", !this.children.length)
            this.apply()
        }

        apply() {
            var c = {}
            var k
            for (k in NUM) {
                var v = parseFloat(this.getAttribute(k))
                c[k] = isNaN(v) ? NUM[k] : v
            }
            for (k in STR) c[k] = this.getAttribute(k) || STR[k]
            for (k in BOOL) {
                var b = this.getAttribute(k)
                c[k] = b === null ? BOOL[k] : b !== "false"
            }
            if (EFFECTS.indexOf(c.effect) < 0) c.effect = STR.effect
            if (c.ratio <= 0) c.ratio = NUM.ratio
            this.c = c
            this.still = !c.animate || this.motion.matches

            var s = this.box.style
            var set = {
                "--t": c.speed + "s",
                "--e": "cubic-bezier(.22,1,.36,1)",
                "--r": c.radius + "px",
                "--p": c.padding + "px",
                "--g": c.gap + "px",
                "--ir": c["image-radius"] + "px",
                "--bg": c.background,
                "--bd": c["border-color"],
                "--title": c["title-color"],
                "--text": c["text-color"],
                "--tag-bg": c["tag-background"],
                "--tag-c": c["tag-color"],
                "--btn-bg": c["button-background"],
                "--btn-c": c["button-color"],
                "--sh": c["shadow-color"],
                "--ls": c["lift-shadow-color"],
                "--ts": c["tilt-scale"],
                "--shine": c.shine / 100,
                "--sc": c["spotlight-color"],
                "--ss": c["spotlight-size"] + "px",
                "--sg": c["spotlight-glow"] + "%",
                "--rw": (c.effect === "sweep" ? c["sweep-width"] : c["spotlight-border"]) + "px",
                "--ld": c["lift-distance"] + "px",
                "--lz": c["lift-zoom"],
                "--c1": c["sweep-color-1"],
                "--c2": c["sweep-color-2"],
                "--c3": c["sweep-color-3"],
                "--lap": Math.max(0.4, c["sweep-lap"]) + "s",
            }
            for (k in set) s.setProperty(k, set[k])

            var list = this.box.classList
            EFFECTS.forEach(function (name) {
                list.toggle(name, name === c.effect)
            })
            list.toggle("still", this.still)
            list.toggle("glow", c["sweep-glow"])
            list.toggle("vertical", c["flip-direction"] === "vertical")

            var flip = c.effect === "flip"
            var moves = c.effect === "tilt" || c.effect === "parallax"
            // Lets the finger move the card sideways while the page still scrolls
            this.style.touchAction = moves ? "pan-y" : ""
            this.style.aspectRatio = this.custom ? "" : String(c.ratio)
            var link = this.link()
            this.style.cursor = link && c["link-card"] && !flip ? "pointer" : ""

            // Keyboard: a card with a link is reached through that link,
            // every other card can be focused itself
            var own = this.auto || (this.auto = { tab: !this.hasAttribute("tabindex"), role: !this.hasAttribute("role"), label: !this.hasAttribute("aria-label") })
            if (own.tab) {
                if (flip || !link) this.tabIndex = 0
                else this.removeAttribute("tabindex")
            }
            if (own.role) flip ? this.setAttribute("role", "group") : this.removeAttribute("role")
            if (own.label) {
                var h = this.querySelector("h1,h2,h3,h4,h5,h6")
                if (flip) this.setAttribute("aria-label", (h ? h.textContent.trim() : "Card") + ". Press Enter to flip.")
                else this.removeAttribute("aria-label")
            }
            this.flip(flip && this.turned)
            this.draw()
            this.run()
        }

        // The link on the front of the card
        link() {
            var all = this.querySelectorAll("a[href]")
            for (var i = 0; i < all.length; i++) if (!all[i].closest("[data-back]")) return all[i]
            return null
        }

        flip(on) {
            this.turned = !!on
            // The hidden side can't be clicked, focused or read aloud
            if (on && document.activeElement !== this && this.front.contains(this.slotOf(document.activeElement))) this.focus({ preventScroll: true })
            this.front.inert = this.turned
            this.back.inert = !this.turned
            this.box.classList.toggle("turned", this.turned)
        }

        slotOf(el) {
            while (el && el.parentNode !== this) el = el.parentNode
            return (el && el.assignedSlot) || null
        }

        on(v) {
            this.box.classList.toggle("on", v)
        }

        aim(x, y) {
            var p = this.pos
            p.tx = x
            p.ty = y
            // While it fades out, the light stays where the mouse left
            if (this.box.classList.contains("on")) {
                this.box.style.setProperty("--x", x * 100 + "%")
                this.box.style.setProperty("--y", y * 100 + "%")
            }
            this.run()
        }

        follow(e) {
            var r = this.getBoundingClientRect()
            if (r.width && r.height) this.aim(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height))
        }

        leave() {
            this.on(false)
            this.aim(0.5, 0.5)
        }

        // A soft spring moves the card toward the pointer, then the loop stops
        run() {
            var fx = this.c.effect
            if (this.raf || this.still || (fx !== "tilt" && fx !== "parallax")) return
            this.last = 0
            this.raf = requestAnimationFrame(this.tick)
        }

        tick(now) {
            var p = this.pos
            var left = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60
            this.last = now
            while (left > 0) {
                var dt = Math.min(left, 1 / 120)
                left -= dt
                p.vx += (300 * (p.tx - p.x) - 33 * p.vx) * dt
                p.vy += (300 * (p.ty - p.y) - 33 * p.vy) * dt
                p.x += p.vx * dt
                p.y += p.vy * dt
            }
            var rest = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + (Math.abs(p.vx) + Math.abs(p.vy)) / 60 < 0.0008
            if (rest) {
                p.x = p.tx
                p.y = p.ty
                p.vx = p.vy = 0
            }
            this.draw()
            this.raf = rest || !this.isConnected ? 0 : requestAnimationFrame(this.tick)
        }

        draw() {
            var c = this.c
            var fx = c.effect
            var x = this.pos.x - 0.5
            var y = this.pos.y - 0.5
            var angle = this.still ? 0 : fx === "tilt" ? c["tilt-angle"] : fx === "parallax" ? c["parallax-angle"] : 0
            this.box.style.transform = angle ? "rotateX(" + (-y * 2 * angle).toFixed(3) + "deg) rotateY(" + (x * 2 * angle).toFixed(3) + "deg)" : ""
            if (this.custom || !this.key) return
            var front = this.front
            if (!this.layers) {
                this.layers = LAYERS.map(function (l) {
                    return [front.querySelector(l[0]), l[1]]
                })
            }
            var depth = fx === "parallax" && !this.still ? c.depth : 0
            this.layers.forEach(function (l) {
                l[0].style.transform = depth ? "translate(" + (x * depth * l[1]).toFixed(2) + "px," + (y * depth * l[1]).toFixed(2) + "px)" : ""
            })
        }

        listen() {
            var self = this
            var touch = false
            var isFlip = function () {
                return self.c.effect === "flip"
            }
            var add = function (type, fn) {
                self.addEventListener(type, fn)
            }
            add("pointerenter", function (e) {
                touch = e.pointerType === "touch"
                if (touch) return
                self.on(true)
                self.follow(e)
                if (isFlip() && self.c["flip-trigger"] !== "click") self.flip(true)
            })
            add("pointermove", function (e) {
                if (e.pointerType !== "touch" || self.box.classList.contains("on")) self.follow(e)
            })
            add("pointerleave", function (e) {
                if (e.pointerType === "touch") return
                self.leave()
                if (isFlip() && self.c["flip-trigger"] !== "click") self.flip(false)
            })
            add("pointerdown", function (e) {
                touch = e.pointerType === "touch"
                if (!touch || isFlip()) return
                clearTimeout(self.timer)
                self.on(true)
                self.follow(e)
            })
            add("pointerup", function (e) {
                if (e.pointerType !== "touch" || isFlip()) return
                self.timer = setTimeout(function () {
                    self.leave()
                }, 250)
            })
            add("pointercancel", function (e) {
                if (e.pointerType === "touch" && !isFlip()) self.leave()
            })
            // Keyboard focus plays the effect too
            add("focusin", function (e) {
                var visible = true
                try {
                    visible = e.target.matches(":focus-visible")
                } catch (err) {}
                if (!visible) return
                self.box.classList.toggle("focus", e.target === self)
                self.on(true)
                self.aim(0.5, 0.5)
            })
            add("focusout", function (e) {
                self.box.classList.remove("focus")
                if (e.relatedTarget && self.contains(e.relatedTarget)) return
                if (self.matches(":hover") && !touch) return
                self.leave()
                if (isFlip()) self.flip(false)
            })
            add("keydown", function (e) {
                if (!isFlip() || e.target !== self || (e.key !== "Enter" && e.key !== " ")) return
                e.preventDefault()
                self.flip(!self.turned)
            })
            add("click", function (e) {
                if (e.defaultPrevented || (e.target !== self && e.target.closest("a,button,input,select,textarea,label"))) return
                if (isFlip()) {
                    if (touch || self.c["flip-trigger"] === "click") self.flip(!self.turned)
                    return
                }
                var link = self.c["link-card"] && self.link()
                // Keeps Ctrl, Cmd and Shift clicks working (open in a new tab or window)
                if (link) link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }))
            })
        }
    }

    customElements.define("card-hover", CardHover)
})()
