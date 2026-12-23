/*!
 * Card Toss — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A card stack that stays on screen while you scroll. Your photos and videos
 * sit in a fanned pile. The front card is tossed aside with a light spin, the
 * next one straightens and steps forward, and the pile fans out again behind
 * it. Scroll back up and the cards return.
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("card-toss")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "card-width": 720, // px on a 1440px screen; the cards grow and shrink with the screen
        "ratio": 1.33, // card shape, width divided by height (1 = square, below 1 = tall)
        "phone-ratio": 0, // card shape on screens below 810px (0 = same as ratio)
        "radius": 20, // px rounded corners
        "show": 6, // %, how much covered cards stick out
        "tilt": 4, // degrees covered cards lean
        "visible": 3, // how many covered cards you can see (1 – 5)
        "darken": 8, // %, how much darker each step back in the pile is
        "border-width": 1, // px, drawn inside the card (0 = no border)
        "shadow": 45, // %, strength of the shadow
        "spin": 14, // degrees a card turns as it is tossed
        "scroll-per-card": 90, // vh of scrolling for each card
        "hold": 20, // %, share of each scroll step where the card rests before the toss
        "smoothing": 65, // %, how softly the cards follow the scroll (0 = locked to the scroll)
        "spring": 20, // %, bounce of the pile as it steps forward
        "title-size": 120, // px, largest size of the big titles
        "title-weight": 600, // font weight of the big titles
    }
    var STR = {
        "direction": "alternate", // where cards are tossed: alternate, left or right
        "background": "#111113",
        "border-color": "rgba(255, 255, 255, 0.35)",
        "title-color": "#FFFFFF",
        "title-font": "inherit", // any font family, e.g. Inter
    }
    var BOOL = {
        "show-titles": false, // big titles beside the pile (above and below it on phones), from data-title
    }

    var IMG = "https://images.unsplash.com/photo-"
    var Q = "?w=1600&h=1200&fit=crop&q=80&auto=format"
    var DEFAULT_ITEMS = [
        { title: "Still Water", src: IMG + "1482192505345-5655af888cc4" + Q, alt: "Wooden boathouse on a calm mountain lake" },
        { title: "Dry Heat", src: IMG + "1473580044384-7ba9967e16a0" + Q, alt: "Rippled sand dunes under a low sun" },
        { title: "Above Cloud", src: IMG + "1506905925346-21bda4d32df4" + Q, alt: "Snowy peaks above a sea of clouds at dusk" },
        { title: "Low Tide", src: IMG + "1507525428034-b723cf961d3e" + Q, alt: "Turquoise waves on a pink beach at sunrise" },
        { title: "Deep Green", src: IMG + "1441974231531-c6227db76b6e" + Q, alt: "Path through a sunlit green forest" },
        { title: "Open Sea", src: IMG + "1518837695005-2083093ee35b" + Q, alt: "Dark blue sea under a pale sky" },
    ]

    var REST = 30 // vh the last card stays before the page scrolls on

    var CSS =
        ":host{display:block;position:relative;width:100%}" +
        ":host([hidden]){display:none}" +
        ".stage{position:sticky;top:0;width:100%;height:100vh;height:100svh;overflow:hidden;display:grid;place-items:center;isolation:isolate}" +
        ".pile{grid-area:1/1;display:grid}" +
        ".card{grid-area:1/1;position:relative;width:100%;will-change:transform}" +
        ".face{position:absolute;inset:0;overflow:hidden;background:#26262C}" +
        ".face img,.face video{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none}" +
        ".shade,.edge{position:absolute;inset:0;pointer-events:none}" +
        ".shade{background:#000;opacity:0}" +
        "a{position:absolute;inset:0;outline-offset:4px}" +
        ".titles{grid-area:1/1;display:flex;align-items:center;justify-content:center;width:100%;line-height:1.2;letter-spacing:-0.04em}" +
        ".half{display:grid;min-width:0;overflow:hidden;flex:1 1 0;justify-items:end}" +
        ".half+.half{justify-items:start}" +
        ".stacked{flex-direction:column}" +
        ".stacked .half{flex:none;justify-items:center}" +
        ".half span{grid-area:1/1;display:block;white-space:nowrap}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }
    var esc = function (s) {
        return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
    }

    // How far a card leans out at each step back in the pile. Neighbours lean
    // opposite ways, so the third card (same side as the first) goes further.
    var FAN = [0, 1, 1.15, 2, 2.15, 2.8]
    function fan(depth) {
        if (depth <= 0) return depth
        var i = Math.min(Math.floor(depth), FAN.length - 2)
        return FAN[i] + (FAN[i + 1] - FAN[i]) * Math.min(depth - i, 1)
    }
    // Moves the pile one step forward and lets it go slightly past, then settle
    function settle(t, amount) {
        var u = t - 1
        return 1 + (amount + 1) * u * u * u + amount * u * u
    }
    // Splits a title in two, so half sits on each side of the pile
    function halves(title) {
        var words = title.trim().split(/\s+/).filter(Boolean)
        var cut = Math.ceil(words.length / 2)
        return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")]
    }

    class CardToss extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        readConfig() {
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
            if (c.ratio <= 0) c.ratio = NUM.ratio
            if (c["phone-ratio"] <= 0) c["phone-ratio"] = c.ratio
            c.step = Math.max(c["scroll-per-card"], 20)
            this.c = c
        }

        // Every <img> or <video> inside the tag becomes a card, in order.
        // Wrap it in <a href="..."> to make the card a link. data-title = the big title.
        readItems() {
            var out = []
            var els = this.querySelectorAll("img, video")
            for (var i = 0; i < els.length; i++) {
                var el = els[i]
                var link = el.closest("a[href]")
                var item = {
                    title: el.getAttribute("data-title") || "",
                    alt: el.getAttribute("alt") || el.getAttribute("aria-label") || "",
                }
                if (link && this.contains(link)) {
                    item.href = link.getAttribute("href")
                    item.target = link.getAttribute("target") || ""
                    item.rel = link.getAttribute("rel") || (item.target === "_blank" ? "noopener" : "")
                }
                if (el.tagName === "VIDEO") {
                    var source = el.querySelector("source")
                    item.video = el.getAttribute("src") || (source && source.getAttribute("src"))
                    item.src = el.getAttribute("poster") || ""
                    if (!item.video) continue
                } else {
                    item.src = el.getAttribute("src") || el.getAttribute("data-src")
                    item.srcset = el.getAttribute("srcset") || ""
                    if (!item.src) continue
                }
                out.push(item)
            }
            return out.length ? out : DEFAULT_ITEMS
        }

        connectedCallback() {
            if (!this._root) {
                this.readConfig()
                if (!this.hasAttribute("role")) this.setAttribute("role", "region")
                if (!this.hasAttribute("aria-label")) this.setAttribute("aria-label", "Card gallery")
                this._root = this.attachShadow({ mode: "open" })
                this.items = this.readItems()
                this.raf = 0
                this.visible = false
                this._onScroll = this.onScroll.bind(this)
                this._tick = this.tick.bind(this)
                this.render()
            }
            var self = this
            try {
                this.mq = window.matchMedia("(prefers-reduced-motion: reduce)")
                this.reduce = this.mq.matches
                this._onMq = function () {
                    self.reduce = self.mq.matches
                    self.apply(self.cur)
                    self.updateVideos()
                }
                if (this.mq.addEventListener) this.mq.addEventListener("change", this._onMq)
            } catch (e) {
                this.reduce = false
            }
            window.addEventListener("scroll", this._onScroll, { passive: true })
            window.addEventListener("resize", this._onScroll)
            this.ro = new ResizeObserver(function () {
                self.sizeTitles()
            })
            this.watchSize()
            // Pause videos while off screen
            this.io = new IntersectionObserver(function (entries) {
                self.visible = entries[entries.length - 1].isIntersecting
                self.updateVideos()
            })
            this.io.observe(this)
            this.jump()
        }

        disconnectedCallback() {
            window.removeEventListener("scroll", this._onScroll)
            window.removeEventListener("resize", this._onScroll)
            if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener("change", this._onMq)
            if (this.ro) this.ro.disconnect()
            if (this.io) this.io.disconnect()
            if (this.raf) cancelAnimationFrame(this.raf)
            this.raf = 0
            this.visible = false
            this.updateVideos()
        }

        attributeChangedCallback() {
            if (!this._root) return
            this.readConfig()
            this.render()
            if (!this.isConnected || !this.ro) return
            this.watchSize()
            this.jump()
            this.updateVideos()
        }

        watchSize() {
            this.ro.disconnect()
            this.ro.observe(this)
            this.ro.observe(this.pile)
        }

        render() {
            var c = this.c
            var n = this.items.length
            var s = clamp(c.shadow, 0, 100) / 100
            var w = c["card-width"]
            var radius = "border-radius:" + c.radius + "px"
            this.style.height = "calc(100vh + " + ((n - 1) * c.step + (n > 1 ? REST : 0)) + "vh)"
            this.style.background = c.background
            // The cards fit both the width and the height of the screen
            var size = function (ratio) {
                return (
                    ".pile{width:min(clamp(" + w + "px," + ((w / 1440) * 100).toFixed(2) + "vw," + Math.round(w * 1.3) + "px),72%," + Math.round(68 * ratio) + "vh)}" +
                    ".card{aspect-ratio:" + ratio + "}"
                )
            }
            var cards = this.items
                .map(function (it, i) {
                    var label = it.title || it.alt || "Card " + (i + 1)
                    var media = it.video
                        ? '<video src="' + esc(it.video) + '"' + (it.src ? ' poster="' + esc(it.src) + '"' : "") + ' muted loop playsinline preload="' + (i < 2 ? "auto" : "metadata") + '" aria-label="' + esc(it.alt || label) + '"></video>'
                        : '<img src="' + esc(it.src) + '"' + (it.srcset ? ' srcset="' + esc(it.srcset) + '" sizes="(max-width: 809px) 72vw, 800px"' : "") + ' alt="' + esc(it.alt || it.title) + '" draggable="false" decoding="async">'
                    var link = it.href
                        ? '<a href="' + esc(it.href) + '"' + (it.target ? ' target="' + esc(it.target) + '"' : "") + (it.rel ? ' rel="' + esc(it.rel) + '"' : "") + ' aria-label="' + esc(label) + '" data-i="' + i + '" style="' + radius + '"></a>'
                        : ""
                    return (
                        '<div class="card" part="card" role="group" aria-label="' + esc(i + 1 + " of " + n + ": " + label) + '" style="z-index:' + (n - i) + ";" + radius +
                        ";box-shadow:0 2px 6px rgba(0,0,0," + (s * 0.6).toFixed(3) + "),0 18px 40px -12px rgba(0,0,0," + s + ')">' +
                        '<div class="face" style="' + radius + '">' + media + '<div class="shade"></div><div class="edge" style="' + radius +
                        (c["border-width"] > 0 ? ";box-shadow:inset 0 0 0 " + c["border-width"] + "px " + esc(c["border-color"]) : "") +
                        '"></div></div>' + link + "</div>"
                    )
                })
                .join("")
            var titles = ""
            if (c["show-titles"]) {
                var pairs = this.items.map(function (it) {
                    return halves(it.title)
                })
                this.longest = pairs.reduce(function (m, p) {
                    return Math.max(m, p[0].length, p[1].length)
                }, 1)
                titles =
                    '<div class="titles" part="titles" aria-hidden="true" style="color:' + esc(c["title-color"]) + ";font-family:" + esc(c["title-font"]) + ";font-weight:" + c["title-weight"] + '">' +
                    [0, 1]
                        .map(function (half) {
                            return '<div class="half">' + pairs.map(function (p) { return "<span>" + esc(p[half]) + "</span>" }).join("") + "</div>"
                        })
                        .join("") +
                    "</div>"
            }
            this._root.innerHTML =
                "<style>" + CSS + size(c.ratio) + "@media (max-width:809px){" + size(c["phone-ratio"]) + "}</style>" +
                '<div class="stage" part="stage">' + titles + '<div class="pile">' + cards + "</div></div>"

            var all = function (root, q) {
                return Array.prototype.slice.call(root.querySelectorAll(q))
            }
            this.pile = this._root.querySelector(".pile")
            this.cards = all(this._root, ".card")
            this.shades = all(this._root, ".shade")
            this.videos = this.cards.map(function (el) {
                var v = el.querySelector("video")
                if (v) v.muted = true
                return v
            })
            this.titleBox = this._root.querySelector(".titles")
            this.words = all(this._root, ".half").map(function (h) {
                return all(h, "span")
            })
            // Keyboard: moving focus to a card's link scrolls that card to the front
            var self = this
            all(this._root, "a").forEach(function (a) {
                a.addEventListener("focus", function () {
                    self.showCard(+a.getAttribute("data-i"))
                })
            })
            this.active = -1
            this.sizeTitles()
        }

        // Words sit left and right of the pile, or above and below when it is narrow
        sizeTitles() {
            if (!this.titleBox) return
            var stage = this.offsetWidth
            var w = this.pile.offsetWidth
            if (!stage || !w) return
            var side = (stage - w * 1.24) / 2 - 24
            var stacked = side < 170
            this.titleBox.classList.toggle("stacked", stacked)
            this.titleBox.style.gap = (stacked ? this.pile.offsetHeight + w * 0.2 : w * 1.24) + "px"
            this.titleBox.style.fontSize = Math.max(16, Math.min(this.c["title-size"], (stacked ? stage - 40 : side) / (this.longest * 0.6))) + "px"
        }

        showCard(i) {
            if (i === this.active) return
            var top = this.getBoundingClientRect().top + window.pageYOffset
            window.scrollTo({ top: top + (i * this.c.step * window.innerHeight) / 100, behavior: this.reduce ? "auto" : "smooth" })
        }

        // ---------- Scroll ----------
        // 0 when the section reaches the top, 1 when its end reaches the bottom of the screen
        readTarget() {
            var r = this.getBoundingClientRect()
            this.target = clamp(-r.top / Math.max(1, r.height - (window.innerHeight || 800)), 0, 1)
        }

        // Go straight to the right place, without animating (first load, changed settings)
        jump() {
            this.readTarget()
            this.cur = this.target
            this.speed = 0
            this.apply(this.cur)
        }

        onScroll() {
            this.readTarget()
            if (this.raf || this.target === this.cur) return
            this.last = 0
            this.raf = requestAnimationFrame(this._tick)
        }

        // A soft spring follows the scroll. Small fixed steps keep the feel the
        // same on 60 Hz and 120 Hz screens.
        tick(now) {
            this.raf = 0
            var sm = clamp(this.c.smoothing, 0, 100)
            if (this.reduce || sm <= 0) {
                this.cur = this.target
                this.speed = 0
            } else {
                var time = this.last ? Math.min((now - this.last) / 1000, 0.064) : 1 / 60
                this.last = now
                var steps = Math.max(1, Math.ceil(time * 240))
                var dt = time / steps
                for (var i = 0; i < steps; i++) {
                    this.speed += (((420 - sm * 3.4) * (this.target - this.cur) - 42 * this.speed) / 0.6) * dt
                    this.cur += this.speed * dt
                }
                if (Math.abs(this.target - this.cur) < 0.00005 && Math.abs(this.speed) < 0.0005) {
                    this.cur = this.target
                    this.speed = 0
                }
            }
            this.apply(this.cur)
            if (this.cur !== this.target) this.raf = requestAnimationFrame(this._tick)
        }

        apply(progress) {
            var c = this.c
            var n = this.cards.length
            var pos = n < 2 ? 0 : clamp((progress * ((n - 1) * c.step + REST)) / c.step, 0, n - 1)
            var front = Math.floor(pos)
            var hold = clamp(c.hold / 100, 0, 0.8)
            var t = clamp((pos - front - hold) / (1 - hold), 0, 1)
            var reduce = this.reduce
            // The pile waits a moment, so the tossed card is on its way out first
            var step = reduce ? (t > 0 ? 1 : 0) : settle(clamp((t - 0.22) / 0.78, 0, 1), (c.spring / 100) * 1.7)
            var visible = clamp(c.visible, 0, 5)
            var active = Math.round(pos)

            for (var i = 0; i < n; i++) {
                var lean = i % 2 ? 1 : -1
                var toss = i < front ? 1 : i === front ? t : 0
                var depth = i > front ? i - front - step : 0
                var opacity, move
                if (toss > 0 && !reduce) {
                    var side = c.direction === "left" ? -1 : c.direction === "right" ? 1 : lean
                    var x = side * toss * toss * (1.6 - 0.6 * toss)
                    // A small lift first, then the card drops as it glides off
                    var y = -14 * toss + 24 * toss * toss
                    var size = 1 + 0.025 * Math.sin(Math.PI * Math.min(toss * 1.4, 1))
                    move = "translate(calc(" + (x * 90).toFixed(3) + "% + " + (x * 50).toFixed(3) + "vw)," + y.toFixed(3) + "%) rotate(" + (side * c.spin * Math.pow(toss, 1.2)).toFixed(3) + "deg) scale(" + size.toFixed(4) + ")"
                    opacity = toss >= 1 ? 0 : 1
                } else {
                    var f = lean * fan(depth)
                    move = "translate(" + (f * c.show).toFixed(3) + "%,0) rotate(" + (f * c.tilt).toFixed(3) + "deg) scale(" + (1 - 0.018 * Math.max(depth, 0)).toFixed(4) + ")"
                    opacity = toss > 0 ? 1 - toss : clamp(visible + 1 - depth, 0, 1)
                }
                var el = this.cards[i].style
                el.transform = move
                el.opacity = opacity
                el.visibility = opacity <= 0 ? "hidden" : "visible"
                el.pointerEvents = i === active ? "auto" : "none"
                this.shades[i].style.opacity = clamp((Math.max(depth, 0) * c.darken) / 100, 0, 0.85)
            }

            // Big titles roll up as the next one rolls in
            var roll = t * t * (3 - 2 * t)
            for (var h = 0; h < this.words.length; h++) {
                for (var k = 0; k < n; k++) {
                    var off = k - front - roll
                    var word = this.words[h][k].style
                    word.transform = reduce ? "none" : "translateY(" + (clamp(off, -1, 1) * 105).toFixed(2) + "%)"
                    word.opacity = Math.abs(off) >= 1 ? 0 : reduce ? 1 - Math.abs(off) : 1
                }
            }

            if (active !== this.active) {
                this.active = active
                this.updateVideos()
            }
        }

        // ---------- Videos: only cards at or next to the front play ----------
        updateVideos() {
            for (var i = 0; i < this.videos.length; i++) {
                var v = this.videos[i]
                if (!v) continue
                if (this.visible && !this.reduce && Math.abs(i - this.active) <= 1) {
                    var pr = v.play()
                    // play() can be refused (e.g. power saving); the poster then stays
                    if (pr && pr.catch) pr.catch(function () {})
                } else if (!v.paused) {
                    v.pause()
                }
            }
        }
    }

    customElements.define("card-toss", CardToss)
})()
