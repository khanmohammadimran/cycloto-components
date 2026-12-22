/*!
 * Morphing Menu — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A navbar with your logo on the left and a round menu button on the right.
 * Click the button and it stretches and grows into a large side panel, while
 * the hamburger lines turn into a close icon and your links slide in one
 * after another. Hover a link and its image slides up in a preview card at
 * the bottom of the panel, while the other links dim. On phones the panel
 * fills the screen. Closes with the close button, a click on the dimmed
 * page, a link click or Escape.
 * The links are ordinary links written inside the element, so Google can read them.
 * Give a link a hover image with data-image="..." and an optional caption
 * with data-caption="...". Works on any website: Webflow, WordPress,
 * Shopify, Squarespace, Framer or plain HTML. No libraries needed.
 *
 * Accessibility: a labelled menu button and a real navigation list; the open menu is
 * a dialog that takes keyboard focus, keeps Tab inside the menu and gives focus
 * back when it closes.
 * With "Reduce motion" turned on, it opens and closes without animation.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("morphing-menu")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "logo-height": 28, // px height of the logo image
        "logo-size": 20, // px size of the logo text
        "logo-gap": 8, // px space between the logo image and text (with logo-with-text)
        "padding": 24, // px space around the bar
        "padding-phone": 16, // px space around the bar on phones
        "label-size": 14, // px size of the Menu / Close label, card title and captions
        "button-size": 44, // px size of the round menu button
        "button-radius": 100, // px rounded corners of the button (100 = circle)
        "label-gap": 12, // px space between the label and the button
        "lines": 3, // 2 or 3 hamburger lines
        "line-1": 100, // %, width of the first line
        "line-2": 75, // %, width of the middle line (3 lines only)
        "line-3": 50, // %, width of the last line
        "line-length": 18, // px width of the hamburger icon
        "line-thickness": 2, // px thickness of each line
        "line-gap": 4, // px space between the lines
        "link-size": 44, // px size of the links in the panel
        "link-size-phone": 36, // px size of the links on phones
        "link-gap": 2, // px space between the links
        "dim": 0.35, // 0–1, opacity of the other links while one is hovered
        "panel-width": 560, // px width of the panel (phones: full screen)
        "panel-gap": 10, // px space between the panel and the screen edges
        "panel-radius": 20, // px rounded corners of the panel
        "panel-padding": 24, // px space inside the panel
        "card-min-height": 200, // px, the card fills the space under the links and never gets shorter than this
        "card-radius": 14, // px rounded corners of the card
        "card-padding": 16, // px space inside the card
        "backdrop-blur": 4, // px blur of the page behind the open menu (0 = none)
        "duration": 0.8, // seconds, how long the panel takes to open
        "stagger": 0.05, // seconds between one link and the next
        "image-duration": 0.7, // seconds, how long a hover image takes to slide in
        "phone-below": 810, // px below this screen width the panel fills the screen
        "z-index": 1000, // stacking order of the open menu
    }
    var STR = {
        "logo-text": "Studio", // logo as text (also the image's alt text)
        "logo-image": "", // logo image address; empty = use the logo text
        "logo-link": "/", // where the logo links to
        "label-text": "Menu", // label next to the button; empty = no label
        "close-text": "Close", // label next to the close button
        "line-align": "right", // left, center or right: how shorter lines line up
        "position": "static", // static (stays where you put it) or fixed (stays at the top of the screen)
        "logo-color": "#FFFFFF",
        "label-color": "#FFFFFF", // Menu label
        "button-color": "#FFFFFF", // round menu button
        "close-button-color": "#FF8A1F", // round close button
        "line-color": "#111111", // hamburger lines
        "close-line-color": "#111111", // close icon
        "panel-color": "#FFFFFF",
        "close-label-color": "#111111", // Close label inside the panel
        "link-color": "#111111",
        "link-hover-color": "rgba(0, 0, 0, 0.05)", // soft fill behind the hovered link
        "preview-color": "#EAEAEA", // card background while an image loads
        "caption-color": "#FFFFFF", // caption on hover images
        "card-title": "Contact", // bottom card title; empty = no title
        "card-link": "", // where the bottom card links to (a hovered link's own address wins)
        "card-image": "", // bottom card image address
        "card-text-color": "#FFFFFF",
        "arrow-color": "#111111", // arrow in the card corner
        "arrow-background": "#FFFFFF", // circle behind the arrow
        "backdrop-color": "rgba(0, 0, 0, 0.35)", // dims the page behind the open menu
        "font-family": "inherit",
    }
    var BOOL = {
        "logo-with-text": false, // show the logo text next to the logo image
        "hover-images": true, // slide a link's image into the card on hover
        "keep-last": false, // keep the last hovered image after the mouse leaves
        "show-card": true, // show the bottom card
        "close-on-click": true, // close the menu when a link is clicked (good for one-page sites)
    }

    var MORPH = "cubic-bezier(0.76, 0, 0.24, 1)"
    var OUT = "cubic-bezier(0.22, 1, 0.36, 1)"

    var BAR_CSS = [
        ":host{display:block;position:relative}",
        ':host([position="fixed"]){position:fixed;top:0;left:0;right:0;z-index:100}',
        ":host([hidden]){display:none}",
        "*{box-sizing:border-box}",
        ".bar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:var(--bp);font-family:var(--ff)}",
        ".lg{display:flex;align-items:center;min-width:0;color:var(--lc);text-decoration:none;white-space:nowrap;font-size:var(--ls);font-weight:500;letter-spacing:-.02em;line-height:1}",
        ".lg img{display:block;height:var(--lh);width:auto}",
        ".lg span{overflow:hidden;text-overflow:ellipsis}",
        ".tg{display:flex;align-items:center;gap:var(--lgp);padding:0;border:0;background:none;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent}",
        ".tl{color:var(--lbc);white-space:nowrap;font-size:var(--lbs);line-height:1.2;transition:opacity .35s ease var(--tld)}",
        ".open .tl{opacity:0;transition:opacity .15s ease}",
        ".c{flex:none;display:flex;align-items:center;justify-content:center;width:var(--bs);height:var(--bs);border-radius:var(--br);background:var(--bc)}",
        ".hide .c{opacity:0}",
        ".ln{position:relative;display:block;flex:none}",
        ".ln span{position:absolute;display:block}",
        "a:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:8px}",
    ].join("\n")

    var OV_CSS = [
        ":host{all:initial}",
        "*{box-sizing:border-box}",
        ".ov{position:fixed;inset:0;z-index:var(--z);pointer-events:none;visibility:hidden;font-family:var(--ff)}",
        ".ov.on{pointer-events:auto;visibility:visible}",
        ".bd{position:absolute;inset:0;background:var(--bdc);-webkit-backdrop-filter:var(--bdf);backdrop-filter:var(--bdf);opacity:0}",
        ".pn{position:absolute;overflow:hidden;background:var(--pf)}",
        ".ct{position:absolute;inset:0;display:flex;flex-direction:column;gap:var(--pp);padding:var(--pp);overflow-x:hidden;overflow-y:hidden;overscroll-behavior:contain;transition:opacity .2s ease}",
        ".ct.settled{overflow-y:auto}",
        ".closing .ct{opacity:0}",
        "nav{flex:0 0 auto}",
        "ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--lkg)}",
        "li{position:relative;opacity:0;transform:translateY(40px);transition:opacity .15s ease,transform .15s ease}",
        ".open li{opacity:1;transform:none;transition:opacity .7s " + OUT + " var(--dl),transform .7s " + OUT + " var(--dl)}",
        "li a{position:relative;display:block;padding:.06em .25em;margin:0 -.25em;border-radius:.25em;color:var(--lkc);text-decoration:none;cursor:pointer;font-size:var(--lks);font-weight:500;line-height:1.1;letter-spacing:-.03em}",
        ".hv{position:absolute;inset:0;border-radius:inherit;background:var(--lkh);opacity:0;transition:opacity .3s ease}",
        ".tx{position:relative;display:block;transition:opacity .3s ease}",
        "li.act .hv{opacity:1}",
        ".has-act li:not(.act) .tx{opacity:var(--dim)}",
        ".cd{position:relative;display:block;flex:1 1 0px;min-height:var(--cmh);border-radius:var(--cr);overflow:hidden;background:var(--pvf);text-decoration:none;color:var(--ctc);opacity:0;transform:translateY(30px);transition:opacity .15s ease,transform .15s ease}",
        ".open .cd{opacity:1;transform:none;transition:opacity .7s " + OUT + " var(--dl),transform .7s " + OUT + " var(--dl)}",
        ".ly{position:absolute;inset:0;overflow:hidden;background:var(--pvf)}",
        ".ly img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transform:scale(var(--s,1));transition:transform calc(var(--idur) * 1.5) " + OUT + "}",
        ".cd.hov .ly img{--s:1.05}",
        ".ly span{position:absolute;top:var(--cp);left:var(--cp);font-size:var(--lbs);line-height:1.2}",
        ".ar{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;border-radius:100px;background:var(--arb);transition:transform .5s " + OUT + "}",
        ".cd.hov .ar{transform:rotate(45deg)}",
        ".x{position:absolute;z-index:2;display:flex;align-items:center;gap:var(--lgp);padding:0;border:0;background:none;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent}",
        ".xl{color:var(--clc);white-space:nowrap;font-size:var(--lbs);line-height:1.2;opacity:0;transform:translateX(8px);transition:opacity .1s ease}",
        ".open .xl{opacity:1;transform:none;transition:opacity .4s " + OUT + " var(--base),transform .4s " + OUT + " var(--base)}",
        ".c{flex:none;display:flex;align-items:center;justify-content:center;width:var(--bs);height:var(--bs);border-radius:var(--br);background:var(--bc);transition:background-color calc(var(--dur) * .6) " + MORPH + "}",
        ".open .c{background:var(--cbc)}",
        ".ln{position:relative;display:block;flex:none}",
        ".ln span{position:absolute;display:block;transition:top var(--ldur) " + MORPH + ",left var(--ldur) " + MORPH + ",width var(--ldur) " + MORPH + ",transform var(--ldur) " + MORPH + ",opacity var(--ldur) " + MORPH + ",background-color var(--ldur) " + MORPH + "}",
        "a:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:8px}",
        "li a:focus-visible{outline-offset:-2px}",
    ].join("\n")

    var clamp = function (v, a, b) {
        return Math.min(Math.max(v, a), Math.max(a, b))
    }
    var px = function (n) {
        return Math.round(n * 10) / 10 + "px"
    }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
        })
    }
    function safeLink(u) {
        u = String(u || "").trim()
        return /^\s*(javascript|data|vbscript):/i.test(u) ? "" : u
    }
    var reduceMotion = function () {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    }

    // Hamburger lines. Closed: stacked lines; open: an X (the middle line shrinks away).
    function linesHTML(c) {
        var n = c.lines === 2 ? 2 : 3
        var t = c["line-thickness"], g = c["line-gap"]
        var h = n * t + (n - 1) * g
        var out = '<span class="ln" aria-hidden="true" style="width:' + c["line-length"] + "px;height:" + h + 'px">'
        var widths = n === 2 ? [c["line-1"], c["line-3"]] : [c["line-1"], c["line-2"], c["line-3"]]
        for (var i = 0; i < n; i++) {
            var w = clamp(Number(widths[i]) || 100, 5, 100)
            var left = c["line-align"] === "left" ? 0 : c["line-align"] === "center" ? (100 - w) / 2 : 100 - w
            out += '<span data-i="' + i + '" style="top:' + i * (t + g) + "px;left:" + left + "%;width:" + w + "%;height:" + t + "px;border-radius:" + t + "px;background:" + esc(c["line-color"]) + '"></span>'
        }
        return out + "</span>"
    }
    function linesToX(lnEl, c, open) {
        var n = c.lines === 2 ? 2 : 3
        var t = c["line-thickness"], g = c["line-gap"]
        var h = n * t + (n - 1) * g
        var center = h / 2 - t / 2
        var widths = n === 2 ? [c["line-1"], c["line-3"]] : [c["line-1"], c["line-2"], c["line-3"]]
        Array.prototype.forEach.call(lnEl.children, function (s, i) {
            var w = clamp(Number(widths[i]) || 100, 5, 100)
            var left = c["line-align"] === "left" ? 0 : c["line-align"] === "center" ? (100 - w) / 2 : 100 - w
            var middle = n === 3 && i === 1
            if (!open) {
                s.style.top = i * (t + g) + "px"
                s.style.left = left + "%"
                s.style.width = w + "%"
                s.style.transform = "rotate(0deg)"
                s.style.opacity = "1"
                s.style.background = c["line-color"]
            } else {
                s.style.top = center + "px"
                s.style.left = middle ? "50%" : "0%"
                s.style.width = middle ? "0%" : "100%"
                s.style.transform = middle ? "rotate(0deg)" : "rotate(" + (i === 0 ? 45 : -45) + "deg)"
                s.style.opacity = middle ? "0" : "1"
                s.style.background = c["close-line-color"]
            }
        })
    }

    var ARROW = function (color, size) {
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17L17 7M17 7H8M17 7V16" stroke="' + esc(color) + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }

    class MorphingMenu extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }
        constructor() {
            super()
            this.attachShadow({ mode: "open" })
            this._off = []
            this._open = false
            this._active = null
        }
        connectedCallback() {
            this._render()
            var self = this
            if (!this._mo && window.MutationObserver) {
                this._mo = new MutationObserver(function () {
                    self._render()
                })
                this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributeFilter: ["href", "data-image", "data-caption", "data-alt", "target"] })
            }
        }
        disconnectedCallback() {
            this._cleanup()
            if (this._mo) this._mo.disconnect()
            this._mo = null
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
            return c
        }
        _on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts)
            this._off.push(function () {
                el.removeEventListener(type, fn, opts)
            })
        }
        _cleanup() {
            this._open = false
            this._off.forEach(function (f) {
                f()
            })
            this._off = []
            clearTimeout(this._t1)
            clearTimeout(this._t2)
            if (this._host && this._host.parentNode) this._host.parentNode.removeChild(this._host)
            this._host = null
        }
        _render() {
            this._cleanup()
            this._ready = true
            var c = (this._c = this._cfg())
            var self = this
            // "inherit" = the page's font. The open menu sits at the end of <body>,
            // so it takes the font this element has where you placed it.
            if (!c["font-family"] || c["font-family"] === "inherit") c["font-family"] = getComputedStyle(this).fontFamily || "inherit"

            // Links: the <a> tags written inside <morphing-menu>
            this._items = Array.prototype.filter
                .call(this.children, function (el) {
                    return el.tagName === "A"
                })
                .map(function (a) {
                    return {
                        label: (a.textContent || "").trim(),
                        href: safeLink(a.getAttribute("href")),
                        blank: a.getAttribute("target") === "_blank",
                        image: safeLink(a.getAttribute("data-image")),
                        caption: a.getAttribute("data-caption") || "",
                        alt: a.getAttribute("data-alt") || "",
                    }
                })
                .filter(function (l) {
                    return l.label
                })

            // ---- The bar (logo + menu button) ----
            var img = safeLink(c["logo-image"])
            var showText = !img || c["logo-with-text"]
            var logo =
                '<a class="lg" href="' + esc(safeLink(c["logo-link"]) || "/") + '" aria-label="' + esc(c["logo-text"] || "Home") + '">' +
                (img ? '<img src="' + esc(img) + '" alt="">' : "") +
                (showText ? '<span style="margin-left:' + (img ? c["logo-gap"] : 0) + 'px">' + esc(c["logo-text"]) + "</span>" : "") +
                "</a>"
            var vars = [
                "--ff:" + c["font-family"], "--lc:" + c["logo-color"], "--ls:" + c["logo-size"] + "px", "--lh:" + c["logo-height"] + "px",
                "--lbc:" + c["label-color"], "--lbs:" + c["label-size"] + "px", "--lgp:" + c["label-gap"] + "px",
                "--bs:" + c["button-size"] + "px", "--br:" + c["button-radius"] + "px", "--bc:" + c["button-color"],
                "--tld:" + c.duration * 0.55 + "s", "--bp:" + c.padding + "px",
            ].join(";")
            this.shadowRoot.innerHTML =
                "<style>" + BAR_CSS + "</style>" +
                '<div class="bar" style="' + esc(vars) + '">' + logo +
                '<button type="button" class="tg" aria-label="Open menu" aria-expanded="false" aria-haspopup="dialog">' +
                (c["label-text"] ? '<span class="tl">' + esc(c["label-text"]) + "</span>" : "") +
                '<span class="c">' + linesHTML(c) + "</span></button></div>"
            var sr = this.shadowRoot
            var bar = sr.querySelector(".bar")
            var tg = sr.querySelector(".tg")
            var circle = sr.querySelector(".c")
            this._bar = bar
            this._tg = tg
            this._circle = circle

            // ---- The open menu: lives at the end of <body>, so no parent can clip it ----
            var host = document.createElement("div")
            host.setAttribute("data-morphing-menu", "")
            var osr = host.attachShadow({ mode: "open" })
            var items = this._items
            var base = c.duration * 0.5
            var ovVars = [
                "--ff:" + c["font-family"], "--z:" + c["z-index"], "--bdc:" + c["backdrop-color"],
                "--bdf:" + (c["backdrop-blur"] > 0 ? "blur(" + c["backdrop-blur"] + "px)" : "none"),
                "--pf:" + c["panel-color"], "--pp:" + c["panel-padding"] + "px", "--lkg:" + c["link-gap"] + "px",
                "--lkc:" + c["link-color"], "--lkh:" + c["link-hover-color"], "--dim:" + c.dim,
                "--cmh:" + c["card-min-height"] + "px", "--cr:" + c["card-radius"] + "px", "--cp:" + c["card-padding"] + "px",
                "--pvf:" + c["preview-color"], "--ctc:" + c["card-text-color"], "--arb:" + c["arrow-background"],
                "--idur:" + c["image-duration"] + "s", "--clc:" + c["close-label-color"], "--lbs:" + c["label-size"] + "px",
                "--lgp:" + c["label-gap"] + "px", "--bs:" + c["button-size"] + "px", "--br:" + c["button-radius"] + "px",
                "--bc:" + c["button-color"], "--cbc:" + c["close-button-color"], "--dur:" + c.duration + "s",
                "--ldur:" + c.duration * 0.7 + "s", "--base:" + base + "s",
            ].join(";")
            var arrowSize = c["button-size"] * 0.8
            osr.innerHTML =
                "<style>" + OV_CSS + "</style>" +
                '<div class="ov" style="' + esc(ovVars) + '">' +
                '<div class="bd"></div>' +
                '<div class="pn" role="dialog" aria-modal="true" aria-label="Menu">' +
                '<div class="ct"><nav aria-label="Main"><ul>' +
                items.map(function (it, i) {
                    return '<li style="--dl:' + (base + i * c.stagger) + 's"><a' + (it.href ? ' href="' + esc(it.href) + '"' : "") +
                        (it.blank ? ' target="_blank" rel="noopener noreferrer"' : "") + ' data-i="' + i + '">' +
                        '<span class="hv" aria-hidden="true"></span><span class="tx">' + esc(it.label) + "</span></a></li>"
                }).join("") +
                "</ul></nav>" +
                (c["show-card"]
                    ? '<a class="cd" style="--dl:' + (base + items.length * c.stagger) + 's">' +
                      '<span class="ar" style="right:' + c["card-padding"] * 0.75 + "px;bottom:" + c["card-padding"] * 0.75 + "px;width:" + arrowSize + "px;height:" + arrowSize + 'px">' +
                      ARROW(c["arrow-color"], c["button-size"] * 0.4) + "</span></a>"
                    : "") +
                "</div>" +
                '<button type="button" class="x" aria-label="Close menu">' +
                (c["label-text"] ? '<span class="xl">' + esc(c["close-text"]) + "</span>" : "") +
                '<span class="c">' + linesHTML(c) + "</span></button>" +
                "</div></div>"
            document.body.appendChild(host)
            this._host = host
            var ov = osr.querySelector(".ov")
            var bd = osr.querySelector(".bd")
            var pn = osr.querySelector(".pn")
            var ct = osr.querySelector(".ct")
            var nav = osr.querySelector("nav")
            var x = osr.querySelector(".x")
            var xLines = x.querySelector(".ln")
            var cd = osr.querySelector(".cd")
            var lis = osr.querySelectorAll("li")
            var links = osr.querySelectorAll("li a")
            this._ov = { ov: ov, bd: bd, pn: pn, ct: ct, nav: nav, x: x, cd: cd, lis: lis }

            // ---- Layout: phone or desktop, panel size, close button where the menu button is ----
            var R = null
            var L = {}
            var layout = function () {
                var vw = document.documentElement.clientWidth
                var vh = window.innerHeight
                var phone = vw < c["phone-below"]
                bar.style.padding = (phone ? c["padding-phone"] : c.padding) + "px"
                var inset = c["panel-gap"]
                var pw = phone ? vw - inset * 2 : Math.min(c["panel-width"], vw - inset * 2)
                var ph = Math.max(vh - inset * 2, 240)
                var pl = vw - inset - pw
                var size = c["button-size"]
                var pp = c["panel-padding"]
                var closeTop = R ? clamp(R.top - inset, 8, ph - size) : pp
                var closeRight = R ? clamp(vw - inset - R.right, 8, pw - size) : pp
                pn.style.top = inset + "px"
                pn.style.right = inset + "px"
                pn.style.width = pw + "px"
                pn.style.height = ph + "px"
                x.style.top = closeTop + "px"
                x.style.right = closeRight + "px"
                ct.style.paddingTop = (phone ? Math.max(pp, closeTop) + size + 16 : pp) + "px"
                var lks = phone ? c["link-size-phone"] : c["link-size"]
                ct.style.setProperty("--lks", lks + "px")
                // Keep the links clear of the Close label and button (the hover fill reaches 0.25em past the text)
                nav.style.paddingRight = phone ? "0px" : Math.max(0, closeRight - pp) + Math.max(x.offsetWidth, size) + lks * 0.25 + 12 + "px"
                var circleR = Math.min(c["button-radius"], size / 2)
                L.from = R
                    ? "inset(" + px(clamp(R.top - inset, 0, ph - R.height)) + " " + px(clamp(vw - inset - R.right, 0, pw - R.height)) + " " +
                      px(clamp(vh - inset - R.bottom, 0, ph - R.height)) + " " + px(clamp(R.left - pl, 0, pw - R.height)) +
                      " round " + px(Math.min(c["button-radius"], R.height / 2)) + ")"
                    : "inset(" + px(pp) + " " + px(pp) + " " + px(ph - pp - size) + " " + px(pw - pp - size) + " round " + px(circleR) + ")"
                L.to = "inset(0px 0px 0px 0px round " + px(c["panel-radius"]) + ")"
            }
            var measure = function () {
                var r = circle.getBoundingClientRect()
                R = { top: r.top, left: r.left, right: r.right, bottom: r.bottom, height: r.height }
            }
            this._on(window, "resize", function () {
                if (self._open) layout()
                else bar.style.padding = (document.documentElement.clientWidth < c["phone-below"] ? c["padding-phone"] : c.padding) + "px"
            })
            bar.style.padding = (document.documentElement.clientWidth < c["phone-below"] ? c["padding-phone"] : c.padding) + "px"

            // ---- Bottom card: the hovered link's image, or the card's own image ----
            var layerKey = null
            var showLayer = function (instant) {
                if (!cd) return
                var it = c["hover-images"] && self._active !== null ? items[self._active] : null
                var key = it ? "i" + self._active : "d"
                var href = (it && it.href) || safeLink(c["card-link"])
                if (href) cd.setAttribute("href", href)
                else cd.removeAttribute("href")
                if (key === layerKey) return
                layerKey = key
                var src = it ? it.image : safeLink(c["card-image"])
                var title = it ? it.caption || it.label : c["card-title"]
                var color = it ? c["caption-color"] : c["card-text-color"]
                var ly = document.createElement("div")
                ly.className = "ly"
                ly.innerHTML =
                    (src ? '<img src="' + esc(src) + '" alt="' + esc(it ? it.alt : c["card-title"]) + '"' + (instant ? "" : ' style="--s:1.2"') + ">" : "") +
                    (title ? '<span style="color:' + esc(color) + '">' + esc(title) + "</span>" : "")
                var old = Array.prototype.filter.call(cd.children, function (el) {
                    return el.classList.contains("ly")
                })
                cd.insertBefore(ly, cd.querySelector(".ar"))
                ly.style.zIndex = "1"
                var dur = reduceMotion() || instant ? 0 : c["image-duration"] * 1000
                old.forEach(function (o) {
                    o.style.zIndex = "0"
                    if (!dur) return o.remove()
                    var a = o.animate([{ transform: "translateY(0%)" }, { transform: "translateY(-25%)" }], { duration: dur, easing: MORPH, fill: "forwards" })
                    a.onfinish = function () {
                        o.remove()
                    }
                })
                if (dur) ly.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0%)" }], { duration: dur, easing: MORPH })
                var im = ly.querySelector("img")
                if (im && !instant)
                    requestAnimationFrame(function () {
                        requestAnimationFrame(function () {
                            im.style.removeProperty("--s")
                        })
                    })
            }
            var setActive = function (i) {
                self._active = i
                Array.prototype.forEach.call(lis, function (li, k) {
                    li.classList.toggle("act", k === i)
                })
                nav.classList.toggle("has-act", i !== null)
                showLayer(false)
            }
            Array.prototype.forEach.call(links, function (a) {
                var i = +a.getAttribute("data-i")
                self._on(a, "mouseenter", function () { setActive(i) })
                self._on(a, "focus", function () { setActive(i) })
                self._on(a, "click", function () { if (c["close-on-click"]) close() })
            })
            this._on(ct, "mouseleave", function () {
                if (!c["keep-last"]) setActive(null)
            })
            if (cd) {
                this._on(cd, "mouseenter", function () { cd.classList.add("hov") })
                this._on(cd, "mouseleave", function () { cd.classList.remove("hov") })
                this._on(cd, "click", function () { if (c["close-on-click"]) close() })
            }

            // Load hover images early so they never show an empty box
            var preloaded = false
            var preload = function () {
                if (preloaded) return
                preloaded = true
                items.forEach(function (it) {
                    if (it.image) new Image().src = it.image
                })
            }

            // ---- Open and close ----
            var anims = []
            var stopAnims = function () {
                anims.forEach(function (a) { a.cancel() })
                anims = []
            }
            var block = function (e) {
                var scrollable = ct.scrollHeight > ct.clientHeight + 1
                if (scrollable && e.composedPath().indexOf(ct) !== -1) return
                e.preventDefault()
            }
            var open = function () {
                if (self._open) return
                self._open = true
                preload()
                measure()
                stopAnims()
                clearTimeout(self._t1)
                clearTimeout(self._t2)
                ov.classList.remove("closing", "open")
                ct.classList.remove("settled")
                if (!c["keep-last"]) setActive(null)
                layerKey = null
                showLayer(true)
                ov.classList.add("on")
                layout()
                linesToX(xLines, c, false)
                void ov.offsetWidth
                var still = reduceMotion()
                var d = still ? 0 : c.duration * 1000
                pn.style.clipPath = L.to
                anims.push(pn.animate([{ clipPath: L.from, backgroundColor: c["button-color"] }, { clipPath: L.to, backgroundColor: c["panel-color"] }], { duration: d, easing: MORPH }))
                anims.push(bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d * 0.6, fill: "forwards" }))
                ov.classList.add("open")
                linesToX(xLines, c, true)
                bar.classList.add("open", "hide")
                tg.setAttribute("aria-expanded", "true")
                self._t1 = setTimeout(function () {
                    if (self._open) x.focus({ preventScroll: true })
                }, 60)
                self._t2 = setTimeout(function () {
                    if (self._open) ct.classList.add("settled")
                }, still ? 0 : (base + items.length * c.stagger + 0.75) * 1000)
            }
            var close = function () {
                if (!self._open) return
                self._open = false
                clearTimeout(self._t2)
                measure()
                layout()
                var hadFocus = !!osr.activeElement
                ct.classList.remove("settled")
                ov.classList.remove("open")
                ov.classList.add("closing")
                linesToX(xLines, c, false)
                bar.classList.remove("open")
                tg.setAttribute("aria-expanded", "false")
                stopAnims()
                var still = reduceMotion()
                var d = still ? 0 : c.duration * 1000
                var pa = pn.animate([{ clipPath: L.to, backgroundColor: c["panel-color"] }, { clipPath: L.from, backgroundColor: c["button-color"] }], { duration: d * 0.85, delay: still ? 0 : 100, easing: MORPH, fill: "forwards" })
                anims.push(pa)
                anims.push(bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d * 0.8, delay: still ? 0 : 100, fill: "forwards" }))
                pa.onfinish = function () {
                    if (self._open) return
                    // The real button sits under the shrinking panel, so the swap is seamless
                    bar.classList.remove("hide")
                    ov.classList.remove("on", "closing")
                    stopAnims()
                    if (!c["keep-last"]) setActive(null)
                    if (hadFocus) tg.focus({ preventScroll: true })
                }
            }
            this._on(tg, "click", open)
            this._on(tg, "mouseenter", preload)
            this._on(tg, "focus", preload)
            this._on(tg, "touchstart", preload, { passive: true })
            this._on(x, "click", close)
            this._on(bd, "click", close)
            this._on(ov, "wheel", block, { passive: false })
            this._on(ov, "touchmove", block, { passive: false })
            this._on(document, "keydown", function (e) {
                if (!self._open) return
                if (e.key === "Escape") return close()
                if (e.key !== "Tab" || e.ctrlKey || e.metaKey) return
                // Move focus ourselves, so it goes round the menu and never
                // reaches the page behind it (Safari skips links otherwise).
                var stops = Array.prototype.slice.call(pn.querySelectorAll("a[href],button"))
                var at = stops.indexOf(osr.activeElement)
                var next = at < 0 ? (e.shiftKey ? stops.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length
                e.preventDefault()
                stops[next].focus()
            })
            this.open = open
            this.close = close
        }
    }

    customElements.define("morphing-menu", MorphingMenu)
})()
