/*!
 * Zoom Lightbox — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A lightbox gallery for photos and videos. Click an image and it grows from
 * its spot on the page to full screen; close it and it shrinks back into
 * place. Pinch, scroll or double-tap to zoom and drag to look around; swipe
 * sideways to move and swipe down to close. Videos (file, YouTube or Vimeo)
 * play in the same gallery. Captions, a thumbnails strip, a counter and a
 * soft blurred backdrop. Arrow keys and Escape work too.
 * Two sources: "own" shows the images inside the tag as a grid; "page" opens
 * images already on your page (mark each card with data-lightbox-item).
 * Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer
 * or plain HTML. No libraries needed.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("zoom-lightbox")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "columns": 3, // grid columns on desktop and tablet (own source)
        "phone-columns": 2, // grid columns on phones, below 810px (own source)
        "gap": 12, // px space between the grid images (own source)
        "radius": 12, // px rounded corners of the grid images (own source)
        "speed": 0.55, // seconds the open and close animation takes
        "open-radius": 8, // px rounded corners of the open image
        "max-zoom": 3, // how far the open image can zoom in (1.5 to 5)
        "darkness": 92, // %, how dark the backdrop is
        "font-size": 14, // px size of the counter and captions
    }
    var STR = {
        "source": "own", // own (the images inside the tag) or page (images already on the page)
        "items": "[data-lightbox-item]", // page source: which cards on the page open in the lightbox
        "caption": "[data-lightbox-caption]", // page source: the text inside each card used as its caption
        "ratio": "4 / 3", // shape of the grid images, e.g. 1 / 1, 3 / 2, 16 / 9, or auto (own source)
        "opening": "grow", // grow (from its spot) or fade
        "backdrop": "blur", // blur (blurred copy of the open image) or color
        "backdrop-color": "#000000",
        "button-color": "rgba(38, 38, 44, 0.72)", // background of the round buttons, counter and thumbnails
        "icon-color": "#FFFFFF",
        "text-color": "#FFFFFF", // counter and caption text
        "font": "inherit", // any font family, e.g. Inter
    }
    var BOOL = {
        "zoom": true, // pinch, scroll or double-tap the open image to zoom in
        "counter": true, // show "2 / 6" at the top
        "arrows": true, // previous and next buttons
        "thumbnails": true, // strip of small previews at the bottom
        "captions": true, // show captions under the open image
        "loop": true, // after the last image, start again from the first
    }

    var IMG = "https://framerusercontent.com/images/"
    var DEFAULT_ITEMS = [
        { src: IMG + "iy4MEgcbMMzbcyXMIfS3SscHE.png", alt: "Rainbow ribbon light sculpture in a grey gallery", caption: "Ribbon of light" },
        { src: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake", caption: "Still water" },
        { src: IMG + "i3c0zjA3mltUEhHUQVnAk9jPiOE.png", alt: "Silhouette standing in a portal of blue light", caption: "Blue portal" },
        { src: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur", caption: "City rush" },
        { video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", alt: "Slowly moving waves of orange, pink and teal", caption: "Colour waves (video)" },
        { src: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background", caption: "In motion" },
    ]

    var PHONE = 810

    var GRID_CSS =
        ":host{display:block;width:100%}" +
        ":host([hidden]),:host([source=page]){display:none}" +
        ".grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:var(--gap)}" +
        "@media (max-width:809px){.grid{grid-template-columns:repeat(var(--pcols),minmax(0,1fr))}}" +
        ".tile{position:relative;display:block;width:100%;aspect-ratio:var(--ratio);padding:0;margin:0;border:0;background:#000;border-radius:var(--r);overflow:hidden;cursor:zoom-in;-webkit-tap-highlight-color:transparent}" +
        ".tile:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
        ".tile img,.tile video{display:block;width:100%;height:100%;object-fit:cover;max-width:none;user-select:none;-webkit-user-drag:none}" +
        ".auto .tile{aspect-ratio:auto}.auto .tile img{height:auto}.auto .tile.vid{aspect-ratio:16/9}" +
        BADGE_CSS()

    function BADGE_CSS() {
        return (
            ".badge{position:absolute;left:50%;top:50%;border-radius:50%;background:var(--btn);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;pointer-events:none;transform:translate(-50%,-50%)}" +
            ".badge svg{display:block;margin-left:4%}"
        )
    }

    var OV_CSS =
        ".ov{position:fixed;inset:0;z-index:2147483000;font-size:var(--fs);line-height:1.4;font-family:var(--font);color:var(--text);-webkit-tap-highlight-color:transparent}" +
        ".bg,.dim,.chrome,.stage{position:absolute;inset:0}" +
        ".bg{overflow:hidden;pointer-events:none;background:var(--bd)}" +
        ".bg img{position:absolute;left:-10%;top:-10%;width:120%;height:120%;object-fit:cover;max-width:none;filter:blur(48px) saturate(1.3)}" +
        ".dim{background:var(--bd);pointer-events:none}" +
        ".fly{position:absolute;left:0;top:0;overflow:hidden;pointer-events:none;transform-origin:50% 50%}" +
        ".stage{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}" +
        ".slide{position:absolute;pointer-events:none}" +
        ".inner{position:absolute;inset:0;overflow:hidden;pointer-events:auto;transform-origin:50% 50%}" +
        ".fill{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;max-width:none;border:0;user-select:none;-webkit-user-drag:none}" +
        ".chrome{pointer-events:none}" +
        ".top{position:absolute;top:0;left:0;right:0;height:76px;padding:0 24px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between}" +
        ".phone .top{height:64px;padding:0 12px}" +
        ".glass{background:var(--btn);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}" +
        ".counter{height:32px;padding:0 14px;box-sizing:border-box;display:flex;align-items:center;border-radius:999px;line-height:1;font-variant-numeric:tabular-nums}" +
        ".btn{width:44px;height:44px;border-radius:50%;border:0;padding:0;margin:0;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;transition:opacity .2s ease}" +
        ".btn:disabled{opacity:.35;cursor:default}" +
        ".btn:focus-visible,.th:focus-visible{outline:2px solid var(--icon);outline-offset:2px}" +
        ".btn svg{display:block}" +
        ".cap{position:absolute;left:16px;right:16px;height:44px;display:flex;align-items:center;justify-content:center}" +
        ".cap p{margin:0;max-width:720px;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
        ".stripwrap{position:absolute;left:16px;right:16px;bottom:20px;height:48px;display:flex;justify-content:center}" +
        ".strip{display:flex;gap:8px;max-width:100%;padding:2px;box-sizing:border-box;overflow-x:auto;scrollbar-width:none;pointer-events:auto;touch-action:pan-x}" +
        ".strip::-webkit-scrollbar{display:none}" +
        ".th{position:relative;flex:0 0 auto;width:60px;height:44px;padding:0;margin:0;border:0;border-radius:6px;overflow:hidden;background:var(--btn);cursor:pointer;opacity:.45;transition:opacity .2s ease,box-shadow .2s ease}" +
        ".phone .th{width:48px}" +
        ".th[aria-current]{opacity:1;box-shadow:0 0 0 2px var(--icon)}" +
        ".arrows .btn{position:absolute;top:50%;margin-top:-22px}" +
        ".arrows .prev{left:32px}.arrows .next{right:32px}" +
        ".phone .arrows{position:absolute;left:0;right:0;bottom:22px;display:flex;justify-content:center;gap:12px}" +
        ".phone .arrows .btn{position:static;margin:0}" +
        ".phone.thumbs .arrows{display:none}" +
        BADGE_CSS()

    var ICON = {
        close: "M6 6l12 12M18 6L6 18",
        prev: "M15 5l-7 7 7 7",
        next: "M9 5l7 7-7 7",
    }
    var icon = function (d) {
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="' + d + '" stroke="var(--icon)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
    var badge = function (size) {
        var s = size * 0.4
        return (
            '<span class="badge" aria-hidden="true" style="width:' + size + "px;height:" + size + 'px">' +
            '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="var(--icon)"/></svg></span>'
        )
    }

    var esc = function (s) {
        return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
    }
    var clamp = function (v, a, b) {
        return Math.min(Math.max(v, a), b)
    }
    var reduced = function () {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    }
    var viewport = function () {
        var d = document.documentElement
        return { w: d.clientWidth || window.innerWidth, h: d.clientHeight || window.innerHeight }
    }

    // CSS-style cubic-bezier easing for the JavaScript animations
    function bezier(x1, y1, x2, y2) {
        var at = function (t, a, b) {
            return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t
        }
        return function (x) {
            if (x <= 0) return 0
            if (x >= 1) return 1
            var lo = 0, hi = 1, t = x
            for (var i = 0; i < 22; i++) {
                t = (lo + hi) / 2
                if (at(t, x1, x2) < x) lo = t
                else hi = t
            }
            return at(t, y1, y2)
        }
    }
    var EASE = bezier(0.32, 0.72, 0, 1)
    var EASE_IN = bezier(0.4, 0, 1, 1)

    // Runs step(progress 0..1) every frame for `dur` seconds, then done().
    function tween(dur, ease, step, done) {
        if (dur <= 0) {
            step(1)
            if (done) done()
            return { stop: function () {} }
        }
        var start = null, raf = 0, stopped = false
        var f = function (now) {
            if (stopped) return
            if (start === null) start = now
            var p = Math.min(1, (now - start) / (dur * 1000))
            step(ease(p))
            if (p < 1) raf = requestAnimationFrame(f)
            else if (done) done()
        }
        raf = requestAnimationFrame(f)
        return {
            stop: function () {
                stopped = true
                cancelAnimationFrame(raf)
            },
        }
    }

    // A springy settle from the current value to `to` (used when a drag is let go).
    function spring(get, set, to) {
        if (reduced()) {
            set(to)
            return { stop: function () {} }
        }
        var x = get(), v = 0, last = null, raf = 0, stopped = false
        var f = function (now) {
            if (stopped) return
            var dt = last === null ? 1 / 60 : Math.min(0.064, (now - last) / 1000)
            last = now
            var n = Math.ceil(dt / 0.004), h = dt / n
            for (var i = 0; i < n; i++) {
                v += (-420 * (x - to) - 42 * v) * h
                x += v * h
            }
            if (Math.abs(x - to) < 0.002 && Math.abs(v) < 0.02) {
                set(to)
                return
            }
            set(x)
            raf = requestAnimationFrame(f)
        }
        raf = requestAnimationFrame(f)
        return {
            stop: function () {
                stopped = true
                cancelAnimationFrame(raf)
            },
        }
    }

    // What kind of video an item has: a file, or a YouTube / Vimeo player.
    function videoOf(it) {
        if (it.video) return { kind: "file", src: it.video }
        var u = (it.link || "").trim()
        if (!u) return null
        var yt = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/)
        if (yt) {
            return {
                kind: "embed",
                src: "https://www.youtube-nocookie.com/embed/" + yt[1] + "?autoplay=1&rel=0&modestbranding=1&playsinline=1",
                thumb: "https://i.ytimg.com/vi/" + yt[1] + "/hqdefault.jpg",
                aspect: /shorts\//.test(u) ? 9 / 16 : 16 / 9,
            }
        }
        var vm = u.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([A-Za-z0-9]+))?/)
        if (vm) {
            var h = vm[2] || (u.match(/[?&]h=([A-Za-z0-9]+)/) || [])[1]
            return {
                kind: "embed",
                src: "https://player.vimeo.com/video/" + vm[1] + "?autoplay=1&title=0&byline=0&portrait=0&dnt=1" + (h ? "&h=" + h : ""),
                aspect: 16 / 9,
            }
        }
        return { kind: "file", src: u }
    }
    var posterOf = function (it) {
        return it.src || (it.v && it.v.thumb) || ""
    }

    // The biggest box with the image's shape that fits on screen, leaving room
    // for the buttons, captions and thumbnails.
    function fitRect(aspect, vw, vh, bottom) {
        var phone = vw < PHONE
        var side = phone ? 16 : 104
        var top = phone ? 64 : 76
        var maxW = Math.max(vw - side * 2, 40)
        var maxH = Math.max(vh - top - bottom, 40)
        var w = maxW, h = w / aspect
        if (h > maxH) {
            h = maxH
            w = h * aspect
        }
        return { x: (vw - w) / 2, y: top + (maxH - h) / 2, w: w, h: h }
    }

    // Rounded corners of an image on the page (or the frame around it).
    function radiusOf(media, stop) {
        var node = media
        while (node && node.nodeType === 1) {
            var r = parseFloat(getComputedStyle(node).borderTopLeftRadius)
            if (r > 0) return r
            if (node === stop) break
            node = node.parentElement
        }
        return 0
    }

    var mk = function (tag, cls, attrs) {
        var el = document.createElement(tag)
        if (cls) el.className = cls
        if (attrs) for (var k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k])
        return el
    }

    // ---------- The element ----------
    class ZoomLightbox extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this.items = []
            this.idx = null
            this.phase = "closed"
            this.aspects = {}
            this.low = {}
            this.running = []
            this.gAnims = []
            this.pts = new Map()
            this.g = { mode: "none" }
            this.lastTap = { t: 0, x: 0, y: 0 }
            this.shown = 0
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
                c[k] = v == null ? BOOL[k] : v !== "false"
            }
            c.page = c.source === "page"
            c["max-zoom"] = clamp(c["max-zoom"], 1.5, 5)
            this.c = c
        }

        connectedCallback() {
            this.readConfig()
            this.setup()
            this.ready = true
        }

        disconnectedCallback() {
            this.teardown()
        }

        attributeChangedCallback() {
            if (!this.ready || !this.isConnected) return
            var self = this
            clearTimeout(this.restart)
            this.restart = setTimeout(function () {
                self.teardown()
                self.readConfig()
                self.setup()
            }, 0)
        }

        setup() {
            var self = this
            if (this.c.page) {
                this.shadowRoot.innerHTML = ""
                this.watchPage()
                return
            }
            this.items = this.readOwn()
            this.renderGrid()
            // Re-draw the grid when images inside the tag change.
            this.mo = new MutationObserver(function () {
                if (self.phase !== "closed") return
                clearTimeout(self.redraw)
                self.redraw = setTimeout(function () {
                    self.items = self.readOwn()
                    self.renderGrid()
                }, 50)
            })
            this.mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "poster", "alt", "data-caption", "data-video", "data-full"] })
        }

        teardown() {
            this.closeNow()
            if (this.mo) this.mo.disconnect()
            this.mo = null
            if (this.unwatch) this.unwatch()
            this.unwatch = null
            this.shadowRoot.innerHTML = ""
        }

        // Every <img> or <video> inside the tag is one item, in order.
        // data-caption = its caption, data-video = a video link (YouTube, Vimeo
        // or .mp4) with the image as its cover, data-full = a bigger image to
        // show when it is open.
        readOwn() {
            var out = []
            var els = this.querySelectorAll("img, video")
            for (var i = 0; i < els.length; i++) {
                var it = this.itemFrom(els[i], els[i])
                if (it) out.push(it)
            }
            if (!out.length) {
                out = DEFAULT_ITEMS.map(function (d) {
                    var it = { src: d.src || "", alt: d.alt, caption: d.caption, video: d.video || "" }
                    it.v = videoOf(it)
                    return it
                })
            }
            return out
        }

        itemFrom(media, holder) {
            var get = function (a) {
                return media.getAttribute(a) || (holder !== media ? holder.getAttribute(a) : null) || ""
            }
            var it = { caption: get("data-caption"), alt: media.getAttribute("alt") || media.getAttribute("aria-label") || "", link: get("data-video"), full: get("data-full") }
            if (media.tagName === "VIDEO") {
                var source = media.querySelector("source")
                it.video = media.currentSrc || media.getAttribute("src") || (source && source.getAttribute("src")) || ""
                it.src = media.getAttribute("poster") || ""
                if (!it.video) return null
            } else {
                it.src = media.currentSrc || media.getAttribute("src") || media.getAttribute("data-src") || ""
                it.srcset = media.getAttribute("srcset") || ""
                if (!it.src && !it.link) return null
            }
            it.v = videoOf(it)
            return it
        }

        renderGrid() {
            var c = this.c, self = this
            var auto = c.ratio === "auto"
            var html = ""
            this.items.forEach(function (it, i) {
                var poster = posterOf(it)
                var label = (it.v ? "Play video " : "Open image ") + (i + 1) + (it.alt || it.caption ? ": " + (it.alt || it.caption) : "")
                html +=
                    '<button type="button" class="tile' + (it.v && !it.src ? " vid" : "") + '" aria-haspopup="dialog" aria-label="' + esc(label) + '" data-i="' + i + '">' +
                    (poster
                        ? '<img src="' + esc(poster) + '"' + (it.srcset && it.src ? ' srcset="' + esc(it.srcset) + '"' : "") + ' alt="' + esc(it.alt || it.caption) + '" draggable="false"' + (i < c.columns * 2 ? "" : ' loading="lazy"') + ">"
                        : it.v && it.v.kind === "file"
                        ? '<video src="' + esc(it.v.src) + '#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>'
                        : "") +
                    (it.v ? badge(52) : "") +
                    "</button>"
            })
            this.shadowRoot.innerHTML = "<style>" + GRID_CSS + '</style><div class="grid' + (auto ? " auto" : "") + '">' + html + "</div>"
            var grid = this.shadowRoot.querySelector(".grid")
            grid.style.setProperty("--cols", Math.max(1, Math.round(c.columns)))
            grid.style.setProperty("--pcols", Math.max(1, Math.round(c["phone-columns"])))
            grid.style.setProperty("--gap", c.gap + "px")
            grid.style.setProperty("--r", c.radius + "px")
            grid.style.setProperty("--ratio", auto ? "auto" : c.ratio)
            grid.style.setProperty("--btn", c["button-color"])
            grid.style.setProperty("--icon", c["icon-color"])
            this.tiles = Array.prototype.slice.call(grid.querySelectorAll(".tile"))
            this.tiles.forEach(function (b, i) {
                b.addEventListener("click", function () {
                    self.openAt(i)
                })
                var im = b.querySelector("img")
                if (im && !self.items[i].v) {
                    var save = function () {
                        if (im.naturalWidth) self.onAspect(i, im.naturalWidth / im.naturalHeight)
                    }
                    if (im.complete) save()
                    else im.addEventListener("load", save)
                }
                var vd = b.querySelector("video")
                if (vd)
                    vd.addEventListener("loadedmetadata", function () {
                        if (vd.videoWidth) self.onAspect(i, vd.videoWidth / vd.videoHeight)
                    })
            })
        }

        // ---------- Page source: cards already on the page ----------
        watchPage() {
            var self = this, c = this.c, raf = 0, key = ""
            var marked = []
            this.pageEls = []
            var run = function () {
                raf = 0
                var found = []
                try {
                    found = Array.prototype.slice.call(document.querySelectorAll(c.items))
                } catch (e) {}
                var tops = found.filter(function (el) {
                    return !found.some(function (o) {
                        return o !== el && o.contains(el)
                    })
                })
                var els = [], items = []
                tops.forEach(function (el) {
                    if (self.overlayHost && self.overlayHost.contains(el)) return
                    var media = el.matches("img, video") ? el : el.querySelector("img, video")
                    if (!media) return
                    var it = self.itemFrom(media, el)
                    if (!it) return
                    var capEl = null
                    try {
                        capEl = c.caption ? el.querySelector(c.caption) : null
                    } catch (e) {}
                    if (capEl) it.caption = (capEl.textContent || "").trim()
                    els.push({ el: el, media: media })
                    items.push(it)
                    if (el.getAttribute("data-zl-on")) return
                    el.setAttribute("data-zl-on", "1")
                    marked.push(el)
                    if (!el.matches("a, button") && !el.closest("a, button") && !el.hasAttribute("tabindex")) {
                        el.setAttribute("tabindex", "0")
                        el.setAttribute("role", "button")
                        el.setAttribute("data-zl-tab", "1")
                    }
                    el.setAttribute("aria-haspopup", "dialog")
                    el.style.cursor = "zoom-in"
                })
                self.pageEls = els
                var k = JSON.stringify(items.map(function (x) {
                    return [x.src, x.video, x.link, x.caption]
                }))
                if (k !== key && self.phase === "closed") {
                    key = k
                    self.items = items
                    self.aspects = {}
                    self.low = {}
                } else if (self.phase === "closed") self.items = items
            }
            var indexOf = function (node) {
                for (var i = 0; i < self.pageEls.length; i++) if (self.pageEls[i].el.contains(node)) return i
                return -1
            }
            // Capture phase, so a card that is also a link opens the lightbox
            // instead of going to its page (Ctrl/Cmd-click still opens the link).
            var onClick = function (e) {
                if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                var i = indexOf(e.target)
                if (i < 0) return
                e.preventDefault()
                e.stopPropagation()
                self.openAt(i)
            }
            var onKey = function (e) {
                if (e.key !== "Enter" && e.key !== " ") return
                for (var i = 0; i < self.pageEls.length; i++) {
                    if (self.pageEls[i].el === e.target) {
                        e.preventDefault()
                        e.stopPropagation()
                        self.openAt(i)
                        return
                    }
                }
            }
            run()
            var mo = new MutationObserver(function () {
                if (!raf) raf = requestAnimationFrame(run)
            })
            mo.observe(document.body, { childList: true, subtree: true })
            document.addEventListener("click", onClick, true)
            document.addEventListener("keydown", onKey, true)
            this.unwatch = function () {
                mo.disconnect()
                if (raf) cancelAnimationFrame(raf)
                document.removeEventListener("click", onClick, true)
                document.removeEventListener("keydown", onKey, true)
                marked.forEach(function (el) {
                    el.removeAttribute("data-zl-on")
                    if (el.getAttribute("data-zl-tab")) {
                        el.removeAttribute("tabindex")
                        el.removeAttribute("role")
                        el.removeAttribute("data-zl-tab")
                    }
                    el.removeAttribute("aria-haspopup")
                    el.style.cursor = ""
                })
                self.pageEls = []
            }
        }

        // ---------- Helpers ----------
        anchorOf(i) {
            if (this.c.page) return this.pageEls[i] ? this.pageEls[i].media : null
            return this.tiles ? this.tiles[i] : null
        }
        imgOf(a) {
            return a ? (a.tagName === "IMG" ? a : a.querySelector("img")) : null
        }
        startRadius(i) {
            if (!this.c.page) return this.c.radius
            var p = this.pageEls[i]
            return p ? radiusOf(p.media, p.el) : 0
        }
        thumbsOn() {
            return this.c.thumbnails && this.items.length > 1
        }
        hasCaptions() {
            return (
                this.c.captions &&
                this.items.some(function (it) {
                    return it.caption && it.caption.trim()
                })
            )
        }
        layout(vw) {
            var phone = vw < PHONE
            var n = this.items.length
            var row = this.thumbsOn() ? (phone ? 68 : 72) : phone && this.c.arrows && n > 1 ? 68 : 0
            var cap = this.hasCaptions() ? 44 : 0
            return { phone: phone, row: row, cap: cap, bottom: Math.max(phone ? 24 : 76, row + cap + 20) }
        }
        aspectFor(i) {
            var it = this.items[i]
            if (it.v) {
                if (it.v.aspect) return it.v.aspect
                if (this.aspects[i]) return this.aspects[i]
                var a = this.anchorOf(i)
                var vd = a ? (a.tagName === "VIDEO" ? a : a.querySelector("video")) : null
                return vd && vd.videoWidth ? vd.videoWidth / vd.videoHeight : 16 / 9
            }
            if (this.aspects[i]) return this.aspects[i]
            var im = this.imgOf(this.anchorOf(i))
            if (im && im.naturalWidth) return im.naturalWidth / im.naturalHeight
            return 1.5
        }
        rectFor(i) {
            return fitRect(this.aspectFor(i), this.vp.w, this.vp.h, this.layout(this.vp.w).bottom)
        }
        onAspect(i, a) {
            if (!a || Math.abs((this.aspects[i] || 0) - a) < 0.001) return
            this.aspects[i] = a
            if (this.phase === "open" && this.idx === i) this.relayout()
        }
        speed() {
            return reduced() ? 0 : Math.max(this.c.speed, 0.1)
        }
        grows() {
            return this.c.opening !== "fade" && !reduced()
        }
        dim() {
            return (clamp(this.c.darkness, 0, 100) / 100) * (this.c.backdrop === "blur" ? 0.7 : 1)
        }
        canGo(d) {
            if (this.idx === null) return false
            var n = this.items.length
            if (this.c.loop) return n > 1
            var k = this.idx + d
            return k >= 0 && k < n
        }
        canZoom() {
            return this.c.zoom && this.idx !== null && !this.items[this.idx].v
        }
        stopRunning() {
            this.running.forEach(function (a) {
                a.stop()
            })
            this.running = []
        }
        stopGestures() {
            this.gAnims.forEach(function (a) {
                a.stop()
            })
            this.gAnims = []
        }
        setShown(v) {
            this.shown = v
            if (!this.ov) return
            this.ovBg.style.opacity = v
            this.ovDim.style.opacity = v * this.dim()
            this.ovChrome.style.opacity = v
        }

        // ---------- The overlay (lives at the end of <body>, so nothing clips it) ----------
        buildOverlay() {
            var self = this, c = this.c
            var host = mk("div", null, { "data-zoom-lightbox": "" })
            var root = host.attachShadow({ mode: "open" })
            root.innerHTML =
                "<style>" + OV_CSS + "</style>" +
                '<div class="ov" role="dialog" aria-modal="true" aria-label="Image viewer">' +
                '<div class="bg" aria-hidden="true"></div><div class="dim"></div><div class="fly" hidden></div><div class="stage"></div>' +
                '<div class="chrome">' +
                '<div class="top"><div class="counter glass" aria-live="polite"></div><button type="button" class="btn glass close" aria-label="Close">' + icon(ICON.close) + "</button></div>" +
                '<div class="cap"><p></p></div>' +
                '<div class="stripwrap"><div class="strip" role="group" aria-label="Thumbnails"></div></div>' +
                '<div class="arrows"><button type="button" class="btn glass prev" aria-label="Previous">' + icon(ICON.prev) + '</button><button type="button" class="btn glass next" aria-label="Next">' + icon(ICON.next) + "</button></div>" +
                "</div></div>"
            var ov = root.querySelector(".ov")
            ov.style.setProperty("--bd", c["backdrop-color"])
            ov.style.setProperty("--btn", c["button-color"])
            ov.style.setProperty("--icon", c["icon-color"])
            ov.style.setProperty("--text", c["text-color"])
            ov.style.setProperty("--fs", c["font-size"] + "px")
            ov.style.setProperty("--font", c.font)
            this.overlayHost = host
            this.ovRoot = root
            this.ov = ov
            this.ovBg = root.querySelector(".bg")
            this.ovDim = root.querySelector(".dim")
            this.ovFly = root.querySelector(".fly")
            this.ovStage = root.querySelector(".stage")
            this.ovChrome = root.querySelector(".chrome")
            this.ovCounter = root.querySelector(".counter")
            this.ovCap = root.querySelector(".cap")
            this.ovStrip = root.querySelector(".strip")
            this.ovClose = root.querySelector(".close")
            this.ovPrev = root.querySelector(".prev")
            this.ovNext = root.querySelector(".next")
            if (!c.backdrop || c.backdrop !== "blur") this.ovBg.style.background = "transparent"

            this.ovClose.addEventListener("click", function () {
                self.close()
            })
            this.ovPrev.addEventListener("click", function () {
                self.go(-1)
            })
            this.ovNext.addEventListener("click", function () {
                self.go(1)
            })
            if (!c.counter) this.ovCounter.style.visibility = "hidden"
            if (!this.hasCaptions()) this.ovCap.style.display = "none"
            if (!this.thumbsOn()) root.querySelector(".stripwrap").style.display = "none"
            if (!c.arrows || this.items.length < 2) root.querySelector(".arrows").style.display = "none"

            // Thumbnails strip
            var html = ""
            this.items.forEach(function (it, i) {
                var poster = self.low[i] || posterOf(it)
                html +=
                    '<button type="button" class="th" data-i="' + i + '" aria-label="' + (it.v ? "Show video " : "Show image ") + (i + 1) + '">' +
                    (poster
                        ? '<img class="fill" src="' + esc(poster) + '" alt="" draggable="false">'
                        : it.v && it.v.kind === "file"
                        ? '<video class="fill" src="' + esc(it.v.src) + '#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>'
                        : "") +
                    (it.v ? badge(20) : "") +
                    "</button>"
            })
            this.ovStrip.innerHTML = html
            this.ovStrip.addEventListener("click", function (e) {
                var b = e.target.closest ? e.target.closest(".th") : null
                if (b) self.jumpTo(+b.getAttribute("data-i"))
            })

            // Gestures on the stage
            var st = this.ovStage
            st.addEventListener("pointerdown", function (e) {
                self.onDown(e)
            })
            st.addEventListener("pointermove", function (e) {
                self.onMove(e)
            })
            st.addEventListener("pointerup", function (e) {
                self.onUp(e, false)
            })
            st.addEventListener("pointercancel", function (e) {
                self.onUp(e, true)
            })
            st.addEventListener(
                "wheel",
                function (e) {
                    self.onWheel(e)
                },
                { passive: false }
            )

            this.onKeyBound = function (e) {
                self.onKey(e)
            }
            this.onResizeBound = function () {
                self.onResize()
            }
            window.addEventListener("keydown", this.onKeyBound)
            window.addEventListener("resize", this.onResizeBound)
            document.body.appendChild(host)
            this.placeChrome()
        }

        removeOverlay() {
            if (!this.overlayHost) return
            window.removeEventListener("keydown", this.onKeyBound)
            window.removeEventListener("resize", this.onResizeBound)
            if (this.overlayHost.parentNode) this.overlayHost.parentNode.removeChild(this.overlayHost)
            this.overlayHost = this.ovRoot = this.ov = null
            this.cur = null
        }

        placeChrome() {
            var lay = this.layout(this.vp.w)
            this.ov.classList.toggle("phone", lay.phone)
            this.ov.classList.toggle("thumbs", this.thumbsOn())
            this.ovCap.style.bottom = (lay.row || 20) + "px"
        }

        updateChrome() {
            var i = this.idx, it = this.items[i]
            this.ovCounter.textContent = i + 1 + " / " + this.items.length
            this.ovCap.firstChild.textContent = (it.caption || "").trim()
            this.ovPrev.disabled = !this.canGo(-1)
            this.ovNext.disabled = !this.canGo(1)
            var ths = this.ovStrip.children
            for (var k = 0; k < ths.length; k++) {
                if (k === i) ths[k].setAttribute("aria-current", "true")
                else ths[k].removeAttribute("aria-current")
            }
            var el = ths[i]
            if (el) {
                var left = el.offsetLeft - this.ovStrip.clientWidth / 2 + el.clientWidth / 2
                if (this.ovStrip.scrollTo) this.ovStrip.scrollTo({ left: left, behavior: reduced() ? "auto" : "smooth" })
                else this.ovStrip.scrollLeft = left
            }
            // Blurred backdrop: fade the new picture in over the old one.
            if (this.c.backdrop === "blur") {
                var src = this.low[i] || posterOf(it)
                var old = this.ovBg.querySelectorAll("img")
                var dur = reduced() ? 0 : 500
                for (var j = 0; j < old.length; j++) {
                    ;(function (im) {
                        if (dur && im.animate) {
                            var a = im.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, fill: "forwards" })
                            a.onfinish = function () {
                                im.remove()
                            }
                        } else im.remove()
                    })(old[j])
                }
                if (src) {
                    var im = mk("img", null, { src: src, alt: "" })
                    this.ovBg.appendChild(im)
                    if (dur && im.animate && old.length) im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur })
                }
            }
        }

        // A still picture of an item, used while it flies.
        stillMedia(i) {
            var it = this.items[i], low = this.low[i] || posterOf(it)
            if (low) return mk("img", "fill", { src: low, alt: "", draggable: "false" })
            if (it.v && it.v.kind === "file") {
                var v = mk("video", "fill", { src: it.v.src + "#t=0.1", playsinline: "", preload: "auto", "aria-hidden": "true" })
                v.muted = true
                return v
            }
            var d = mk("div", "fill")
            d.style.background = "#000"
            return d
        }

        // The open picture or the playing video.
        fillLive(box, i) {
            var self = this, it = this.items[i], v = it.v, low = this.low[i]
            var label = it.alt || it.caption || "Video"
            if (v && v.kind === "embed") {
                var f = mk("iframe", "fill", { src: v.src, title: label, allow: "autoplay; fullscreen; picture-in-picture; encrypted-media", allowfullscreen: "" })
                f.style.background = "#000"
                box.appendChild(f)
                return
            }
            if (v) {
                var vd = mk("video", "fill", { src: v.src, poster: posterOf(it) || null, "aria-label": label, controls: "", autoplay: "", playsinline: "" })
                vd.style.objectFit = "contain"
                vd.style.background = "#000"
                vd.addEventListener("loadedmetadata", function () {
                    if (vd.videoWidth) self.onAspect(i, vd.videoWidth / vd.videoHeight)
                })
                box.appendChild(vd)
                return
            }
            if (low) box.appendChild(mk("img", "fill", { src: low, alt: "", "aria-hidden": "true", draggable: "false" }))
            var full = mk("img", "fill", { alt: it.alt || it.caption || "", draggable: "false", sizes: "100vw" })
            if (!it.full && it.srcset) full.setAttribute("srcset", it.srcset)
            full.style.transition = "opacity .25s ease"
            if (low) full.style.opacity = "0"
            full.addEventListener("load", function () {
                full.style.opacity = "1"
                if (full.naturalWidth) self.onAspect(i, full.naturalWidth / full.naturalHeight)
            })
            full.src = it.full || it.src
            box.appendChild(full)
        }

        // ---------- Open, move, close ----------
        openAt(i) {
            if (this.phase !== "closed" || !this.items[i]) return
            var a = this.anchorOf(i)
            if (!a) return
            var self = this
            var r = a.getBoundingClientRect()
            var r0 = this.startRadius(i)
            for (var k = 0; k < this.items.length; k++) {
                var im = this.imgOf(this.anchorOf(k))
                if (im && im.currentSrc) this.low[k] = im.currentSrc
            }
            this.vp = viewport()
            this.idx = i
            this.phase = "opening"
            this.returnTo = this.c.page ? (this.pageEls[i] ? this.pageEls[i].el : null) : a
            this.buildOverlay()
            this.updateChrome()
            this.hide(a)
            this.lockScroll(true)
            this.ovClose.focus({ preventScroll: true })

            var t = this.rectFor(i)
            var fly = this.ovFly
            fly.hidden = false
            fly.innerHTML = ""
            fly.appendChild(this.stillMedia(i))
            var grows = this.grows()
            var from = grows ? { x: r.left, y: r.top, w: r.width, h: r.height, r: r0, o: 1, s: 1 } : { x: t.x, y: t.y, w: t.w, h: t.h, r: this.c["open-radius"], o: 0, s: 0.94 }
            var to = { x: t.x, y: t.y, w: t.w, h: t.h, r: this.c["open-radius"], o: 1, s: 1 }
            this.setShown(0)
            this.stopRunning()
            this.running = [
                tween(
                    this.speed(),
                    EASE,
                    function (p) {
                        self.paintFly(from, to, p)
                        self.setShown(p)
                    },
                    function () {
                        fly.hidden = true
                        fly.innerHTML = ""
                        self.phase = "open"
                        self.mountSlide(i, 0)
                    }
                ),
            ]
        }

        paintFly(a, b, p) {
            var s = this.ovFly.style, m = function (k) {
                return a[k] + (b[k] - a[k]) * p
            }
            s.width = m("w") + "px"
            s.height = m("h") + "px"
            s.transform = "translate(" + m("x") + "px," + m("y") + "px) scale(" + m("s") + ")"
            s.borderRadius = m("r") + "px"
            s.opacity = m("o")
        }

        // Puts item i on the stage. dir: 1 = came from the right, -1 = from the left, 0 = no slide.
        mountSlide(i, dir) {
            var old = this.cur
            var rect = this.rectFor(i)
            var outer = mk("div", "slide")
            var inner = mk("div", "inner")
            inner.style.borderRadius = this.c["open-radius"] + "px"
            outer.appendChild(inner)
            this.fillLive(inner, i)
            this.ovStage.appendChild(outer)
            var cur = { outer: outer, inner: inner, px: 0, py: 0, z: 1, i: i }
            this.cur = cur
            this.box = rect
            this.placeSlide()
            this.paint()
            var dur = reduced() ? 0 : 350
            var ease = "cubic-bezier(0.32, 0.72, 0, 1)"
            if (old) {
                if (dur && old.outer.animate) {
                    var a = old.outer.animate([{ transform: "translateX(0)", opacity: 1 }, { transform: "translateX(" + dir * -60 + "px)", opacity: 0 }], { duration: dur, easing: ease, fill: "forwards" })
                    a.onfinish = function () {
                        old.outer.remove()
                    }
                } else old.outer.remove()
            }
            if (dir && dur && outer.animate) outer.animate([{ transform: "translateX(" + dir * 60 + "px)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: dur, easing: ease })
            this.g = { mode: "none" }
            this.pts.clear()
            this.updateCursor()
        }

        placeSlide() {
            var r = this.box, s = this.cur.outer.style
            s.left = r.x + "px"
            s.top = r.y + "px"
            s.width = r.w + "px"
            s.height = r.h + "px"
        }

        paint() {
            var c = this.cur
            if (c) c.inner.style.transform = "translate(" + c.px + "px," + c.py + "px) scale(" + c.z + ")"
        }

        updateCursor() {
            if (!this.cur) return
            this.cur.inner.style.cursor = this.canZoom() ? (this.cur.z > 1.01 ? "grab" : "zoom-in") : "default"
        }

        relayout() {
            if (!this.cur || this.phase !== "open") return
            this.box = this.rectFor(this.idx)
            this.placeSlide()
            var p = this.clampPan(this.cur.px, this.cur.py, this.cur.z)
            this.cur.px = p[0]
            this.cur.py = p[1]
            this.paint()
        }

        onResize() {
            this.vp = viewport()
            this.placeChrome()
            this.relayout()
        }

        show(i, dir) {
            this.stopGestures()
            this.idx = i
            // The open item's spot on the page stays empty, like a hole it came from.
            this.unhide()
            var a = this.anchorOf(i)
            if (a) this.hide(a)
            this.mountSlide(i, dir)
            this.updateChrome()
        }

        go(d) {
            if (this.phase !== "open" || this.busy || !this.canGo(d)) return
            var n = this.items.length
            this.show((this.idx + d + n) % n, d)
        }

        jumpTo(i) {
            if (this.phase !== "open" || this.busy || i === this.idx) return
            this.show(i, i > this.idx ? 1 : -1)
        }

        close() {
            if (this.phase !== "open" || this.busy) return
            var self = this, i = this.idx, cur = this.cur
            var now = cur ? cur.inner.getBoundingClientRect() : null
            var s = now && now.width > 0 ? { x: now.left, y: now.top, w: now.width, h: now.height } : this.rectFor(i)
            this.stopGestures()
            this.stopRunning()
            var a = this.anchorOf(i)
            var r = a ? a.getBoundingClientRect() : null
            var r0 = this.startRadius(i)
            var vp = this.vp
            var onScreen = !!r && r.width > 0 && r.bottom > 0 && r.top < vp.h && r.right > 0 && r.left < vp.w
            var grows = this.grows() && onScreen
            this.phase = "closing"
            this.returnTo = this.c.page ? (this.pageEls[i] ? this.pageEls[i].el : null) : a
            this.ovStage.innerHTML = ""
            this.cur = null
            var fly = this.ovFly
            fly.innerHTML = ""
            fly.appendChild(this.stillMedia(i))
            fly.hidden = false
            var radius = this.c["open-radius"] * (cur ? cur.z : 1)
            var from = { x: s.x, y: s.y, w: s.w, h: s.h, r: radius, o: 1, s: 1 }
            var to = grows ? { x: r.left, y: r.top, w: r.width, h: r.height, r: r0, o: 1, s: 1 } : { x: s.x, y: s.y, w: s.w, h: s.h, r: radius, o: 0, s: 0.94 }
            var start = this.shown
            this.paintFly(from, to, 0)
            this.running = [
                tween(
                    grows ? this.speed() : this.speed() * 0.7,
                    EASE,
                    function (p) {
                        self.paintFly(from, to, p)
                        self.setShown(start * (1 - p))
                    },
                    function () {
                        self.finishClose()
                    }
                ),
            ]
        }

        finishClose() {
            var back = this.returnTo
            this.unhide()
            this.removeOverlay()
            this.lockScroll(false)
            this.phase = "closed"
            this.idx = null
            this.busy = false
            this.pts.clear()
            if (back && back.focus) back.focus({ preventScroll: true })
        }

        // Close at once, with no animation (used when the element is removed).
        closeNow() {
            this.stopRunning()
            this.stopGestures()
            if (this.phase === "closed") return
            this.returnTo = null
            this.finishClose()
        }

        hide(el) {
            this.hiddenEl = el
            this.hiddenVis = el.style.visibility
            el.style.visibility = "hidden"
        }
        unhide() {
            if (this.hiddenEl) this.hiddenEl.style.visibility = this.hiddenVis || ""
            this.hiddenEl = null
        }

        lockScroll(on) {
            var html = document.documentElement
            if (on) {
                this.prevOverflow = html.style.overflow
                this.prevGutter = html.style.getPropertyValue("scrollbar-gutter")
                html.style.setProperty("scrollbar-gutter", "stable")
                html.style.overflow = "hidden"
            } else {
                html.style.overflow = this.prevOverflow || ""
                if (this.prevGutter) html.style.setProperty("scrollbar-gutter", this.prevGutter)
                else html.style.removeProperty("scrollbar-gutter")
            }
        }

        onKey(e) {
            if (this.phase === "closed") return
            if (e.key === "Escape") {
                e.preventDefault()
                this.close()
            } else if (e.key === "ArrowRight") {
                e.preventDefault()
                this.go(1)
            } else if (e.key === "ArrowLeft") {
                e.preventDefault()
                this.go(-1)
            } else if (e.key === "Tab" && this.ov) {
                // Keep Tab inside the lightbox.
                var f = Array.prototype.filter.call(this.ov.querySelectorAll("button:not([disabled]), video[controls], iframe"), function (el) {
                    return el.offsetParent !== null || el.getClientRects().length
                })
                if (!f.length) return
                var first = f[0], last = f[f.length - 1]
                var active = this.ovRoot.activeElement
                if (e.shiftKey && (active === first || !active)) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && (active === last || !active)) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }

        // ---------- Zoom and gestures ----------
        clampZ(v) {
            return clamp(v, 1, this.c["max-zoom"])
        }

        // A zoomed image can be dragged until its edge reaches the screen edge;
        // along a side where it still fits on screen it stays centred.
        clampPan(x, y, z) {
            var b = this.box, v = this.vp
            var lim = function (p, c, size, view) {
                if (size <= view) return 0
                return Math.min(Math.max(p, view - c - size / 2), size / 2 - c)
            }
            return [lim(x, b.x + b.w / 2, b.w * z, v.w), lim(y, b.y + b.h / 2, b.h * z, v.h)]
        }

        // Zoom to `to`, keeping the point (ax, ay) under the finger or mouse.
        zoomTo(to, ax, ay, animated) {
            var c = this.cur, self = this
            if (!c) return
            var b = this.box
            var cx = b.x + b.w / 2, cy = b.y + b.h / 2
            var ux = (ax - cx - c.px) / c.z, uy = (ay - cy - c.py) / c.z
            var p = this.clampPan(ax - cx - ux * to, ay - cy - uy * to, to)
            this.stopGestures()
            if (animated && !reduced()) {
                var z0 = c.z, x0 = c.px, y0 = c.py
                this.gAnims = [
                    tween(0.35, EASE, function (k) {
                        c.z = z0 + (to - z0) * k
                        c.px = x0 + (p[0] - x0) * k
                        c.py = y0 + (p[1] - y0) * k
                        self.paint()
                    }),
                ]
            } else {
                c.z = to
                c.px = p[0]
                c.py = p[1]
                this.paint()
            }
            c.inner.style.cursor = this.canZoom() ? (to > 1.01 ? "grab" : "zoom-in") : "default"
        }

        settle(key, to) {
            var c = this.cur, self = this
            this.gAnims.push(
                spring(
                    function () {
                        return key === "shown" ? self.shown : c[key]
                    },
                    function (v) {
                        if (key === "shown") self.setShown(v)
                        else {
                            c[key] = v
                            self.paint()
                        }
                    },
                    to
                )
            )
        }

        commitSwipe(d) {
            var c = this.cur, self = this
            if (!c) return
            this.busy = true
            this.stopGestures()
            var x0 = c.px, x1 = d > 0 ? -this.vp.w : this.vp.w
            this.gAnims = [
                tween(
                    reduced() ? 0 : 0.25,
                    EASE_IN,
                    function (k) {
                        c.px = x0 + (x1 - x0) * k
                        self.paint()
                    },
                    function () {
                        self.busy = false
                        var n = self.items.length
                        self.show((self.idx + d + n) % n, d)
                    }
                ),
            ]
        }

        tap(x, y) {
            var c = this.cur
            if (!c) return
            var r = c.inner.getBoundingClientRect()
            var inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
            var t = performance.now(), last = this.lastTap
            if (inside && this.canZoom() && t - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 30) {
                this.lastTap = { t: 0, x: 0, y: 0 }
                this.zoomTo(c.z > 1.01 ? 1 : this.clampZ(2.5), x, y, true)
                return
            }
            this.lastTap = { t: inside ? t : 0, x: x, y: y }
            if (!inside) {
                // A tap beside the image zooms out first, then closes.
                if (c.z > 1.01) this.zoomTo(1, x, y, true)
                else this.close()
            }
        }

        startPinch() {
            var c = this.cur
            var p = Array.from(this.pts.values()), a = p[0], b = p[1]
            var m = this.g.mode
            if (m === "swipeX" || m === "swipeY") {
                c.px = 0
                c.py = 0
                c.z = 1
                this.setShown(1)
                this.paint()
            }
            this.g = { mode: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, z0: c.z, px0: c.px, py0: c.py, moved: true }
        }

        startSingle(x, y, t, moved) {
            var c = this.cur
            this.g = { mode: c.z > 1.01 ? "pan" : moved ? "none" : "pending", sx: x, sy: y, spx: c.px, spy: c.py, moved: moved, lx: x, ly: y, lt: t, vx: 0, vy: 0 }
        }

        onDown(e) {
            if (this.phase !== "open" || this.busy || !this.cur) return
            if (e.pointerType === "mouse" && e.button !== 0) return
            // Leave the video player's own controls alone.
            if (e.target && e.target.closest && e.target.closest("video, iframe")) return
            try {
                e.currentTarget.setPointerCapture(e.pointerId)
            } catch (err) {}
            this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
            this.stopGestures()
            if (this.pts.size === 1) this.startSingle(e.clientX, e.clientY, e.timeStamp, false)
            else if (this.pts.size === 2 && this.canZoom()) this.startPinch()
        }

        onMove(e) {
            if (!this.pts.has(e.pointerId)) return
            this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
            var c = this.cur, s = this.g
            if (!c || this.busy) return
            if (s.mode === "pinch") {
                if (this.pts.size < 2) return
                var p = Array.from(this.pts.values()), a = p[0], b = p[1]
                var to = this.clampZ((s.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / s.d0)
                var bx = this.box
                var cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2
                var ux = (s.mx - cx - s.px0) / s.z0, uy = (s.my - cy - s.py0) / s.z0
                var n = this.clampPan((a.x + b.x) / 2 - cx - ux * to, (a.y + b.y) / 2 - cy - uy * to, to)
                c.z = to
                c.px = n[0]
                c.py = n[1]
                this.paint()
                this.updateCursor()
                return
            }
            var dx = e.clientX - s.sx, dy = e.clientY - s.sy
            var dt = e.timeStamp - s.lt
            if (dt > 0) {
                s.vx = 0.8 * ((e.clientX - s.lx) / dt) + 0.2 * s.vx
                s.vy = 0.8 * ((e.clientY - s.ly) / dt) + 0.2 * s.vy
                s.lx = e.clientX
                s.ly = e.clientY
                s.lt = e.timeStamp
            }
            if (Math.hypot(dx, dy) > 6) s.moved = true
            if (s.mode === "pending" && s.moved) {
                if (Math.abs(dx) > Math.abs(dy)) s.mode = this.items.length > 1 ? "swipeX" : "none"
                else s.mode = "swipeY"
            }
            if (s.mode === "swipeX") {
                // Resist at the first/last image when loop is off.
                c.px = this.canGo(dx < 0 ? 1 : -1) ? dx : dx * 0.3
                this.paint()
            } else if (s.mode === "swipeY") {
                var pr = Math.min(Math.abs(dy) / (this.vp.h * 0.5), 1)
                c.py = dy
                c.z = 1 - pr * 0.2
                this.setShown(1 - pr * 0.7)
                this.paint()
            } else if (s.mode === "pan") {
                var q = this.clampPan(s.spx + dx, s.spy + dy, c.z)
                c.px = q[0]
                c.py = q[1]
                this.paint()
            }
        }

        onUp(e, cancelled) {
            if (!this.pts.has(e.pointerId)) return
            this.pts.delete(e.pointerId)
            var c = this.cur, s = this.g
            if (!c) return
            if (this.pts.size === 1) {
                // One finger left after a pinch: keep dragging with it.
                var p = Array.from(this.pts.values())[0]
                this.startSingle(p.x, p.y, e.timeStamp, true)
                return
            }
            if (this.pts.size > 0) return
            var dx = e.clientX - s.sx, dy = e.clientY - s.sy
            // A finger that stopped before lifting is not a flick.
            if (e.timeStamp - s.lt > 90) {
                s.vx = 0
                s.vy = 0
            }
            if (s.mode === "swipeX") {
                var d = dx < 0 ? 1 : -1
                var far = Math.abs(dx) > this.vp.w * 0.15 || (Math.abs(s.vx) > 0.45 && Math.sign(s.vx) === Math.sign(dx))
                if (!cancelled && far && this.canGo(d)) this.commitSwipe(d)
                else this.settle("px", 0)
            } else if (s.mode === "swipeY") {
                var farY = Math.abs(dy) > this.vp.h * 0.12 || (Math.abs(s.vy) > 0.5 && Math.sign(s.vy) === Math.sign(dy))
                if (!cancelled && farY) this.close()
                else {
                    this.settle("py", 0)
                    this.settle("z", 1)
                    this.settle("shown", 1)
                }
            } else if (!cancelled && !s.moved && (s.mode === "pending" || s.mode === "pan")) {
                this.tap(e.clientX, e.clientY)
            }
            this.g = { mode: "none" }
        }

        // Mouse wheel or trackpad: zoom in and out around the pointer.
        onWheel(e) {
            e.preventDefault()
            var c = this.cur
            if (!this.canZoom() || !c || this.busy || this.pts.size || this.phase !== "open") return
            var delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
            this.zoomTo(this.clampZ(c.z * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.002))), e.clientX, e.clientY, false)
        }
    }

    customElements.define("zoom-lightbox", ZoomLightbox)
})()
