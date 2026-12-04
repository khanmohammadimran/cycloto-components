/*!
 * Blur Scroll Text — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A paragraph that comes into focus as you scroll. Each word or letter
 * starts blurred and clears in a soft wave, with one of five styles:
 * rise (Focus Rise), fold (Fold Up), wash (Colour Wash), zoom (Zoom Focus)
 * and bloom (Centre Bloom). The wave follows the scroll with a little
 * smoothing, or plays once when the text comes into view.
 * The text uses your page's font, size and colour, so style it like any
 * other paragraph. Works on any website. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("blur-scroll-text")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "blur": 10, // px blur at the start
        "start": 90, // %, starts when the top of the text reaches this point of the screen (100 = bottom)
        "end": 40, // %, fully sharp when the bottom of the text reaches this point (0 = top)
        "wave": 35, // %, how many pieces clear together: small = one by one, large = all at once
        "smoothing": 60, // %, how softly the wave glides after the scroll (0 = locked to the scroll)
        "duration": 1.6, // seconds, only for mode="once"
    }
    var STR = {
        "effect": "rise", // "rise", "fold", "wash", "zoom" or "bloom"
        "mode": "scroll", // "scroll" = follow the scroll, "once" = play when it comes into view
        "color": "currentColor", // text colour (defaults to the page's colour)
        "accent": "#4F7CFF", // the colour letters start from in "wash"
        "align": "", // "left", "center" or "right" (defaults to the page's alignment)
    }
    var BOOL = {
        "replay": false, // mode="once": play again every time it comes back into view
    }

    // Which pieces each effect moves: whole words or single letters
    var BY_LETTER = { rise: false, fold: true, wash: true, zoom: true, bloom: false }

    var CSS =
        ":host{display:block;position:relative}" +
        ":host([hidden]){display:none}" +
        ".line{display:block}" +
        ".word{display:inline-block;white-space:nowrap}" +
        ".p{display:inline-block;white-space:pre}" +
        ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }

    // Soft start and soft landing for every piece
    var smoother = function (t) {
        return t * t * t * (t * (t * 6 - 15) + 10)
    }

    var esc = function (s) {
        return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    }

    // The look of one piece at progress t (0 = hidden, 1 = sharp)
    function pieceStyle(effect, t, blurPx, side, color, accent) {
        var k = 1 - t
        var b = blurPx * k
        var s = { opacity: "1", filter: b > 0.05 ? "blur(" + b.toFixed(2) + "px)" : "none", transform: "none", color: "" }
        if (effect === "fold") {
            s.opacity = (0.1 + 0.9 * t).toFixed(3)
            s.transform = k > 0.001 ? "perspective(400px) rotateX(" + (78 * k).toFixed(2) + "deg)" : "none"
        } else if (effect === "wash") {
            s.opacity = (0.3 + 0.7 * t).toFixed(3)
            s.filter = b > 0.05 ? "blur(" + (b * 0.8).toFixed(2) + "px)" : "none"
            s.color = k > 0.001 ? "color-mix(in srgb, " + accent + " " + (k * 100).toFixed(1) + "%, " + color + ")" : ""
        } else if (effect === "zoom") {
            s.opacity = t.toFixed(3)
            s.transform = k > 0.001 ? "scale(" + (1 + 0.6 * k).toFixed(3) + ")" : "none"
        } else if (effect === "bloom") {
            s.opacity = (0.08 + 0.92 * t).toFixed(3)
            s.transform = k > 0.001 ? "translateX(" + (side * 0.6 * k).toFixed(3) + "em)" : "none"
        } else {
            s.opacity = (0.12 + 0.88 * t).toFixed(3)
            s.transform = k > 0.001 ? "translateY(" + (0.45 * k).toFixed(3) + "em)" : "none"
        }
        return s
    }

    // ---------- The element ----------
    class BlurScrollText extends HTMLElement {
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
            if (!BY_LETTER.hasOwnProperty(c.effect)) c.effect = "rise"
            this.c = c
        }

        // The text between the tags. A <br> starts a new line.
        readLines() {
            var tmp = document.createElement("div")
            tmp.innerHTML = this.innerHTML.replace(/<br\s*\/?>/gi, "\n")
            return (tmp.textContent || "")
                .trim()
                .split("\n")
                .map(function (line) {
                    return line.split(/\s+/).filter(function (w) {
                        return w.length > 0
                    })
                })
        }

        connectedCallback() {
            if (!this._root) {
                this.readConfig()
                this._root = this.attachShadow({ mode: "open" })
                this.shown = 0 // progress drawn right now, 0 – 1
                this.target = 0 // progress we are heading to
                this.raf = 0
                this.lastTime = 0
                try {
                    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
                } catch (e) {
                    this.reduce = false
                }
                this._onScroll = this.onScroll.bind(this)
                this._tick = this.tick.bind(this)
                this.render()
            }
            this.listen()
        }

        disconnectedCallback() {
            this.unlisten()
        }

        attributeChangedCallback(name) {
            if (!this._root) return
            this.readConfig()
            this.unlisten()
            if (name === "mode" || name === "effect") this.shown = this.target = this.c.mode === "once" ? 0 : this.shown
            this.render()
            this.listen()
        }

        listen() {
            var c = this.c, self = this
            if (this.reduce) return
            if (c.mode === "once") {
                this.io = new IntersectionObserver(function (entries) {
                    self.onView(entries[entries.length - 1].isIntersecting)
                }, { threshold: 0.35 })
                this.io.observe(this)
            } else {
                window.addEventListener("scroll", this._onScroll, { passive: true })
                window.addEventListener("resize", this._onScroll)
                this.onScroll()
            }
        }

        unlisten() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this.io) this.io.disconnect()
            this.io = null
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
            this.playing = false
        }

        // Build one span per word or letter
        render() {
            var c = this.c
            var byLetter = BY_LETTER[c.effect]
            var lines = this.readLines()
            var plain = lines.map(function (ws) { return ws.join(" ") }).join(" ")
            var html = ""
            lines.forEach(function (ws) {
                html += '<span class="line">'
                ws.forEach(function (w, wi) {
                    if (byLetter) {
                        html += '<span class="word">'
                        Array.from(w).forEach(function (ch) {
                            html += '<span class="p" part="piece">' + esc(ch) + "</span>"
                        })
                        html += "</span>"
                    } else {
                        html += '<span class="p" part="piece">' + esc(w) + "</span>"
                    }
                    if (wi < ws.length - 1) html += " "
                })
                if (!ws.length) html += " "
                html += "</span>"
            })
            var host = "color:" + c.color + (c.align ? ";text-align:" + c.align : "")
            this._root.innerHTML =
                "<style>" + CSS + ":host{" + host + "}</style>" +
                '<span class="sr">' + esc(plain) + "</span>" +
                '<span aria-hidden="true" style="display:block">' + html + "</span>"
            this.pieces = Array.prototype.slice.call(this._root.querySelectorAll(".p"))
            var origin = c.effect === "fold" ? "50% 100%" : "50% 50%"
            this.pieces.forEach(function (p) {
                p.style.transformOrigin = origin
            })
            this.last = []
            this.draw(this.reduce ? 1 : this.shown)
        }

        // Draw every piece for progress p. A wave runs through the pieces:
        // each one clears inside its own slice of the scroll.
        draw(p) {
            var c = this.c
            var pieces = this.pieces || []
            var total = Math.max(1, pieces.length)
            var mid = (total - 1) / 2
            var maxDist = Math.max(1, mid)
            var W = clamp(c.wave / 100, 0.04, 1)
            var blur = Math.max(0, c.blur)
            for (var i = 0; i < pieces.length; i++) {
                // Centre Bloom clears from the middle outwards; the others read left to right
                var o = c.effect === "bloom" ? Math.abs(i - mid) / maxDist : total > 1 ? i / (total - 1) : 0
                var t = smoother(clamp((p - o * (1 - W)) / W, 0, 1))
                var key = t.toFixed(3)
                if (this.last[i] === key) continue
                this.last[i] = key
                var side = i < mid ? -1 : i > mid ? 1 : 0
                var s = pieceStyle(c.effect, t, blur, side, c.color, c.accent)
                var st = pieces[i].style
                st.opacity = s.opacity
                st.filter = s.filter
                st.transform = s.transform
                st.color = s.color
            }
        }

        // 0 when the top of the text reaches the start line, 1 when its bottom reaches the end line
        measure() {
            var r = this.getBoundingClientRect()
            var vh = window.innerHeight || 800
            var a = (clamp(this.c.start, 0, 100) / 100) * vh
            var b = (clamp(this.c.end, 0, 100) / 100) * vh
            return clamp((a - r.top) / Math.max(1, a - b + r.height), 0, 1)
        }

        onScroll() {
            this.target = this.measure()
            if (!this.raf) this.raf = requestAnimationFrame(this._tick)
        }

        // The drawn progress eases towards the scroll position, so the wave glides
        tick(now) {
            this.raf = 0
            var dt = Math.min(64, now - (this.lastTime || now))
            this.lastTime = now
            var sm = clamp(this.c.smoothing, 0, 95) / 100
            var shown = sm <= 0.001 ? this.target : this.shown + (this.target - this.shown) * (1 - Math.pow(0.5 + 0.47 * sm, dt / 16.7))
            if (Math.abs(this.target - shown) < 0.0005) shown = this.target
            this.shown = shown
            this.draw(shown)
            if (shown !== this.target) this.raf = requestAnimationFrame(this._tick)
            else this.lastTime = 0
        }

        // Play-once mode
        onView(visible) {
            var self = this
            if (visible && !this.playing && this.shown < 1) {
                this.playing = true
                var t0 = 0
                var run = function (now) {
                    if (!t0) t0 = now
                    var p = clamp((now - t0) / (Math.max(0.2, self.c.duration) * 1000), 0, 1)
                    self.shown = self.target = p
                    self.draw(p)
                    if (p < 1) self.raf = requestAnimationFrame(run)
                    else {
                        self.raf = 0
                        self.playing = false
                    }
                }
                this.raf = requestAnimationFrame(run)
            } else if (!visible && this.c.replay) {
                if (this.raf) cancelAnimationFrame(this.raf)
                this.raf = 0
                this.playing = false
                this.shown = this.target = 0
                this.draw(0)
            }
        }
    }

    customElements.define("blur-scroll-text", BlurScrollText)
})()
