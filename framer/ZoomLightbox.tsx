import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
    motion,
    animate,
    useMotionValue,
    useTransform,
    useReducedMotion,
    AnimatePresence,
    type MotionValue,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// Zoom Lightbox by Cycloto (https://cycloto.com)
// A grid of images and videos. Click one and it grows from its spot on the
// page to full screen; close it and it shrinks back into place. Arrows,
// keyboard keys (left, right, Esc), a counter and a thumbnails strip move
// between them; captions show underneath; the backdrop can be a soft blurred
// copy of the open image.
// Touch, mouse and pen: swipe sideways to move, swipe down to close, pinch,
// scroll or double-click/double-tap to zoom, and drag a zoomed image around.
// Videos: upload, .mp4 link, YouTube or Vimeo (they play with sound).
// Page mode: instead of its own grid, the lightbox opens images already on the
// page, such as a CMS Collection List: name each item's layer "Lightbox Item"
// (and an optional text layer inside it "Caption").

interface ImageValue {
    src?: string
    srcSet?: string
    alt?: string
}

interface Item {
    image?: ImageValue
    caption?: string
    video?: string
    videoLink?: string
}

interface Props {
    source: "list" | "page"
    layerName: string
    captionLayer: string
    items: Item[]
    columns: number
    gap: number
    ratio: string
    thumbRadius: number
    opening: "grow" | "fade"
    duration: number
    imageRadius: number
    zoom: boolean
    maxZoom: number
    backdropStyle: "blur" | "color"
    backdrop: string
    backdropOpacity: number
    counter: boolean
    arrows: boolean
    thumbnails: boolean
    captions: boolean
    loop: boolean
    buttonColor: string
    iconColor: string
    font: any
    textColor: string
    style?: React.CSSProperties
}

type Rect = { x: number; y: number; w: number; h: number }
type Phase = "closed" | "opening" | "open" | "closing"
type Video = { kind: "file" | "embed"; src: string; thumb?: string; aspect?: number }

const IMG = "https://framerusercontent.com/images/"

