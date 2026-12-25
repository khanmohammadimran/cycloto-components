/*!
 * Showreel Player — by Cycloto · https://cycloto.com
 * Version 1.0 · Dec 2026
 *
 * A video player for showreels, product films and hero videos. A short silent
 * clip loops on the page and a "Play reel" label follows the mouse. One click
 * opens the full video with sound, in a lightbox or right in place, with
 * controls in your own colors: play, skip back and forward, a progress bar
 * and volume you can drag, and full screen. Works with video files, YouTube
 * and Vimeo. No libraries needed.
 *
 * The preview only loads near the screen and pauses off screen. The full
 * video only loads when someone clicks, so a long film does not slow down
 * the page. YouTube and Vimeo links use their own controls.
 *
 * Accessibility: works with the keyboard (Space or K to play, arrows to skip,
 * M for sound, F for full screen, Escape to close). With "Reduce motion"
 * turned on the preview is a still picture and the label stays in the center.
 *
 * License: MIT · https://github.com/khanmohammadimran/cycloto-components
 */
;(function () {
    "use strict"
    if (typeof window === "undefined" || !window.customElements) return
    if (customElements.get("showreel-player")) return

    // ---------- Settings (HTML attribute → default) ----------
    var NUM = {
        "skip": 5, // seconds the back and forward buttons jump
        "auto-hide": 2.5, // seconds before the controls hide when the mouse stops
        "radius": 20, // px, rounded corners of the preview
        "player-radius": 16, // px, rounded corners of the video in the lightbox
        "label-size": 15, // px, text size of the label
        "circle-size": 112, // px, size of the label when shape is "circle"
    }
    var STR = {
        "video": "", // link to the silent preview clip (.mp4 or .webm); empty = demo clip
        "full": "", // the video that plays after the click: a file, YouTube or Vimeo link; empty = same as the preview
        "poster": "", // image shown while the video loads
        "ratio": "16/9", // shape of the preview, or "auto" to use the height you give the tag
        "fit": "cover", // "cover" fills the frame, "contain" shows the whole picture
        "open-in": "lightbox", // "lightbox" opens over the page, "inline" plays in place
        "label": "Play reel", // text on the label; empty = only the icon
        "label-move": "follow", // "follow" the mouse or stay in the "center"
        "shape": "pill", // "pill" or "circle"
        "label-fill": "#FFFFFF", // label background color
        "label-color": "#000000", // label text and icon color
        "accent": "#FFFFFF", // color of the progress and volume bars
        "controls-color": "#FFFFFF", // color of the buttons and time
        "backdrop": "rgba(0,0,0,.92)", // color behind the lightbox
        "font": "inherit", // font family of the label
    }
    var BOOL = {
        "show-icon": true, // play icon on the label
        "hide-cursor": true, // hide the mouse pointer while the label follows it
    }

    var DEMO = "https://framerusercontent.com/assets/nMJO5J1qFKVqVr2eyvxq9uXTI.mp4"
    var ICON = {
        play: "M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z",
        pause: "M6.5 5h4v14h-4zM13.5 5h4v14h-4z",
        sound: "M3 9v6h4l5 4V5L7 9H3zM14 7.97v8.06A4.5 4.5 0 0 0 16.5 12 4.5 4.5 0 0 0 14 7.97zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z",
        low: "M3 9v6h4l5 4V5L7 9H3zM14 7.97v8.06A4.5 4.5 0 0 0 16.5 12 4.5 4.5 0 0 0 14 7.97z",
        muted: "M3 9v6h4l5 4V5L7 9H3zM15.6 9.4 17 8l2 2 2-2 1.4 1.4-2 2 2 2L21 14.8l-2-2-2 2-1.4-1.4 2-2z",
        skip: "M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z",
        expand: "M4 9V4h5v2H6v3H4zm11-5h5v5h-2V6h-3V4zM4 15h2v3h3v2H4v-5zm14 3v-3h2v5h-5v-2h3z",
        shrink: "M7 4h2v5H4V7h3V4zm8 0h2v3h3v2h-5V4zM4 15h5v5H7v-3H4v-2zm11 0h5v2h-3v3h-2v-5z",
        close: "M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z",
    }

    var CSS =
        ":host{display:block;position:relative;width:100%;box-sizing:border-box}" +
        ":host([hidden]){display:none}" +
        ".frame{position:relative;width:100%;height:100%;overflow:hidden;background:#000;isolation:isolate}" +
        ".open{position:absolute;inset:0;width:100%;height:100%;border:0;margin:0;padding:0;background:none;color:inherit;display:block;cursor:pointer;border-radius:inherit;-webkit-tap-highlight-color:transparent}" +
        ".open:focus{outline:none}.open:focus-visible{box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}" +
        ".frame.on .open{display:none}" +
        ".frame.follow.nocursor .open{cursor:none}" +
        ".open video{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}" +
        ".label{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}" +
        ".label>span{display:flex;align-items:center;justify-content:center;box-sizing:border-box;gap:8px;padding:13px 20px 13px 16px;border-radius:999px;line-height:1;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 8px 30px rgba(0,0,0,.25);transition:transform .35s cubic-bezier(.2,.8,.2,1)}" +
        ".label.circle>span{flex-direction:column;gap:6px;padding:12px;text-align:center;white-space:normal}" +
        ".hover .label>span{transform:scale(1.06)}" +
        "svg{display:block;fill:currentColor}"

    var PLAYER_CSS =
        "svg{display:block;fill:currentColor}" +
        ".p{position:relative;width:100%;height:100%;background:#000;overflow:hidden;outline:none;color:var(--c);font:12px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}" +
        ".p.idle{cursor:none}" +
        ".p video,.p iframe,.hit{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}" +
        ".p.big video{object-fit:contain!important}" +
        ".p.fill{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483001}" +
        ".b{appearance:none;border:0;margin:0;padding:0;width:40px;height:40px;flex:0 0 auto;border-radius:50%;background:none;color:inherit;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
        ".b:focus{outline:none}.b:focus-visible,[role=slider]:focus-visible{outline:2px solid currentColor;outline-offset:2px}" +
        ".mid{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:36px;pointer-events:none;transition:opacity .3s}" +
        ".mid .b{pointer-events:auto;background:rgba(0,0,0,.5);width:56px;height:56px}.mid .main{width:76px;height:76px}" +
        ".mid svg{width:35px;height:35px}" +
        ".s{position:relative;display:block}.s i{display:block;transform-origin:50% 54%}.fwd svg{transform:scaleX(-1)}" +
        ".s b{position:absolute;left:0;right:0;top:54%;transform:translateY(-50%);text-align:center;font-size:10px;font-weight:700;line-height:1}.s b.long{font-size:8px}" +
        ".busy .main svg{visibility:hidden}" +
        ".spin{display:none;position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px;box-sizing:border-box;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:var(--c);pointer-events:none;animation:sr-spin .9s linear infinite}" +
        ".busy .spin{display:block}@keyframes sr-spin{to{transform:rotate(360deg)}}" +
        ".bar{position:absolute;left:0;right:0;bottom:0;padding:32px 12px 10px;display:flex;align-items:center;gap:4px;background:linear-gradient(to top,rgba(0,0,0,.65),rgba(0,0,0,0));transition:opacity .3s,transform .3s}" +
        ".idle .mid,.idle .bar,.idle .x{opacity:0;pointer-events:none}.idle .mid .b{pointer-events:none}.idle .bar{transform:translateY(8px)}" +
        ".time{padding:0 6px;white-space:nowrap;opacity:.9}" +
        "[role=slider]{position:relative;height:28px;cursor:pointer;touch-action:none;border-radius:4px}" +
        ".seek{flex:1 1 auto;min-width:40px;margin:0 8px}" +
        ".t{position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden}" +
        ".t i{position:absolute;inset:0;background:var(--a);transform-origin:0 50%;transform:scaleX(0)}" +
        ".k{position:absolute;top:50%;left:0;width:14px;height:14px;margin:-7px;border-radius:50%;background:var(--a);pointer-events:none}" +
        ".vol{display:flex;align-items:center;flex:0 0 auto}" +
        ".slide{width:0;opacity:0;overflow:hidden;transition:width .2s,opacity .2s}.vopen .slide{width:92px;opacity:1}" +
        ".v{width:72px;margin:0 10px}.v .k{width:12px;height:12px;margin:-6px}.v:focus-visible{outline-offset:-2px}" +
        ".x{width:44px;height:44px;position:absolute;top:12px;right:12px;background:rgba(0,0,0,.5);color:var(--c);transition:opacity .3s}" +
        ".small .mid{gap:20px}.small .mid .b{width:42px;height:42px}.small .mid .main{width:54px;height:54px}.small .mid svg{width:26px;height:26px}.small .s b{font-size:7.5px}.small .s b.long{font-size:6px}" +
        ".small .spin{width:30px;height:30px;margin:-15px}" +
        ".small .vopen .slide{width:76px}.small .v{width:56px}.small .vopening .time{display:none}" +
        "@media (prefers-reduced-motion:reduce){.bar,.slide,.mid{transition:none}}"

    var BOX_CSS =
        ".ov{--pad:clamp(16px,4vw,64px);position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:var(--pad);box-sizing:border-box;background:var(--bd)}" +
        ".box{width:min(100%,calc((100vh - 2*var(--pad))*var(--r)));width:min(100%,calc((100dvh - 2*var(--pad))*var(--r)));aspect-ratio:var(--r);overflow:hidden;background:#000;box-shadow:0 40px 120px rgba(0,0,0,.5)}" +
        ".ov>.x{top:16px;right:16px}"

    var clamp = function (v, a, b) {
        return Math.min(b, Math.max(a, v))
    }
    var media = function (q) {
        return !!(window.matchMedia && window.matchMedia(q).matches)
    }
    var reduced = function () {
        return media("(prefers-reduced-motion: reduce)")
    }
    var svg = function (d, size) {
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'
    }
    var clock = function (s) {
        if (!isFinite(s) || s < 0) s = 0
        var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60)
        return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x
    }
    var quiet = function (p) {
        if (p && p.catch) p.catch(function () {})
    }

    // A file, or the embed address of a YouTube / Vimeo link
    function resolve(link) {
        var yt = link.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/)
        if (yt) return { embed: "https://www.youtube-nocookie.com/embed/" + yt[1] + "?autoplay=1&rel=0&modestbranding=1&playsinline=1" }
        var vm = link.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([A-Za-z0-9]+))?/)
        if (vm) {
            var h = vm[2] || (link.match(/[?&]h=([A-Za-z0-9]+)/) || [])[1]
            return { embed: "https://player.vimeo.com/video/" + vm[1] + "?autoplay=1&title=0&byline=0&portrait=0&dnt=1" + (h ? "&h=" + h : "") }
        }
        return { file: link }
    }

    // ---------- The full player (used in the lightbox and in place) ----------
    // o: { full, poster, fit, skip, hide, inline, title, accent, color, close, aspect }
    function createPlayer(o) {
        var p = document.createElement("div")
        p.className = "p"
        p.tabIndex = -1
        p.style.setProperty("--a", o.accent)
        p.style.setProperty("--c", o.color)
        var X = o.inline ? '<button type="button" class="b x" aria-label="Close video">' + svg(ICON.close, 22) + "</button>" : ""
        var $ = function (s) {
            return p.querySelector(s)
        }
        var off = []
        var on = function (el, type, fn) {
            el.addEventListener(type, fn)
            off.push(function () {
                el.removeEventListener(type, fn)
            })
        }
        var destroy = function () {
            off.forEach(function (f) {
                f()
            })
            off = []
        }
        var inside = function (e) {
            return e.composedPath().indexOf(p) >= 0
        }

        if (o.full.embed) {
            p.innerHTML = '<iframe allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>' + X
            $("iframe").title = o.title
            $("iframe").src = o.full.embed
            if (X) on($(".x"), "click", o.close)
            on(window, "keydown", function (e) {
                if (e.key === "Escape" && (!o.inline || inside(e))) o.close()
            })
            return { el: p, start: function () { p.focus({ preventScroll: true }) }, destroy: destroy }
        }

        var n = o.skip
        var skipButton = function (cls, name) {
            return '<button type="button" class="b ' + cls + '" aria-label="' + name + " " + n + ' seconds"><span class="s" aria-hidden="true"><i>' + svg(ICON.skip, 35) + "</i><b" + (n > 99 ? ' class="long"' : "") + ">" + n + "</b></span></button>"
        }
        var slider = function (cls, name) {
            return '<div class="' + cls + '" role="slider" tabindex="0" aria-label="' + name + '" aria-valuemin="0"><div class="t"><i></i></div><div class="k"></div></div>'
        }
        p.innerHTML =
            '<video playsinline preload="auto"></video><div class="hit"></div>' +
            '<div class="mid">' + skipButton("back", "Back") + '<button type="button" class="b main"></button>' + skipButton("fwd", "Forward") + "</div>" +
            '<div class="spin"></div>' +
            '<div class="bar"><button type="button" class="b pp"></button><span class="time">0:00 / 0:00</span>' + slider("seek", "Seek") +
            '<div class="vol"><div class="slide">' + slider("v", "Volume") + '</div><button type="button" class="b mute"></button></div>' +
            '<button type="button" class="b full"></button></div>' + X

        var v = $("video"), bar = $(".seek"), vbar = $(".v"), vol = $(".vol")
        v.style.objectFit = o.fit
        if (o.poster) v.poster = o.poster
        v.src = o.full.file

        var playing = false, started = false, waiting = true, idle = false, fill = false
        var dragging = false, volDrag = false, volHover = false, volFocus = false
        var lastVolume = 1, shown = -1, raf = 0, idleTimer = 0, fullTimer = 0, touch = false

        // In a shadow root, document.fullscreenElement is the host; the root knows the real one.
        var isFull = function () {
            var r = p.getRootNode()
            return !!document.fullscreenElement && (r.fullscreenElement === undefined || r.fullscreenElement === p)
        }
        var setIcon = function (el, d, name, size) {
            if (el.d === d) return
            el.d = d
            el.innerHTML = svg(d, size || 20)
            el.setAttribute("aria-label", name)
        }
        var draw = function () {
            var level = v.muted ? 0 : v.volume
            var open = volHover || volFocus || volDrag
            p.classList.toggle("idle", idle && playing && !dragging && !volDrag)
            p.classList.toggle("busy", waiting && !(started && !playing))
            p.classList.toggle("big", fill || isFull())
            vol.classList.toggle("vopen", open)
            $(".bar").classList.toggle("vopening", open)
            setIcon($(".main"), playing ? ICON.pause : ICON.play, playing ? "Pause" : "Play", 36)
            setIcon($(".pp"), playing ? ICON.pause : ICON.play, playing ? "Pause" : "Play")
            setIcon($(".mute"), level === 0 ? ICON.muted : level < 0.5 ? ICON.low : ICON.sound, level === 0 ? "Turn sound on" : "Mute")
            setIcon($(".full"), fill || isFull() ? ICON.shrink : ICON.expand, fill || isFull() ? "Exit full screen" : "Full screen")
            vbar.querySelector("i").style.transform = "scaleX(" + level + ")"
            vbar.querySelector(".k").style.left = level * 100 + "%"
            vbar.setAttribute("aria-valuemax", 100)
            vbar.setAttribute("aria-valuenow", Math.round(level * 100))
            vbar.setAttribute("aria-valuetext", Math.round(level * 100) + "%")
        }
        var paint = function () {
            var d = v.duration || 0, r = d ? clamp(v.currentTime / d, 0, 1) : 0
            bar.querySelector("i").style.transform = "scaleX(" + r + ")"
            bar.querySelector(".k").style.left = r * 100 + "%"
            var s = Math.floor(v.currentTime) + "/" + d
            if (s === shown) return
            shown = s
            $(".time").textContent = clock(v.currentTime) + " / " + clock(d)
            bar.setAttribute("aria-valuemax", Math.round(isFinite(d) ? d : 0))
            bar.setAttribute("aria-valuenow", Math.round(v.currentTime))
            bar.setAttribute("aria-valuetext", clock(v.currentTime) + " of " + clock(d))
        }
        var loop = function () {
            paint()
            raf = playing ? requestAnimationFrame(loop) : 0
        }
        var wake = function () {
            clearTimeout(idleTimer)
            idleTimer = setTimeout(function () {
                idle = true
                draw()
            }, Math.max(1, o.hide) * 1000)
            if (idle) {
                idle = false
                draw()
            }
        }
        var toggle = function () {
            if (v.paused || v.ended) quiet(v.play())
            else v.pause()
            wake()
        }
        var seekBy = function (s) {
            if (!v.duration) return
            v.currentTime = clamp(v.currentTime + s, 0, v.duration)
            paint()
            wake()
        }
        var skip = function (dir) {
            var i = $(dir < 0 ? ".back i" : ".fwd i")
            if (i.animate && !reduced()) i.animate([{ transform: "rotate(" + dir * 50 + "deg)" }, { transform: "none" }], { duration: 350, easing: "cubic-bezier(.2,1.4,.4,1)" })
            seekBy(dir * n)
        }
        var setVolume = function (x) {
            x = Math.round(clamp(x, 0, 1) * 100) / 100
            v.volume = x
            v.muted = x === 0
            draw()
            wake()
        }
        var toggleMute = function () {
            v.muted = !v.muted
            if (!v.muted && v.volume === 0) v.volume = lastVolume
            draw()
            wake()
        }
        // Where real full screen is blocked (previews, some embeds), fill the whole window instead.
        var setFill = function (yes) {
            fill = yes
            if (typeof p.showPopover === "function") {
                if (yes) {
                    p.setAttribute("popover", "manual")
                    p.showPopover()
                } else if (p.hasAttribute("popover")) {
                    p.hidePopover()
                    p.removeAttribute("popover")
                }
            }
            p.classList.toggle("fill", yes)
            p.focus({ preventScroll: true })
            draw()
        }
        var toggleFull = function () {
            wake()
            if (fill) return setFill(false)
            if (document.fullscreenElement) return quiet(document.exitFullscreen())
            if (!p.requestFullscreen && v.webkitEnterFullscreen) return v.webkitEnterFullscreen() // iPhone
            if (window.self !== window.top || !p.requestFullscreen || !document.fullscreenEnabled) return setFill(true)
            var size = window.innerWidth + "x" + window.innerHeight
            var fallback = function () {
                clearTimeout(fullTimer)
                if (p.isConnected && !document.fullscreenElement) setFill(true)
            }
            // Some browsers say yes and then never answer
            clearTimeout(fullTimer)
            fullTimer = setTimeout(function () {
                if (size === window.innerWidth + "x" + window.innerHeight) fallback()
            }, 700)
            var r = p.requestFullscreen()
            if (r && r.catch) r.catch(fallback)
        }

        on(v, "play", function () {
            playing = started = true
            draw()
            wake()
            if (!raf) loop()
        })
        var stopped = function () {
            playing = false
            draw()
        }
        on(v, "pause", stopped)
        on(v, "ended", stopped)
        on(v, "waiting", function () {
            waiting = true
            draw()
        })
        var ready = function () {
            waiting = false
            draw()
        }
        on(v, "playing", ready)
        on(v, "canplay", ready)
        on(v, "error", ready)
        on(v, "volumechange", draw)
        on(v, "timeupdate", paint)
        on(v, "durationchange", paint)
        on(v, "loadedmetadata", function () {
            if (v.videoWidth && v.videoHeight && o.aspect) o.aspect(v.videoWidth / v.videoHeight)
        })

        on(p, "pointermove", function (e) {
            if (e.pointerType !== "touch") wake()
        })
        on(p, "focusin", wake)
        // Click the picture to play / pause. On touch, the first tap only shows the controls.
        on($(".hit"), "pointerdown", function (e) {
            touch = e.pointerType === "touch"
        })
        on($(".hit"), "click", function () {
            if (touch && p.classList.contains("idle")) wake()
            else toggle()
        })
        on($(".hit"), "dblclick", function () {
            if (!touch) toggleFull()
        })
        // A mouse click keeps the focus on the player, so Space still plays / pauses afterwards.
        on(p, "mousedown", function (e) {
            e.preventDefault()
            p.focus({ preventScroll: true })
        })
        on($(".main"), "click", toggle)
        on($(".pp"), "click", toggle)
        on($(".mute"), "click", toggleMute)
        on($(".full"), "click", toggleFull)
        on($(".back"), "click", function () {
            skip(-1)
        })
        on($(".fwd"), "click", function () {
            skip(1)
        })
        if (X) on($(".x"), "click", o.close)

        // Drag a bar: move(0..1) while the pointer is down
        var drag = function (el, start, move, end) {
            var active = false
            var at = function (e) {
                var r = el.getBoundingClientRect()
                if (r.width) move(clamp((e.clientX - r.left) / r.width, 0, 1))
            }
            var stop = function () {
                if (!active) return
                active = false
                end()
                draw()
            }
            on(el, "pointerdown", function (e) {
                el.setPointerCapture(e.pointerId)
                active = true
                start()
                at(e)
                draw()
                wake()
            })
            on(el, "pointermove", function (e) {
                if (active) at(e)
            })
            on(el, "pointerup", stop)
            on(el, "pointercancel", stop)
            on(el, "lostpointercapture", stop)
        }
        var remember = function () {
            if (!v.muted && v.volume > 0) lastVolume = v.volume
        }
        drag(bar, function () { dragging = true }, function (r) {
            if (!v.duration) return
            v.currentTime = r * v.duration
            paint()
        }, function () { dragging = false })
        drag(vbar, function () {
            remember()
            volDrag = true
        }, setVolume, function () {
            volDrag = false
            remember()
        })
        var keys = function (el, step, home, end) {
            on(el, "keydown", function (e) {
                var d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0
                if (d) step(d)
                else if (e.key === "Home") home()
                else if (e.key === "End") end()
                else return
                e.preventDefault()
            })
        }
        keys(bar, function (d) { seekBy(d * n) }, function () { seekBy(-1e9) }, function () { seekBy(1e9) })
        keys(vbar, function (d) {
            remember()
            setVolume((v.muted ? 0 : v.volume) + d * 0.05)
        }, function () {
            remember()
            setVolume(0)
        }, function () { setVolume(1) })

        on(vol, "pointerenter", function (e) {
            if (e.pointerType === "touch") return
            volHover = true
            draw()
        })
        on(vol, "pointerleave", function () {
            volHover = false
            draw()
        })
        on(vol, "focusin", function (e) {
            volFocus = e.target.matches(":focus-visible")
            draw()
        })
        on(vol, "focusout", function () {
            volFocus = false
            draw()
        })
        on(document, "fullscreenchange", function () {
            clearTimeout(fullTimer)
            draw()
        })
        on(window, "keydown", function (e) {
            if (o.inline && !inside(e)) return
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
            var t = e.composedPath()[0]
            var k = e.key.toLowerCase()
            if (k === " " || k === "k") {
                if (k === " " && t && t.tagName === "BUTTON") return
                toggle()
            } else if (k === "arrowleft") skip(-1)
            else if (k === "arrowright") skip(1)
            else if (k === "m") toggleMute()
            else if (k === "f") toggleFull()
            else if (k === "escape") {
                if (fill) setFill(false)
                else if (!document.fullscreenElement) o.close()
                else return
            } else return
            e.preventDefault()
            wake()
        })
        if (typeof ResizeObserver !== "undefined") {
            var ro = new ResizeObserver(function () {
                p.classList.toggle("small", p.clientWidth < 520)
            })
            ro.observe(p)
            off.push(function () {
                ro.disconnect()
            })
        }
        draw()

        return {
            el: p,
            // Start with sound (the visitor just clicked). If the browser refuses, start muted.
            start: function () {
                p.focus({ preventScroll: true })
                var r = v.play()
                if (r && r.catch)
                    r.catch(function () {
                        if (!p.isConnected) return
                        v.muted = true
                        quiet(v.play())
                    })
            },
            destroy: function () {
                destroy()
                cancelAnimationFrame(raf)
                clearTimeout(idleTimer)
                clearTimeout(fullTimer)
                if (isFull()) quiet(document.exitFullscreen())
                v.pause()
                v.removeAttribute("src")
                v.load()
            },
        }
    }

    // ---------- The tag ----------
    class ShowreelPlayer extends HTMLElement {
        static get observedAttributes() {
            return Object.keys(NUM).concat(Object.keys(STR), Object.keys(BOOL))
        }

        get(name) {
            var a = this.getAttribute(name)
            if (name in NUM) {
                var x = parseFloat(a)
                return isFinite(x) ? x : NUM[name]
            }
            if (name in BOOL) return a === null ? BOOL[name] : a !== "false" && a !== "0"
            // label="" means no text; other empty settings use their default
            return a === null || (a.trim() === "" && name !== "label") ? STR[name] : a.trim()
        }

        connectedCallback() {
            if (!this.shadowRoot) this.attachShadow({ mode: "open" })
            this.build()
        }

        disconnectedCallback() {
            this.clean()
        }

        attributeChangedCallback(name, a, b) {
            if (a === b || !this.isConnected || !this.shadowRoot || this.queued) return
            var self = this
            this.queued = true
            Promise.resolve().then(function () {
                self.queued = false
                if (self.isConnected) self.build()
            })
        }

        clean() {
            this.closePlayer(true)
            ;(this.off || []).forEach(function (f) {
                f()
            })
            this.off = []
            cancelAnimationFrame(this.raf)
            this.raf = 0
        }

        build() {
            this.clean()
            var self = this
            var g = function (n) {
                return self.get(n)
            }
            var off = this.off
            var on = function (el, type, fn) {
                el.addEventListener(type, fn)
                off.push(function () {
                    el.removeEventListener(type, fn)
                })
            }
            var still = reduced()
            var label = g("label"), circle = g("shape") === "circle"
            var root = this.shadowRoot
            root.innerHTML =
                "<style>" + CSS + PLAYER_CSS + '</style><div class="frame"><button type="button" class="open"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>' +
                (label || g("show-icon") ? '<span class="label' + (circle ? " circle" : "") + '" aria-hidden="true"><span>' + (g("show-icon") ? svg(ICON.play, circle ? 20 : 14) : "") + "<span></span></span></span>" : "") +
                "</button></div>"
            var frame = (this.frame = root.querySelector(".frame"))
            var open = (this.trigger = root.querySelector(".open"))
            var v = root.querySelector("video")
            var lab = root.querySelector(".label")
            if (g("ratio") !== "auto") frame.style.aspectRatio = g("ratio")
            frame.style.borderRadius = g("radius") + "px"
            open.setAttribute("aria-label", label || "Play video")
            if (g("open-in") !== "inline") open.setAttribute("aria-haspopup", "dialog")
            if (lab) {
                var box = lab.firstChild
                box.style.background = g("label-fill")
                box.style.color = g("label-color")
                box.style.fontFamily = g("font")
                box.style.fontSize = g("label-size") + "px"
                if (circle) box.style.width = box.style.height = g("circle-size") + "px"
                if (label) box.lastChild.textContent = label
                else box.lastChild.remove()
            }

            // The preview: loads near the screen, plays only while visible
            var src = g("video") || DEMO, visible = false
            v.muted = v.defaultMuted = true
            v.style.objectFit = g("fit")
            if (g("poster")) v.poster = g("poster")
            this.sync = function () {
                if (visible && !v.src) {
                    v.preload = still ? "metadata" : "auto"
                    v.src = still ? src + "#t=0.1" : src
                }
                if (visible && !still && !self.player) quiet(v.play())
                else v.pause()
            }
            if (typeof IntersectionObserver === "undefined") {
                visible = true
                this.sync()
            } else {
                var io = new IntersectionObserver(function (en) {
                    visible = en[en.length - 1].isIntersecting
                    self.sync()
                }, { rootMargin: "200px" })
                io.observe(this)
                off.push(function () {
                    io.disconnect()
                })
            }

            on(open, "click", function () {
                self.openPlayer(src)
            })
            on(open, "pointerleave", function () {
                frame.classList.remove("hover")
            })
            on(open, "pointermove", function (e) {
                if (e.pointerType !== "touch") frame.classList.add("hover")
            })

            // The label that follows the mouse
            if (!lab || g("label-move") !== "follow" || still || !media("(hover: hover) and (pointer: fine)") || typeof ResizeObserver === "undefined") return
            frame.classList.add("follow")
            if (g("hide-cursor")) frame.classList.add("nocursor")
            var x = 0, y = 0, tx = 0, ty = 0, w = 0, h = 0, lw = 0, lh = 0, hovering = false
            var place = function () {
                lab.style.transform = "translate3d(" + (x - lw / 2) + "px," + (y - lh / 2) + "px,0)"
            }
            var tick = function () {
                x += (tx - x) * 0.16
                y += (ty - y) * 0.16
                var done = Math.abs(tx - x) + Math.abs(ty - y) < 0.3
                if (done) {
                    x = tx
                    y = ty
                }
                place()
                self.raf = done ? 0 : requestAnimationFrame(tick)
            }
            var aim = function (ax, ay, now) {
                var m = 12
                tx = w > lw + m * 2 ? clamp(ax, lw / 2 + m, w - lw / 2 - m) : w / 2
                ty = h > lh + m * 2 ? clamp(ay, lh / 2 + m, h - lh / 2 - m) : h / 2
                if (now) {
                    x = tx
                    y = ty
                    place()
                } else if (!self.raf) self.raf = requestAnimationFrame(tick)
            }
            lab.style.left = lab.style.top = "0"
            var ro = new ResizeObserver(function () {
                if (!open.clientWidth) return
                w = open.clientWidth
                h = open.clientHeight
                lw = lab.offsetWidth
                lh = lab.offsetHeight
                if (!hovering) aim(w / 2, h / 2, true)
            })
            ro.observe(open)
            ro.observe(lab)
            off.push(function () {
                ro.disconnect()
            })
            on(open, "pointermove", function (e) {
                if (e.pointerType === "touch") return
                var r = open.getBoundingClientRect()
                hovering = true
                aim(((e.clientX - r.left) * w) / r.width, ((e.clientY - r.top) * h) / r.height)
            })
            on(open, "pointerleave", function () {
                hovering = false
                aim(w / 2, h / 2)
            })
        }

        openPlayer(src) {
            if (this.player) return
            var self = this
            var inline = this.get("open-in") === "inline"
            var title = this.get("label") || "Video"
            var overlay = null
            var player = (this.player = createPlayer({
                full: resolve(this.get("full") || src),
                poster: this.get("poster"),
                fit: inline ? this.get("fit") : "contain",
                skip: Math.max(1, Math.round(this.get("skip"))),
                hide: this.get("auto-hide"),
                inline: inline,
                title: title,
                accent: this.get("accent"),
                color: this.get("controls-color"),
                close: function () {
                    self.closePlayer()
                },
                aspect: function (a) {
                    if (overlay) overlay.style.setProperty("--r", a)
                },
            }))
            this.sync()
            if (inline) {
                this.frame.classList.add("on")
                this.frame.appendChild(player.el)
            } else {
                // The lightbox lives at the end of the page, so no parent can clip it
                var host = (this.host = document.createElement("div"))
                var root = host.attachShadow({ mode: "open" })
                root.innerHTML = "<style>" + PLAYER_CSS + BOX_CSS + '</style><div class="ov" role="dialog" aria-modal="true"><div class="box"></div><button type="button" class="b x" aria-label="Close video">' + svg(ICON.close, 22) + "</button></div>"
                overlay = root.querySelector(".ov")
                var box = root.querySelector(".box")
                overlay.setAttribute("aria-label", title)
                overlay.style.setProperty("--bd", this.get("backdrop"))
                overlay.style.setProperty("--c", this.get("controls-color"))
                overlay.style.setProperty("--r", 16 / 9)
                box.style.borderRadius = this.get("player-radius") + "px"
                box.appendChild(player.el)
                document.body.appendChild(host)
                var html = document.documentElement
                this.scroll = html.style.overflow
                html.style.overflow = "hidden"
                overlay.addEventListener("click", function (e) {
                    if (e.target === overlay) self.closePlayer()
                })
                overlay.lastChild.addEventListener("click", function () {
                    self.closePlayer()
                })
                // Keep Tab inside the lightbox
                overlay.addEventListener("keydown", function (e) {
                    if (e.key !== "Tab") return
                    var items = overlay.querySelectorAll("button,[tabindex='0'],iframe")
                    var first = items[0], last = items[items.length - 1], a = root.activeElement
                    if (e.shiftKey && (a === first || a === player.el)) last.focus()
                    else if (!e.shiftKey && a === last) first.focus()
                    else return
                    e.preventDefault()
                })
                if (overlay.animate && !reduced()) {
                    overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease" })
                    box.animate([{ transform: "translateY(24px) scale(.9)" }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.9,.3,1)" })
                }
            }
            player.start()
            this.dispatchEvent(new CustomEvent("showreel-open", { bubbles: true }))
        }

        closePlayer(instant) {
            var player = this.player, host = this.host
            if (!player) return
            this.player = this.host = null
            player.destroy()
            if (host) {
                document.documentElement.style.overflow = this.scroll
                var ov = host.shadowRoot.querySelector(".ov")
                if (instant || reduced() || !ov.animate) host.remove()
                else {
                    ov.style.pointerEvents = "none"
                    ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }).onfinish = function () {
                        host.remove()
                    }
                }
            } else {
                player.el.remove()
                this.frame.classList.remove("on")
            }
            if (instant) return
            this.sync()
            this.trigger.focus({ preventScroll: true })
            this.dispatchEvent(new CustomEvent("showreel-close", { bubbles: true }))
        }
    }

    customElements.define("showreel-player", ShowreelPlayer)
})()
