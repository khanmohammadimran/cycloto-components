/*!
 * Image Mouse Trail — by Cycloto · https://cycloto.com
 * Version 1.1 · Dec 2026
 *
 * A purely decorative effect: photo cards pop in along the cursor's path,
 * then blur and fade away.
 * On phones and tablets (no hover) it plays by itself and follows the
 * finger, or it can be turned off. It never blocks clicks or scrolling:
 * put it over a hero section and everything underneath still works.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * Accessibility: the whole effect is hidden from screen readers
 * (aria-hidden, empty alt text) and carries no content. It switches off
 * when the visitor has "Reduce motion" turned on, and reacts if they change
 * it while the page is open. Set follow-pointer="false" to stop listening
 * to page-wide mouse and touch movement; the trail then plays by itself.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("image-mouse-trail")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "image-width": 110, // px card width
        "image-height": 130, // px card height
        "size-mix": 12, // %, random size difference between cards
        "spacing": 90, // px the cursor travels before the next card appears
        "max-images": 12, // most cards on screen at once
        "stay": 650, // ms a card stays before it fades
        "pop-in": 450, // ms pop-in animation
        "fade-out": 700, // ms fade-out animation
        "blur": 12, // px blur while fading out
        "exit-scale": 0.85, // size a card shrinks to while fading out
        "radius": 2, // px rounded corners
        "auto-speed": 260, // px per second for auto-play on touch screens
        "small-screens": 70, // %, card size when the trail is narrower than 810px
    }
    var STR = {
        "touch-mode": "auto", // phones and tablets: "auto" (auto-play + finger), "finger" or "off"
        "height": "500px", // any CSS height, e.g. "100%" when placed over a section
    }
    var BOOL = {
        "follow-pointer": true, // false = no page-wide mouse/touch tracking; the trail plays by itself instead
    }

    var SMALL_SCREEN = 810

    var U = function (id) {
        return "https://images.unsplash.com/photo-" + id + "?w=500&h=600&fit=crop&q=80&auto=format"
    }
    var DEFAULT_IMAGES = [
        "1503376780353-7e6692767b70", "1517649763962-0c623066013b", "1550684848-fac1c5b4e853",
        "1485965120184-e220f721d03e", "1511919884226-fd3cad34687c", "1534787238916-9ba6764efd4f",
        "1492144534655-ae79c964c9d7", "1494905998402-395d579af36f", "1558981806-ec527fa84c39",
        "1557672172-298e090bd0f1", "1618005182384-a83a8bd57fbe", "1544636331-e26879cd4d9b",
        "1614850523459-c2f4c699c52e",
    ].map(U)

    var CSS =
        ":host{display:block;position:relative;width:100%;pointer-events:none}" +
        ":host([hidden]){display:none}" +
        ".stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}" +
        ".card{position:absolute;overflow:hidden;pointer-events:none;background:#111;will-change:transform,opacity,filter;transform:scale(.2)}" +
        ".card img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none}"

    var HOVER_QUERY = "(hover: hover) and (pointer: fine)"
    var MOTION_QUERY = "(prefers-reduced-motion: reduce)"
    // Very old browsers have no matchMedia: assume a mouse and normal motion
    var HAS_MQ = typeof window.matchMedia === "function"

    function canHover() {
        return HAS_MQ ? window.matchMedia(HOVER_QUERY).matches : true
    }

    function reducedMotion() {
        return HAS_MQ ? window.matchMedia(MOTION_QUERY).matches : false
    }

    // ---------- The element ----------
    class ImageMouseTrail extends HTMLElement {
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
            this.c = c
        }

        // Every <img> inside the tag joins the trail, in order
        readImages() {
            var out = []
            var imgs = this.querySelectorAll("img")
            for (var i = 0; i < imgs.length; i++) {
                var src = imgs[i].getAttribute("src") || imgs[i].getAttribute("data-src")
                if (src) out.push(src)
            }
            return out.length ? out : DEFAULT_IMAGES
        }

        connectedCallback() {
            if (!this._root) {
                this.readConfig()
                this.setAttribute("aria-hidden", "true")
                this.setAttribute("role", "presentation")
                this._root = this.attachShadow({ mode: "open" })
                this._root.innerHTML = "<style>" + CSS + '</style><div class="stage" part="stage"></div>'
                this.stage = this._root.querySelector(".stage")
            }
            this.style.height = this.c.height
            var self = this
            // Restart when the device (a tablet with a mouse plugged in) or the
            // visitor's "Reduce motion" setting changes
            this._onDevice = function () {
                self.start()
            }
            this.mqs = HAS_MQ ? [window.matchMedia(HOVER_QUERY), window.matchMedia(MOTION_QUERY)] : []
            this.mqs.forEach(function (mq) {
                if (mq.addEventListener) mq.addEventListener("change", self._onDevice)
            })
            this.start()
        }

        disconnectedCallback() {
            this.stop()
            var self = this
            ;(this.mqs || []).forEach(function (mq) {
                if (mq.removeEventListener) mq.removeEventListener("change", self._onDevice)
            })
        }

        attributeChangedCallback() {
            if (!this._root) return
            this.readConfig()
            this.style.height = this.c.height
            this.start()
        }

        // Tear down listeners, timers and cards
        stop() {
            if (this.cleanups) this.cleanups.forEach(function (fn) { fn() })
            this.cleanups = []
            if (this.timers) this.timers.forEach(function (t) { clearTimeout(t) })
            this.timers = new Set()
            if (this.stage) this.stage.innerHTML = ""
            this.live = []
            this.exiting = new Set()
        }

        start() {
            this.stop()
            var c = this.c
            var self = this
            if (reducedMotion()) return
            // follow-pointer="false": never listen to the page, only auto-play
            var mode = !c["follow-pointer"]
                ? canHover() || c["touch-mode"] !== "off" ? "auto-only" : "off"
                : canHover() ? "mouse" : c["touch-mode"]
            if (mode === "off") return

            var list = this.readImages()
            list.forEach(function (src) {
                var pre = new Image()
                pre.src = src
            })

            var stage = this.stage
            var live = this.live
            var exiting = this.exiting
            var timers = this.timers
            var cleanups = this.cleanups
            var last = null
            var index = 0
            var z = 1
            var lastFinger = -Infinity

            // Smaller cards and tighter spacing on small screens
            var sizeFactor = function () {
                return self.clientWidth < SMALL_SCREEN ? c["small-screens"] / 100 : 1
            }

            var removeEl = function (el) {
                exiting.delete(el)
                var i = live.indexOf(el)
                if (i >= 0) live.splice(i, 1)
                if (el.parentNode) el.parentNode.removeChild(el)
            }

            var exit = function (el, duration) {
                if (exiting.has(el)) return
                exiting.add(el)
                var cs = getComputedStyle(el)
                var anim = el.animate(
                    [
                        { transform: cs.transform === "none" ? "scale(1)" : cs.transform, opacity: cs.opacity, filter: "blur(0px) brightness(1)" },
                        { transform: "scale(" + c["exit-scale"] + ")", opacity: 0, filter: "blur(" + c.blur + "px) brightness(0.55)" },
                    ],
                    { duration: duration, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" }
                )
                anim.onfinish = function () {
                    removeEl(el)
                }
            }

            var spawn = function (x, y) {
                var src = list[index % list.length]
                index++
                var v = (1 + ((Math.random() * 2 - 1) * c["size-mix"]) / 100) * sizeFactor()
                var w = Math.round(c["image-width"] * v)
                var h = Math.round(c["image-height"] * v)
                var el = document.createElement("div")
                el.className = "card"
                el.setAttribute("part", "card")
                var s = el.style
                s.left = x - w / 2 + "px"
                s.top = y - h / 2 + "px"
                s.width = w + "px"
                s.height = h + "px"
                s.zIndex = String(z++)
                s.borderRadius = c.radius + "px"
                var img = document.createElement("img")
                img.src = src
                img.alt = ""
                img.draggable = false
                el.appendChild(img)
                stage.appendChild(el)
                live.push(el)

                el.animate(
                    [
                        { transform: "scale(0.2)", opacity: 0.4 },
                        { transform: "scale(1)", opacity: 1 },
                    ],
                    { duration: c["pop-in"], easing: "cubic-bezier(0.22, 1.35, 0.36, 1)", fill: "forwards" }
                )

                var t = setTimeout(function () {
                    timers.delete(t)
                    exit(el, c["fade-out"])
                }, c["pop-in"] * 0.5 + c.stay)
                timers.add(t)

                var active = live.filter(function (n) {
                    return !exiting.has(n)
                })
                for (var i = 0; i < active.length - c["max-images"]; i++) exit(active[i], Math.min(300, c["fade-out"]))
            }

            // Shared by mouse, finger and auto-play: drop a card every "spacing" px
            var track = function (clientX, clientY) {
                var r = self.getBoundingClientRect()
                var x = clientX - r.left
                var y = clientY - r.top
                if (x < 0 || y < 0 || x > r.width || y > r.height) {
                    last = null
                    return
                }
                if (!last) {
                    last = { x: x, y: y }
                    return
                }
                var dx = x - last.x
                var dy = y - last.y
                if (Math.sqrt(dx * dx + dy * dy) >= c.spacing * sizeFactor()) {
                    spawn(x, y)
                    last = { x: x, y: y }
                }
            }

            if (mode === "mouse") {
                var onMove = function (e) {
                    if (e.pointerType === "touch") return
                    track(e.clientX, e.clientY)
                }
                window.addEventListener("pointermove", onMove, { passive: true })
                cleanups.push(function () {
                    window.removeEventListener("pointermove", onMove)
                })
            } else if (mode !== "auto-only") {
                // Finger: touchmove keeps firing while the page scrolls, so scrolling is never blocked
                var onTouchStart = function (e) {
                    last = null
                    lastFinger = performance.now()
                    var t = e.touches[0]
                    if (t) track(t.clientX, t.clientY)
                }
                var onTouchMove = function (e) {
                    lastFinger = performance.now()
                    var t = e.touches[0]
                    if (t) track(t.clientX, t.clientY)
                }
                window.addEventListener("touchstart", onTouchStart, { passive: true })
                window.addEventListener("touchmove", onTouchMove, { passive: true })
                cleanups.push(function () {
                    window.removeEventListener("touchstart", onTouchStart)
                    window.removeEventListener("touchmove", onTouchMove)
                })
            }

            if (mode === "auto" || mode === "auto-only") {
                // Auto-play: an invisible point wanders a looping path; pauses off screen and while a finger is active
                var visible = true
                var raf = 0
                var prev = performance.now()
                var theta = 0
                var wasAuto = false
                var io = typeof IntersectionObserver !== "undefined"
                    ? new IntersectionObserver(function (entries) {
                          visible = entries[0] ? entries[0].isIntersecting : true
                      })
                    : null
                if (io) io.observe(this)
                var loop = function (now) {
                    raf = requestAnimationFrame(loop)
                    var dt = Math.min(64, now - prev) / 1000
                    prev = now
                    if (!visible || document.hidden || now - lastFinger < 1800) {
                        wasAuto = false
                        return
                    }
                    var r = self.getBoundingClientRect()
                    if (r.width < 10 || r.height < 10) return
                    var rx = r.width * 0.34
                    var ry = r.height * 0.3
                    theta += (dt * c["auto-speed"] * sizeFactor()) / Math.max(rx, ry)
                    var x = r.left + r.width / 2 + rx * Math.sin(theta)
                    var y = r.top + r.height / 2 + ry * Math.sin(theta * 1.5 + 0.6)
                    if (!wasAuto) last = null
                    wasAuto = true
                    track(x, y)
                }
                raf = requestAnimationFrame(loop)
                cleanups.push(function () {
                    cancelAnimationFrame(raf)
                    if (io) io.disconnect()
                })
            }
        }
    }

    customElements.define("image-mouse-trail", ImageMouseTrail)
})()