// Demo content, used only when the Images list is empty.
const DEFAULT_ITEMS: Item[] = [
    { image: { src: IMG + "iy4MEgcbMMzbcyXMIfS3SscHE.png", alt: "Rainbow ribbon light sculpture in a grey gallery" }, caption: "Ribbon of light" },
    { image: { src: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake" }, caption: "Still water" },
    { image: { src: IMG + "i3c0zjA3mltUEhHUQVnAk9jPiOE.png", alt: "Silhouette standing in a portal of blue light" }, caption: "Blue portal" },
    { image: { src: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur" }, caption: "City rush" },
    { video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", image: { alt: "Slowly moving waves of orange, pink and teal" }, caption: "Colour waves (video)" },
    { image: { src: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background" }, caption: "In motion" },
]

const EASE = [0.32, 0.72, 0, 1] as const
const PHONE = 810

// Works out what kind of video an item has: an uploaded/linked file, or a
// YouTube or Vimeo player.
function videoOf(it: Item): Video | null {
    if (it.video) return { kind: "file", src: it.video }
    const u = (it.videoLink || "").trim()
    if (!u) return null
    const yt = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/)
    if (yt) {
        return {
            kind: "embed",
            src: "https://www.youtube-nocookie.com/embed/" + yt[1] + "?autoplay=1&rel=0&modestbranding=1&playsinline=1",
            thumb: "https://i.ytimg.com/vi/" + yt[1] + "/hqdefault.jpg",
            aspect: /shorts\//.test(u) ? 9 / 16 : 16 / 9,
        }
    }
    const vm = u.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([A-Za-z0-9]+))?/)
    if (vm) {
        const h = vm[2] || (u.match(/[?&]h=([A-Za-z0-9]+)/) || [])[1]
        return {
            kind: "embed",
            src: "https://player.vimeo.com/video/" + vm[1] + "?autoplay=1&title=0&byline=0&portrait=0&dnt=1" + (h ? "&h=" + h : ""),
            aspect: 16 / 9,
        }
    }
    return { kind: "file", src: u }
}

// ---- Page mode helpers ----
interface PageEl {
    el: HTMLElement // the layer named "Lightbox Item"
    media: HTMLElement // the image or video inside it
}

const byName = (name: string) => '[data-framer-name="' + String(name).replace(/["\\]/g, "\\$&") + '"]'

// Finds every layer with the given name on the page (outermost only) and reads
// its image or video, plus the caption text if there is one.
function scanPage(layerName: string, captionLayer: string): { els: PageEl[]; items: Item[] } {
    const found = Array.from(document.querySelectorAll<HTMLElement>(byName(layerName)))
    const tops = found.filter((el) => !found.some((o) => o !== el && o.contains(el)))
    const els: PageEl[] = []
    const items: Item[] = []
    tops.forEach((el) => {
        const media = el.querySelector<HTMLElement>("img, video")
        if (!media) return
        const capEl = captionLayer ? el.querySelector<HTMLElement>(byName(captionLayer)) : null
        const caption = capEl ? (capEl.textContent || "").trim() : ""
        if (media.tagName === "VIDEO") {
            const v = media as HTMLVideoElement
            const src = v.currentSrc || v.src || (v.querySelector("source") as HTMLSourceElement | null)?.src || ""
            if (!src) return
            items.push({ video: src, image: { src: v.poster || undefined, alt: v.getAttribute("aria-label") || "" }, caption })
        } else {
            const img = media as HTMLImageElement
            if (!img.currentSrc && !img.src) return
            items.push({ image: { src: img.src, srcSet: img.srcset || undefined, alt: img.alt || "" }, caption })
        }
        els.push({ el, media })
    })
    return { els, items }
}

// The rounded corners of an image on the page (from the image or the frame
// around it), so the open animation starts with the same shape.
function radiusOf(media: HTMLElement, stop: HTMLElement) {
    let node: HTMLElement | null = media
    while (node) {
        const r = parseFloat(getComputedStyle(node).borderTopLeftRadius)
        if (r > 0) return r
        if (node === stop) break
        node = node.parentElement
    }
    return 0
}

function posterOf(it: Item) {
    const v = videoOf(it)
    return (it.image && it.image.src) || (v && v.thumb) || ""
}

// The biggest box with the image's shape that fits on screen, leaving room
// for the buttons, captions and thumbnails.
function fitRect(aspect: number, vw: number, vh: number, bottom: number): Rect {
    const phone = vw < PHONE
    const side = phone ? 16 : 104
    const top = phone ? 64 : 76
    const maxW = Math.max(vw - side * 2, 40)
    const maxH = Math.max(vh - top - bottom, 40)
    let w = maxW
    let h = w / aspect
    if (h > maxH) {
        h = maxH
        w = h * aspect
    }
    return { x: (vw - w) / 2, y: top + (maxH - h) / 2, w, h }
}

function viewport() {
    const d = document.documentElement
    return { w: d.clientWidth || window.innerWidth, h: d.clientHeight || window.innerHeight }
}

// Animates several values together and calls done() once all have finished.
function tweenAll(pairs: [MotionValue<number>, number][], duration: number, done: () => void) {
    if (duration <= 0) {
        pairs.forEach(([mv, to]) => mv.set(to))
        done()
        return [] as { stop: () => void }[]
    }
    let left = pairs.length
    return pairs.map(([mv, to]) =>
        animate(mv, to, {
            duration,
            ease: EASE as any,
            onComplete: () => {
                left -= 1
                if (left === 0) done()
            },
        })
    )
}

const fill: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    userSelect: "none",
    WebkitUserSelect: "none",
}

// What shows inside the open box. Images: the already-loaded grid image shows
// at once and the sharper full-size image fades in on top. Videos: a still
// frame while the box flies, the real player ("live") once it has arrived.
function Media(p: { item: Item; low?: string; live: boolean; onAspect: (a: number) => void }) {
    const { item, low, live, onAspect } = p
    const image = item.image || {}
    const v = videoOf(item)
    const [ready, setReady] = useState(false)

    if (v) {
        const poster = posterOf(item)
        const label = image.alt || item.caption || "Video"
        if (live && v.kind === "embed") {
            return (
                <iframe
                    src={v.src}
                    title={label}
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                    style={{ ...fill, border: 0, background: "#000" }}
                />
            )
        }
        if (live) {
            return (
                <video
                    src={v.src}
                    poster={poster || undefined}
                    aria-label={label}
                    controls
                    autoPlay
                    playsInline
                    onLoadedMetadata={(e) => {
                        const t = e.currentTarget
                        if (t.videoWidth && t.videoHeight) onAspect(t.videoWidth / t.videoHeight)
                    }}
                    style={{ ...fill, objectFit: "contain", background: "#000" }}
                />
            )
        }
        if (low || poster) return <img src={low || poster} alt="" aria-hidden="true" draggable={false} style={fill} />
        if (v.kind === "file") return <video src={v.src + "#t=0.1"} muted playsInline preload="auto" aria-hidden="true" style={fill} />
        return <div style={{ ...fill, background: "#000" }} />
    }

    return (
        <>
            {low ? <img src={low} alt="" aria-hidden="true" draggable={false} style={fill} /> : null}
            <img
                src={image.src}
                srcSet={image.srcSet}
                sizes="100vw"
                alt={image.alt || item.caption || ""}
                draggable={false}
                onLoad={(e) => {
                    setReady(true)
                    const t = e.currentTarget
                    if (t.naturalWidth && t.naturalHeight) onAspect(t.naturalWidth / t.naturalHeight)
                }}
                style={{ ...fill, opacity: ready || !low ? 1 : 0, transition: "opacity 0.25s ease" }}
            />
        </>
    )
}

function Icon(p: { d: string; color: string }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: "block" }}>
            <path d={p.d} stroke={p.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

// Round play sign shown on video thumbnails.
function PlayBadge(p: { size: number; color: string; background: string }) {
    return (
        <span
            aria-hidden="true"
            style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: p.size,
                height: p.size,
                marginLeft: -p.size / 2,
                marginTop: -p.size / 2,
                borderRadius: "50%",
                background: p.background,
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
            }}
        >
            <svg width={p.size * 0.4} height={p.size * 0.4} viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block", marginLeft: p.size * 0.04 }}>
                <path d="M7 4.5v15l13-7.5z" fill={p.color} />
            </svg>
        </span>
    )
}

// The open image's own position and zoom, so an image that is leaving keeps
// its place while the next one comes in.
interface SlideCtl {
    px: MotionValue<number>
    py: MotionValue<number>
    z: MotionValue<number>
    el: HTMLDivElement | null
}

function Slide(p: {
    item: Item
    low?: string
    rect: Rect
    radius: number
    dir: number
    cursor: string
    reduceMotion: boolean
    ctlRef: React.MutableRefObject<SlideCtl | null>
    onAspect: (a: number) => void
}) {
    const px = useMotionValue(0)
    const py = useMotionValue(0)
    const z = useMotionValue(1)
    const inner = useRef<HTMLDivElement>(null)
    useEffect(() => {
        p.ctlRef.current = { px, py, z, el: inner.current }
    }, [])
    return (
        <motion.div
            custom={p.dir}
            variants={{
                enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -60, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: p.reduceMotion ? 0 : 0.35, ease: EASE as any }}
            style={{
                position: "absolute",
                left: p.rect.x,
                top: p.rect.y,
                width: p.rect.w,
                height: p.rect.h,
                pointerEvents: "none",
            }}
        >
            <motion.div
                ref={inner}
                style={{
                    position: "absolute",
                    inset: 0,
                    x: px,
                    y: py,
                    scale: z,
                    borderRadius: p.radius,
                    overflow: "hidden",
                    cursor: p.cursor,
                    pointerEvents: "auto",
                }}
            >
                <Media item={p.item} low={p.low} live onAspect={p.onAspect} />
            </motion.div>
        </motion.div>
    )
}

/**
 * Zoom Lightbox
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function ZoomLightbox(props: Props) {
    const {
        source = "list",
        layerName = "Lightbox Item",
        captionLayer = "Caption",
        items = [],
        columns = 3,
        gap = 12,
        ratio = "4 / 3",
        thumbRadius = 12,
        opening = "grow",
        duration = 0.55,
        imageRadius = 8,
        zoom = true,
        maxZoom = 3,
        backdropStyle = "blur",
        backdrop = "#000000",
        backdropOpacity = 92,
        counter = true,
        arrows = true,
        thumbnails = true,
        captions = true,
        loop = true,
        buttonColor = "rgba(38, 38, 44, 0.72)",
        iconColor = "#FFFFFF",
        font,
        textColor = "#FFFFFF",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()

    const fromPage = source === "page"
    const pageEls = useRef<PageEl[]>([])
    const [pageItems, setPageItems] = useState<Item[]>([])

    const picked = (items || []).filter(
        (it) => it && ((it.image && it.image.src) || it.video || (it.videoLink && it.videoLink.trim()))
    )
    const list = fromPage ? pageItems : picked.length ? picked : DEFAULT_ITEMS
    const count = list.length
    const cols = Math.max(1, Math.round(columns || 1))
    const thumbsOn = thumbnails && count > 1
    const hasCaptions = captions && list.some((it) => it.caption && it.caption.trim())

    const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
    const dialogRef = useRef<HTMLDivElement>(null)
    const closeRef = useRef<HTMLButtonElement>(null)
    const stripRef = useRef<HTMLDivElement>(null)
    const lowSrc = useRef<Record<number, string>>({})
    const running = useRef<{ stop: () => void }[]>([])
    const busy = useRef(false)
    const returnFocus = useRef<HTMLElement | null>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const ctl = useRef<SlideCtl | null>(null)
    const box = useRef<Rect>({ x: 0, y: 0, w: 1, h: 1 })
    const gAnims = useRef<{ stop: () => void }[]>([])
    const pts = useRef(new Map<number, { x: number; y: number }>())
    const g = useRef<any>({ mode: "none" })
    const lastTap = useRef({ t: 0, x: 0, y: 0 })

    const [index, setIndex] = useState<number | null>(null)
    const [phase, setPhase] = useState<Phase>("closed")
    const [dir, setDir] = useState(1)
    const [aspects, setAspects] = useState<Record<number, number>>({})
    const [vAspects, setVAspects] = useState<Record<number, number>>({})
    const [vp, setVp] = useState({ w: 1200, h: 800 })
    const [zoomed, setZoomed] = useState(false)
    const vpRef = useRef(vp)
    vpRef.current = vp

    const stopGestures = () => {
        gAnims.current.forEach((a) => a.stop())
        gAnims.current = []
    }

    // The flying image used while opening and closing.
    const fx = useMotionValue(0)
    const fy = useMotionValue(0)
    const fw = useMotionValue(0)
    const fh = useMotionValue(0)
    const fr = useMotionValue(0)
    const fo = useMotionValue(1)
    const fs = useMotionValue(1)
    // 0 = lightbox hidden, 1 = fully shown (backdrop and buttons).
    const shown = useMotionValue(0)
    const dim = (Math.min(Math.max(backdropOpacity, 0), 100) / 100) * (backdropStyle === "blur" ? 0.7 : 1)
    const backdropOpacityMV = useTransform(shown, (v: number) => v * dim)

    const speed = reduceMotion ? 0 : Math.max(duration, 0.1)
    const grows = opening === "grow" && !reduceMotion

    // Room kept free at the bottom for the thumbnails (or phone arrows) and captions.
    const layout = (vw: number) => {
        const phone = vw < PHONE
        const row = thumbsOn ? (phone ? 68 : 72) : phone && arrows && count > 1 ? 68 : 0
        const cap = hasCaptions ? 44 : 0
        return { phone, row, cap, bottom: Math.max(phone ? 24 : 76, row + cap + 20) }
    }

    const isVideo = (i: number | null) => i !== null && !!list[i] && !!videoOf(list[i])

    // Where each item sits on the page: a grid tile, or (page mode) the image
    // inside a "Lightbox Item" layer.
    const anchorOf = (i: number): HTMLElement | null =>
        fromPage ? (pageEls.current[i] ? pageEls.current[i].media : null) : thumbRefs.current[i] || null
    const imgOf = (a: HTMLElement | null) =>
        a ? (a.tagName === "IMG" ? (a as HTMLImageElement) : a.querySelector("img")) : null
    const startRadius = (i: number) => {
        if (!fromPage) return thumbRadius
        const p = pageEls.current[i]
        return p ? radiusOf(p.media, p.el) : 0
    }

    const aspectFor = (i: number) => {
        const v = videoOf(list[i])
        if (v) {
            if (v.aspect) return v.aspect
            if (vAspects[i]) return vAspects[i]
            const a = anchorOf(i)
            const ve = a && a.tagName === "VIDEO" ? (a as HTMLVideoElement) : null
            return ve && ve.videoWidth ? ve.videoWidth / ve.videoHeight : 16 / 9
        }
        if (aspects[i]) return aspects[i]
        const img = imgOf(anchorOf(i))
        if (img && img.naturalWidth && img.naturalHeight) return img.naturalWidth / img.naturalHeight
        return 1.5
    }

    const rectFor = (i: number, v: { w: number; h: number }) => fitRect(aspectFor(i), v.w, v.h, layout(v.w).bottom)

    const saveAspect = (i: number, a: number) => {
        const set = isVideo(i) ? setVAspects : setAspects
        set((prev) => (Math.abs((prev[i] || 0) - a) < 0.001 ? prev : { ...prev, [i]: a }))
    }

    const stopRunning = () => {
        running.current.forEach((c) => c.stop())
        running.current = []
    }

    const openAt = (i: number) => {
        if (isStatic || busy.current || index !== null) return
        const btn = anchorOf(i)
        if (!btn) return
        const r = btn.getBoundingClientRect()
        const r0 = startRadius(i)
        // Remember every grid image that has already loaded, so the open view
        // (and the blurred backdrop) can show it at once.
        list.forEach((_, k) => {
            const im = imgOf(anchorOf(k))
            if (im && im.currentSrc) lowSrc.current[k] = im.currentSrc
        })
        const v = viewport()
        const t = rectFor(i, v)
        stopRunning()
        busy.current = true
        setVp(v)
        setDir(1)
        setIndex(i)
        setPhase("opening")
        if (grows) {
            fx.set(r.left)
            fy.set(r.top)
            fw.set(r.width)
            fh.set(r.height)
            fr.set(r0)
            fo.set(1)
            fs.set(1)
        } else {
            fx.set(t.x)
            fy.set(t.y)
            fw.set(t.w)
            fh.set(t.h)
            fr.set(imageRadius)
            fo.set(0)
            fs.set(0.94)
        }
        shown.set(0)
        running.current = tweenAll(
            [
                [fx, t.x],
                [fy, t.y],
                [fw, t.w],
                [fh, t.h],
                [fr, imageRadius],
                [fo, 1],
                [fs, 1],
                [shown, 1],
            ],
            speed,
            () => {
                busy.current = false
                setPhase("open")
            }
        )
    }

    const close = () => {
        if (busy.current || index === null) return
        const i = index
        // Start from where the image is now (it may be zoomed or dragged down).
        const c = phase === "open" ? ctl.current : null
        const now = c && c.el ? c.el.getBoundingClientRect() : null
        const s = now && now.width > 0 ? { x: now.left, y: now.top, w: now.width, h: now.height } : rectFor(i, vp)
        stopGestures()
        fx.set(s.x)
        fy.set(s.y)
        fw.set(s.w)
        fh.set(s.h)
        fr.set(imageRadius * (c ? c.z.get() : 1))
        fo.set(1)
        fs.set(1)
        const btn = anchorOf(i)
        const r = btn ? btn.getBoundingClientRect() : null
        const r0 = startRadius(i)
        // Fly back only when the image's spot is on screen; otherwise fade out.
        const onScreen = !!r && r.width > 0 && r.bottom > 0 && r.top < vp.h && r.right > 0 && r.left < vp.w
        stopRunning()
        busy.current = true
        setPhase("closing")
        const pairs: [MotionValue<number>, number][] =
            grows && onScreen && r
                ? [
                      [fx, r.left],
                      [fy, r.top],
                      [fw, r.width],
                      [fh, r.height],
                      [fr, r0],
                      [shown, 0],
                  ]
                : [
                      [fo, 0],
                      [fs, 0.94],
                      [shown, 0],
                  ]
        running.current = tweenAll(pairs, grows && onScreen ? speed : speed * 0.7, () => {
            busy.current = false
            returnFocus.current = fromPage ? (pageEls.current[i] ? pageEls.current[i].el : null) : btn
            setPhase("closed")
            setIndex(null)
        })
    }

    const canGo = (d: number) => {
        if (index === null) return false
        if (loop) return count > 1
        const n = index + d
        return n >= 0 && n < count
    }

    const go = (d: number) => {
        if (index === null || phase !== "open" || busy.current || !canGo(d)) return
        stopGestures()
        setDir(d)
        setIndex((index + d + count) % count)
    }

    const jumpTo = (i: number) => {
        if (index === null || i === index || phase !== "open" || busy.current) return
        stopGestures()
        setDir(i > index ? 1 : -1)
        setIndex(i)
    }

    const isOpen = index !== null

    // ---- Zoom and gestures ----
    const maxZ = Math.max(1.5, maxZoom || 3)
    const clampZ = (v: number) => Math.min(Math.max(v, 1), maxZ)
    const canZoom = zoom && !isVideo(index)

    // Pan limits: a zoomed image can be dragged until its edge reaches the
    // screen edge; along a side where it still fits on screen it stays centred.
    const clampPan = (x: number, y: number, zz: number): [number, number] => {
        const b = box.current
        const v = vpRef.current
        const lim = (p: number, c: number, size: number, view: number) => {
            if (size <= view) return 0
            return Math.min(Math.max(p, view - c - size / 2), size / 2 - c)
        }
        return [lim(x, b.x + b.w / 2, b.w * zz, v.w), lim(y, b.y + b.h / 2, b.h * zz, v.h)]
    }

    // Zoom to the level "to", keeping the point (ax, ay) on screen under the finger/mouse.
    const zoomTo = (to: number, ax: number, ay: number, animated: boolean) => {
        const c = ctl.current
        if (!c) return
        const b = box.current
        const cx = b.x + b.w / 2
        const cy = b.y + b.h / 2
        const z1 = c.z.get()
        const ux = (ax - cx - c.px.get()) / z1
        const uy = (ay - cy - c.py.get()) / z1
        const [nx, ny] = clampPan(ax - cx - ux * to, ay - cy - uy * to, to)
        stopGestures()
        if (animated && !reduceMotion) {
            const t = { duration: 0.35, ease: EASE as any }
            gAnims.current = [animate(c.z, to, t), animate(c.px, nx, t), animate(c.py, ny, t)]
        } else {
            c.z.set(to)
            c.px.set(nx)
            c.py.set(ny)
        }
        setZoomed(to > 1.01)
    }

    const springTo = (mv: MotionValue<number>, to: number) => {
        gAnims.current.push(
            reduceMotion ? animate(mv, to, { duration: 0 }) : animate(mv, to, { type: "spring", stiffness: 420, damping: 42 })
        )
    }

    // Swipe finished far enough: slide the image off, then show the next one.
    const commitSwipe = (d: number) => {
        const c = ctl.current
        if (!c) return
        busy.current = true
        stopGestures()
        gAnims.current = [
            animate(c.px, d > 0 ? -vpRef.current.w : vpRef.current.w, {
                duration: reduceMotion ? 0 : 0.25,
                ease: [0.4, 0, 1, 1],
                onComplete: () => {
                    busy.current = false
                    setDir(d)
                    setIndex((i) => (i === null ? i : (i + d + count) % count))
                },
            }),
        ]
    }

    const tap = (x: number, y: number) => {
        const c = ctl.current
        if (!c || !c.el) return
        const r = c.el.getBoundingClientRect()
        const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
        const t = performance.now()
        const last = lastTap.current
        if (inside && canZoom && t - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 30) {
            lastTap.current = { t: 0, x: 0, y: 0 }
            zoomTo(c.z.get() > 1.01 ? 1 : clampZ(2.5), x, y, true)
            return
        }
        lastTap.current = { t: inside ? t : 0, x, y }
        if (!inside) {
            // A tap beside the image zooms out first, then closes.
            if (c.z.get() > 1.01) zoomTo(1, x, y, true)
            else close()
        }
    }

    const startPinch = () => {
        const c = ctl.current
        if (!c) return
        const [a, b] = Array.from(pts.current.values())
        const m = g.current.mode
        if (m === "swipeX" || m === "swipeY") {
            c.px.set(0)
            c.py.set(0)
            c.z.set(1)
            shown.set(1)
        }
        g.current = {
            ...g.current,
            mode: "pinch",
            d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
            mx: (a.x + b.x) / 2,
            my: (a.y + b.y) / 2,
            z0: c.z.get(),
            px0: c.px.get(),
            py0: c.py.get(),
            moved: true,
        }
    }

    const startSingle = (x: number, y: number, t: number, moved: boolean) => {
        const c = ctl.current
        if (!c) return
        g.current = {
            mode: c.z.get() > 1.01 ? "pan" : moved ? "none" : "pending",
            sx: x,
            sy: y,
            spx: c.px.get(),
            spy: c.py.get(),
            moved,
            lx: x,
            ly: y,
            lt: t,
            vx: 0,
            vy: 0,
        }
    }

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (phase !== "open" || busy.current || !ctl.current) return
        if (e.pointerType === "mouse" && e.button !== 0) return
        // Leave the video player's own controls alone.
        const target = e.target as Element
        if (target && target.closest && target.closest("video, iframe")) return
        try {
            e.currentTarget.setPointerCapture(e.pointerId)
        } catch (err) {}
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        stopGestures()
        if (pts.current.size === 1) startSingle(e.clientX, e.clientY, e.timeStamp, false)
        else if (pts.current.size === 2 && canZoom) startPinch()
    }

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!pts.current.has(e.pointerId)) return
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const c = ctl.current
        const s = g.current
        if (!c || busy.current) return

        if (s.mode === "pinch") {
            if (pts.current.size < 2) return
            const [a, b] = Array.from(pts.current.values())
            const to = clampZ((s.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / s.d0)
            const bx = box.current
            const cx = bx.x + bx.w / 2
            const cy = bx.y + bx.h / 2
            const ux = (s.mx - cx - s.px0) / s.z0
            const uy = (s.my - cy - s.py0) / s.z0
            const [nx, ny] = clampPan((a.x + b.x) / 2 - cx - ux * to, (a.y + b.y) / 2 - cy - uy * to, to)
            c.z.set(to)
            c.px.set(nx)
            c.py.set(ny)
            setZoomed(to > 1.01)
            return
        }

        const dx = e.clientX - s.sx
        const dy = e.clientY - s.sy
        const dt = e.timeStamp - s.lt
        if (dt > 0) {
            s.vx = 0.8 * ((e.clientX - s.lx) / dt) + 0.2 * s.vx
            s.vy = 0.8 * ((e.clientY - s.ly) / dt) + 0.2 * s.vy
            s.lx = e.clientX
            s.ly = e.clientY
            s.lt = e.timeStamp
        }
        if (Math.hypot(dx, dy) > 6) s.moved = true

        if (s.mode === "pending" && s.moved) {
            if (Math.abs(dx) > Math.abs(dy)) s.mode = count > 1 ? "swipeX" : "none"
            else s.mode = "swipeY"
        }
        if (s.mode === "swipeX") {
            // Resist at the first/last image when Loop is off.
            c.px.set(canGo(dx < 0 ? 1 : -1) ? dx : dx * 0.3)
        } else if (s.mode === "swipeY") {
            const pr = Math.min(Math.abs(dy) / (vpRef.current.h * 0.5), 1)
            c.py.set(dy)
            c.z.set(1 - pr * 0.2)
            shown.set(1 - pr * 0.7)
        } else if (s.mode === "pan") {
            const [nx, ny] = clampPan(s.spx + dx, s.spy + dy, c.z.get())
            c.px.set(nx)
            c.py.set(ny)
        }
    }

    const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
        if (!pts.current.has(e.pointerId)) return
        pts.current.delete(e.pointerId)
        const c = ctl.current
        const s = g.current
        if (!c) return
        if (pts.current.size === 1) {
            // One finger left after a pinch: keep dragging with it.
            const [p] = Array.from(pts.current.values())
            startSingle(p.x, p.y, e.timeStamp, true)
            return
        }
        if (pts.current.size > 0) return
        const dx = e.clientX - s.sx
        const dy = e.clientY - s.sy
        // A finger that stopped before lifting is not a flick.
        if (e.timeStamp - s.lt > 90) {
            s.vx = 0
            s.vy = 0
        }
        if (s.mode === "swipeX") {
            const d = dx < 0 ? 1 : -1
            const far = Math.abs(dx) > vpRef.current.w * 0.15 || (Math.abs(s.vx) > 0.45 && Math.sign(s.vx) === Math.sign(dx))
            if (!cancelled && far && canGo(d)) commitSwipe(d)
            else springTo(c.px, 0)
        } else if (s.mode === "swipeY") {
            const far = Math.abs(dy) > vpRef.current.h * 0.12 || (Math.abs(s.vy) > 0.5 && Math.sign(s.vy) === Math.sign(dy))
            if (!cancelled && far) close()
            else {
                springTo(c.py, 0)
                springTo(c.z, 1)
                springTo(shown, 1)
            }
        } else if (!cancelled && !s.moved && (s.mode === "pending" || s.mode === "pan")) {
            tap(e.clientX, e.clientY)
        }
        g.current = { ...s, mode: "none" }
    }

    // Mouse wheel or trackpad: zoom in and out around the pointer.
    useEffect(() => {
        const el = stageRef.current
        if (!el || phase !== "open") return
        const onWheel = (e: WheelEvent) => {
            e.preventDefault()
            const c = ctl.current
            if (!canZoom || !c || busy.current || pts.current.size) return
            const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
            const to = clampZ(c.z.get() * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.002)))
            zoomTo(to, e.clientX, e.clientY, false)
        }
        el.addEventListener("wheel", onWheel, { passive: false })
        return () => el.removeEventListener("wheel", onWheel)
    })

    // A new image always starts unzoomed; the thumbnails strip keeps it in view.
    useEffect(() => {
        setZoomed(false)
        pts.current.clear()
        g.current = { mode: "none" }
        const strip = stripRef.current
        const el = strip && index !== null ? (strip.children[index] as HTMLElement | undefined) : undefined
        if (strip && el) {
            const left = el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2
            if (typeof strip.scrollTo === "function") strip.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" })
            else strip.scrollLeft = left
        }
    }, [index, phase === "closed"])

    // ---- Page mode: find the "Lightbox Item" layers and make them open the lightbox ----
    const openRef = useRef(openAt)
    openRef.current = openAt
    const pageKey = useRef("")

    useEffect(() => {
        if (!fromPage || isStatic || typeof document === "undefined") return
        let raf = 0
        const marked = new Set<HTMLElement>()

        const run = () => {
            raf = 0
            const { els, items: found } = scanPage(layerName, captionLayer)
            pageEls.current = els
            // Make each layer keyboard-friendly and show a zoom cursor.
            els.forEach(({ el }) => {
                if (el.dataset.cycLightbox) return
                el.dataset.cycLightbox = "1"
                marked.add(el)
                const interactive = el.matches("a, button") || !!el.closest("a, button")
                if (!interactive && !el.hasAttribute("tabindex")) {
                    el.setAttribute("tabindex", "0")
                    el.setAttribute("role", "button")
                    el.dataset.cycLightboxTab = "1"
                }
                el.setAttribute("aria-haspopup", "dialog")
                el.style.cursor = "zoom-in"
            })
            const key = JSON.stringify(found.map((f) => [f.image && f.image.src, f.video, f.caption]))
            if (key !== pageKey.current) {
                pageKey.current = key
                setPageItems(found)
            }
        }

        const indexFor = (t: EventTarget | null) => {
            const node = t as Node | null
            if (!node) return -1
            return pageEls.current.findIndex((p) => p.el.contains(node))
        }
        // Capture phase, so a layer that is also a link opens the lightbox
        // instead of going to its page.
        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
            if (dialogRef.current && dialogRef.current.contains(e.target as Node)) return
            const i = indexFor(e.target)
            if (i < 0) return
            e.preventDefault()
            e.stopPropagation()
            openRef.current(i)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Enter" && e.key !== " ") return
            const i = pageEls.current.findIndex((p) => p.el === e.target)
            if (i < 0) return
            e.preventDefault()
            e.stopPropagation()
            openRef.current(i)
        }

        run()
        const mo = new MutationObserver(() => {
            if (!raf) raf = requestAnimationFrame(run)
        })
        mo.observe(document.body, { childList: true, subtree: true })
        document.addEventListener("click", onClick, true)
        document.addEventListener("keydown", onKey, true)
        return () => {
            mo.disconnect()
            if (raf) cancelAnimationFrame(raf)
            document.removeEventListener("click", onClick, true)
            document.removeEventListener("keydown", onKey, true)
            // Put the layers back the way they were.
            marked.forEach((el) => {
                delete el.dataset.cycLightbox
                if (el.dataset.cycLightboxTab) {
                    el.removeAttribute("tabindex")
                    el.removeAttribute("role")
                    delete el.dataset.cycLightboxTab
                }
                el.removeAttribute("aria-haspopup")
                el.style.cursor = ""
            })
            pageEls.current = []
            pageKey.current = ""
        }
    }, [fromPage, isStatic, layerName, captionLayer])

    // Page mode: hide the image on the page while its copy is open (like the
    // grid tiles do), so it looks like the image itself flies.
    const hiddenEl = useRef<HTMLElement | null>(null)
    useEffect(() => {
        const el = fromPage && index !== null ? anchorOf(index) : null
        const prev = hiddenEl.current
        if (prev && prev !== el) {
            prev.style.visibility = prev.dataset.cycVis || ""
            delete prev.dataset.cycVis
        }
        if (el && prev !== el) {
            el.dataset.cycVis = el.style.visibility
            el.style.visibility = "hidden"
        }
        hiddenEl.current = el
    }, [index, fromPage])
    useEffect(
        () => () => {
            const prev = hiddenEl.current
            if (prev) prev.style.visibility = prev.dataset.cycVis || ""
        },
        []
    )

    // Stop the page from scrolling behind the lightbox. The scrollbar's space
    // is kept so the grid does not shift.
    useEffect(() => {
        if (!isOpen) return
        const html = document.documentElement
        const prevOverflow = html.style.overflow
        const prevGutter = html.style.getPropertyValue("scrollbar-gutter")
        html.style.setProperty("scrollbar-gutter", "stable")
        html.style.overflow = "hidden"
        return () => {
            html.style.overflow = prevOverflow
            if (prevGutter) html.style.setProperty("scrollbar-gutter", prevGutter)
            else html.style.removeProperty("scrollbar-gutter")
        }
    }, [isOpen])

    // Keep the image fitted when the window size changes.
    useEffect(() => {
        if (!isOpen) return
        const onResize = () => setVp(viewport())
        window.addEventListener("resize", onResize)
        return () => window.removeEventListener("resize", onResize)
    }, [isOpen])

    // Move keyboard focus into the lightbox when it opens, and back to the
    // image's spot in the grid when it closes (once that spot is visible again).
    useEffect(() => {
        if (isOpen) {
            if (closeRef.current) closeRef.current.focus({ preventScroll: true })
        } else if (returnFocus.current) {
            returnFocus.current.focus({ preventScroll: true })
            returnFocus.current = null
        }
    }, [isOpen])

    // Keys: Esc closes, arrows move, Tab stays inside the lightbox.
    useEffect(() => {
        if (!isOpen) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault()
                close()
            } else if (e.key === "ArrowRight") {
                e.preventDefault()
                go(1)
            } else if (e.key === "ArrowLeft") {
                e.preventDefault()
                go(-1)
            } else if (e.key === "Tab" && dialogRef.current) {
                const f = Array.from(
                    dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), video[controls], iframe")
                )
                if (!f.length) return
                const first = f[0]
                const last = f[f.length - 1]
                const active = document.activeElement
                if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    })

    // Stop animations if the component is removed.
    useEffect(
        () => () => {
            stopRunning()
            stopGestures()
        },
        []
    )

    const lay = layout(vp.w)
    const phone = lay.phone
    const thumbSizes = "(max-width: 809px) 100vw, " + Math.ceil(100 / cols) + "vw"

    const glass: React.CSSProperties = {
        background: buttonColor,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
    }

    const buttonStyle: React.CSSProperties = {
        ...glass,
        width: 44,
        height: 44,
        borderRadius: "50%",
        border: "none",
        padding: 0,
        margin: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        pointerEvents: "auto",
        transition: "opacity 0.2s ease",
    }

    const arrowButton = (d: number) => {
        const ok = canGo(d)
        return (
            <button
                type="button"
                aria-label={d < 0 ? "Previous" : "Next"}
                disabled={!ok}
                onClick={() => go(d)}
                style={{ ...buttonStyle, opacity: ok ? 1 : 0.35, cursor: ok ? "pointer" : "default" }}
            >
                <Icon d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} color={iconColor} />
            </button>
        )
    }

    const current = index !== null ? list[index] : null
    const currentCaption = current && current.caption ? current.caption.trim() : ""
    const slideRect = index !== null ? rectFor(index, vp) : null
    if (slideRect) box.current = slideRect
    const blurSrc = index !== null ? lowSrc.current[index] || posterOf(list[index]) : ""
    const textStyle: React.CSSProperties = { fontSize: 14, lineHeight: "1.4em", ...(font || {}), color: textColor }

    const overlay =
        isOpen && current && typeof document !== "undefined"
            ? createPortal(
                  <div
                      ref={dialogRef}
                      role="dialog"
                      aria-modal="true"
                      aria-label="Image viewer"
                      style={{ position: "fixed", inset: 0, zIndex: 2147483000 }}
                  >
                      {backdropStyle === "blur" ? (
                          <motion.div
                              aria-hidden="true"
                              style={{ position: "absolute", inset: 0, overflow: "hidden", opacity: shown, pointerEvents: "none", background: backdrop }}
                          >
                              <AnimatePresence initial={false}>
                                  {blurSrc ? (
                                      <motion.img
                                          key={index}
                                          src={blurSrc}
                                          alt=""
                                          initial={{ opacity: 0 }}
                                          animate={{ opacity: 1 }}
                                          exit={{ opacity: 0 }}
                                          transition={{ duration: reduceMotion ? 0 : 0.5 }}
                                          style={{
                                              position: "absolute",
                                              left: "-10%",
                                              top: "-10%",
                                              width: "120%",
                                              height: "120%",
                                              objectFit: "cover",
                                              filter: "blur(48px) saturate(1.3)",
                                          }}
                                      />
                                  ) : null}
                              </AnimatePresence>
                          </motion.div>
                      ) : null}

                      <motion.div
                          style={{
                              position: "absolute",
                              inset: 0,
                              background: backdrop,
                              opacity: backdropOpacityMV,
                              pointerEvents: "none",
                          }}
                      />

                      {phase === "opening" || phase === "closing" ? (
                          <motion.div
                              style={{
                                  position: "absolute",
                                  left: 0,
                                  top: 0,
                                  x: fx,
                                  y: fy,
                                  width: fw,
                                  height: fh,
                                  borderRadius: fr,
                                  opacity: fo,
                                  scale: fs,
                                  overflow: "hidden",
                                  pointerEvents: "none",
                              }}
                          >
                              <Media
                                  item={current}
                                  low={index !== null ? lowSrc.current[index] : undefined}
                                  live={false}
                                  onAspect={(a) => index !== null && saveAspect(index, a)}
                              />
                          </motion.div>
                      ) : null}

                      {phase === "open" && slideRect && index !== null ? (
                          <div
                              ref={stageRef}
                              onPointerDown={onPointerDown}
                              onPointerMove={onPointerMove}
                              onPointerUp={(e) => endPointer(e, false)}
                              onPointerCancel={(e) => endPointer(e, true)}
                              style={{
                                  position: "absolute",
                                  inset: 0,
                                  touchAction: "none",
                                  userSelect: "none",
                                  WebkitUserSelect: "none",
                                  WebkitTouchCallout: "none",
                              } as React.CSSProperties}
                          >
                              <AnimatePresence initial={false} custom={dir}>
                                  <Slide
                                      key={index}
                                      item={current}
                                      low={lowSrc.current[index]}
                                      rect={slideRect}
                                      radius={imageRadius}
                                      dir={dir}
                                      cursor={canZoom ? (zoomed ? "grab" : "zoom-in") : "default"}
                                      reduceMotion={!!reduceMotion}
                                      ctlRef={ctl}
                                      onAspect={(a) => saveAspect(index, a)}
                                  />
                              </AnimatePresence>
                          </div>
                      ) : null}

                      <motion.div style={{ position: "absolute", inset: 0, opacity: shown, pointerEvents: "none" }}>
                          <div
                              style={{
                                  position: "absolute",
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  height: phone ? 64 : 76,
                                  padding: phone ? "0 12px" : "0 24px",
                                  boxSizing: "border-box",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                              }}
                          >
                              <div
                                  aria-live="polite"
                                  style={{
                                      ...textStyle,
                                      ...glass,
                                      lineHeight: "1em",
                                      fontVariantNumeric: "tabular-nums",
                                      visibility: counter ? "visible" : "hidden",
                                      height: 32,
                                      padding: "0 14px",
                                      boxSizing: "border-box",
                                      display: "flex",
                                      alignItems: "center",
                                      borderRadius: 999,
                                  }}
                              >
                                  {index !== null ? index + 1 + " / " + count : ""}
                              </div>
                              <button ref={closeRef} type="button" aria-label="Close" onClick={close} style={buttonStyle}>
                                  <Icon d="M6 6l12 12M18 6L6 18" color={iconColor} />
                              </button>
                          </div>

                          {hasCaptions ? (
                              <div
                                  style={{
                                      position: "absolute",
                                      left: 16,
                                      right: 16,
                                      bottom: lay.row || 20,
                                      height: lay.cap,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                  }}
                              >
                                  <p
                                      style={{
                                          ...textStyle,
                                          margin: 0,
                                          maxWidth: 720,
                                          textAlign: "center",
                                          overflow: "hidden",
                                          display: "-webkit-box",
                                          WebkitLineClamp: 2,
                                          WebkitBoxOrient: "vertical",
                                      } as React.CSSProperties}
                                  >
                                      {currentCaption}
                                  </p>
                              </div>
                          ) : null}

                          {thumbsOn ? (
                              <div
                                  style={{
                                      position: "absolute",
                                      left: 16,
                                      right: 16,
                                      bottom: 20,
                                      height: 48,
                                      display: "flex",
                                      justifyContent: "center",
                                  }}
                              >
                                  <div
                                      ref={stripRef}
                                      role="group"
                                      aria-label="Thumbnails"
                                      style={{
                                          display: "flex",
                                          gap: 8,
                                          maxWidth: "100%",
                                          padding: 2,
                                          boxSizing: "border-box",
                                          overflowX: "auto",
                                          scrollbarWidth: "none",
                                          pointerEvents: "auto",
                                          touchAction: "pan-x",
                                      } as React.CSSProperties}
                                  >
                                      {list.map((it, i) => {
                                          const poster = lowSrc.current[i] || posterOf(it)
                                          const v = videoOf(it)
                                          const active = i === index
                                          return (
                                              <button
                                                  key={i}
                                                  type="button"
                                                  aria-label={(v ? "Show video " : "Show image ") + (i + 1)}
                                                  aria-current={active ? "true" : undefined}
                                                  onClick={() => jumpTo(i)}
                                                  style={{
                                                      position: "relative",
                                                      flex: "0 0 auto",
                                                      width: phone ? 48 : 60,
                                                      height: 44,
                                                      padding: 0,
                                                      margin: 0,
                                                      border: "none",
                                                      borderRadius: 6,
                                                      overflow: "hidden",
                                                      background: buttonColor,
                                                      cursor: "pointer",
                                                      opacity: active ? 1 : 0.45,
                                                      boxShadow: active ? "0 0 0 2px " + iconColor : "none",
                                                      transition: "opacity 0.2s ease, box-shadow 0.2s ease",
                                                  }}
                                              >
                                                  {poster ? (
                                                      <img src={poster} alt="" draggable={false} style={fill} />
                                                  ) : v && v.kind === "file" ? (
                                                      <video src={v.src + "#t=0.1"} muted playsInline preload="metadata" aria-hidden="true" style={fill} />
                                                  ) : null}
                                                  {v ? <PlayBadge size={20} color={iconColor} background={buttonColor} /> : null}
                                              </button>
                                          )
                                      })}
                                  </div>
                              </div>
                          ) : null}

                          {arrows && count > 1 ? (
                              phone ? (
                                  thumbsOn ? null : (
                                      <div
                                          style={{
                                              position: "absolute",
                                              left: 0,
                                              right: 0,
                                              bottom: 22,
                                              display: "flex",
                                              justifyContent: "center",
                                              gap: 12,
                                          }}
                                      >
                                          {arrowButton(-1)}
                                          {arrowButton(1)}
                                      </div>
                                  )
                              ) : (
                                  <>
                                      <div style={{ position: "absolute", left: 32, top: "50%", transform: "translateY(-50%)" }}>
                                          {arrowButton(-1)}
                                      </div>
                                      <div style={{ position: "absolute", right: 32, top: "50%", transform: "translateY(-50%)" }}>
                                          {arrowButton(1)}
                                      </div>
                                  </>
                              )
                          ) : null}
                      </motion.div>
                  </div>,
                  document.body
              )
            : null

    if (fromPage) {
        // On the canvas: a note saying what it does. On the site: nothing to
        // see until an image is clicked.
        return isStatic ? (
            <div
                style={{
                    ...style,
                    width: "100%",
                    minHeight: 72,
                    padding: 16,
                    boxSizing: "border-box",
                    border: "1px dashed rgba(136, 136, 136, 0.6)",
                    borderRadius: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    fontFamily: "Inter, system-ui, sans-serif",
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: "#888888",
                }}
            >
                {"Zoom Lightbox opens every image inside a layer named \u201C" +
                    layerName +
                    "\u201D on this page. This box is hidden on the live site."}
            </div>
        ) : (
            <div style={{ ...style, width: "100%", height: 0, overflow: "visible" }}>{overlay}</div>
        )
    }

    return (
        <div
            style={{
                ...style,
                display: "grid",
                gridTemplateColumns: "repeat(" + cols + ", minmax(0, 1fr))",
                gap: gap,
                width: "100%",
            }}
        >
            {list.map((it, i) => {
                const img = it.image || {}
                const v = videoOf(it)
                const poster = img.src || (v && v.thumb) || ""
                const alt = img.alt || it.caption || ""
                const mediaStyle: React.CSSProperties = {
                    display: "block",
                    width: "100%",
                    height: ratio === "auto" ? "auto" : "100%",
                    objectFit: "cover",
                }
                return (
                    <button
                        key={i}
                        ref={(el) => {
                            thumbRefs.current[i] = el
                        }}
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={(v ? "Play video " : "Open image ") + (i + 1) + (alt ? ": " + alt : "")}
                        onClick={() => openAt(i)}
                        style={{
                            position: "relative",
                            display: "block",
                            width: "100%",
                            aspectRatio: ratio === "auto" ? (v && !img.src ? "16 / 9" : undefined) : ratio,
                            padding: 0,
                            margin: 0,
                            border: "none",
                            background: "#000",
                            borderRadius: thumbRadius,
                            overflow: "hidden",
                            cursor: isStatic ? "default" : "zoom-in",
                            visibility: index === i ? "hidden" : "visible",
                        }}
                    >
                        {poster ? (
                            <img
                                src={poster}
                                srcSet={img.src ? img.srcSet : undefined}
                                sizes={thumbSizes}
                                alt={alt}
                                loading={i < cols * 2 ? "eager" : "lazy"}
                                draggable={false}
                                onLoad={(e) => {
                                    const t = e.currentTarget
                                    if (!v && t.naturalWidth && t.naturalHeight) saveAspect(i, t.naturalWidth / t.naturalHeight)
                                }}
                                style={mediaStyle}
                            />
                        ) : v && v.kind === "file" ? (
                            <video
                                src={v.src + "#t=0.1"}
                                muted
                                playsInline
                                preload="metadata"
                                aria-hidden="true"
                                onLoadedMetadata={(e) => {
                                    const t = e.currentTarget
                                    if (t.videoWidth && t.videoHeight) saveAspect(i, t.videoWidth / t.videoHeight)
                                }}
                                style={{ ...mediaStyle, height: ratio === "auto" ? "100%" : mediaStyle.height }}
                            />
                        ) : null}
                        {v ? <PlayBadge size={52} color={iconColor} background={buttonColor} /> : null}
                    </button>
                )
            })}
            {overlay}
        </div>
    )
}

addPropertyControls(ZoomLightbox, {
    source: {
        type: ControlType.Enum,
        title: "Source",
        options: ["list", "page"],
        optionTitles: ["Own Images", "Page"],
        displaySegmentedControl: true,
        defaultValue: "list",
        description: "Page: opens images already on the page, such as a CMS Collection List.",
    },
    layerName: {
        type: ControlType.String,
        title: "Layer Name",
        defaultValue: "Lightbox Item",
        description: "Give each item (for example the CMS list item) this layer name.",
        hidden: (p: any) => p.source !== "page",
    },
    captionLayer: {
        type: ControlType.String,
        title: "Caption Layer",
        defaultValue: "Caption",
        description: "Optional: a text layer with this name inside each item becomes its caption.",
        hidden: (p: any) => p.source !== "page",
    },
    items: {
        type: ControlType.Array,
        title: "Images",
        maxCount: 60,
        hidden: (p: any) => p.source === "page",
        control: {
            type: ControlType.Object,
            controls: {
                image: {
                    type: ControlType.ResponsiveImage,
                    title: "Image",
                    description: "For a video, this is its cover (optional).",
                },
                caption: { type: ControlType.String, title: "Caption", defaultValue: "", displayTextArea: true },
                video: {
                    type: ControlType.File,
                    title: "Video",
                    allowedFileTypes: ["mp4", "webm", "mov", "m4v"],
                    description: "Optional. Upload a video, or paste a link below.",
                },
                videoLink: {
                    type: ControlType.String,
                    title: "Video Link",
                    placeholder: "YouTube, Vimeo or .mp4 link",
                    defaultValue: "",
                },
            },
        },
    },
    columns: { type: ControlType.Number, title: "Columns", min: 1, max: 6, step: 1, displayStepper: true, defaultValue: 3, hidden: (p: any) => p.source === "page" },
    gap: { type: ControlType.Number, title: "Gap", min: 0, max: 80, step: 1, defaultValue: 12, hidden: (p: any) => p.source === "page" },
    ratio: {
        type: ControlType.Enum,
        title: "Shape",
        options: ["1 / 1", "4 / 3", "3 / 2", "16 / 9", "3 / 4", "auto"],
        optionTitles: ["Square", "4:3", "3:2", "16:9", "Portrait 3:4", "Original"],
        defaultValue: "4 / 3",
        hidden: (p: any) => p.source === "page",
    },
    thumbRadius: { type: ControlType.Number, title: "Radius", min: 0, max: 60, step: 1, defaultValue: 12, hidden: (p: any) => p.source === "page" },
    opening: {
        type: ControlType.Enum,
        title: "Opening",
        options: ["grow", "fade"],
        optionTitles: ["Grow", "Fade"],
        displaySegmentedControl: true,
        defaultValue: "grow",
        description: "Grow: the image grows from its spot and shrinks back on close.",
    },
    duration: { type: ControlType.Number, title: "Speed", min: 0.2, max: 1.5, step: 0.05, unit: "s", defaultValue: 0.55 },
    imageRadius: { type: ControlType.Number, title: "Open Radius", min: 0, max: 40, step: 1, defaultValue: 8 },
    zoom: {
        type: ControlType.Boolean,
        title: "Zoom",
        defaultValue: true,
        description: "Pinch, scroll or double-click the open image to zoom in, then drag to look around.",
    },
    maxZoom: {
        type: ControlType.Number,
        title: "Max Zoom",
        min: 1.5,
        max: 5,
        step: 0.5,
        unit: "x",
        defaultValue: 3,
        hidden: (p: any) => !p.zoom,
    },
    backdropStyle: {
        type: ControlType.Enum,
        title: "Backdrop",
        options: ["blur", "color"],
        optionTitles: ["Blur", "Color"],
        displaySegmentedControl: true,
        defaultValue: "blur",
        description: "Blur: a soft blurred copy of the open image fills the screen.",
    },
    backdrop: { type: ControlType.Color, title: "Backdrop Color", defaultValue: "#000000" },
    backdropOpacity: { type: ControlType.Number, title: "Darkness", min: 0, max: 100, step: 1, unit: "%", defaultValue: 92 },
    counter: { type: ControlType.Boolean, title: "Counter", defaultValue: true },
    arrows: { type: ControlType.Boolean, title: "Arrows", defaultValue: true },
    thumbnails: { type: ControlType.Boolean, title: "Thumbnails", defaultValue: true },
    captions: { type: ControlType.Boolean, title: "Captions", defaultValue: true },
    loop: {
        type: ControlType.Boolean,
        title: "Loop",
        defaultValue: true,
        description: "After the last image, start again from the first.",
    },
    buttonColor: { type: ControlType.Color, title: "Buttons", defaultValue: "rgba(38, 38, 44, 0.72)" },
    iconColor: { type: ControlType.Color, title: "Icons", defaultValue: "#FFFFFF" },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 14, lineHeight: "1.4em", letterSpacing: "0em" },
    },
    textColor: {
        type: ControlType.Color,
        title: "Text",
        defaultValue: "#FFFFFF",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
