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
// A grid of images. Click one and it grows from its spot on the page to full
// screen; close it and it shrinks back into place. Arrows, keyboard keys
// (left, right, Esc) and a counter move between the images.

interface ImageValue {
    src?: string
    srcSet?: string
    alt?: string
}

interface Item {
    image?: ImageValue
}

interface Props {
    items: Item[]
    columns: number
    gap: number
    ratio: string
    thumbRadius: number
    opening: "grow" | "fade"
    duration: number
    imageRadius: number
    backdrop: string
    backdropOpacity: number
    counter: boolean
    arrows: boolean
    loop: boolean
    buttonColor: string
    iconColor: string
    font: any
    textColor: string
    style?: React.CSSProperties
}

type Rect = { x: number; y: number; w: number; h: number }
type Phase = "closed" | "opening" | "open" | "closing"

const IMG = "https://framerusercontent.com/images/"

// Demo images, used only when the Images list is empty.
const DEFAULT_ITEMS: Item[] = [
    { image: { src: IMG + "iy4MEgcbMMzbcyXMIfS3SscHE.png", alt: "Rainbow ribbon light sculpture in a grey gallery" } },
    { image: { src: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake" } },
    { image: { src: IMG + "i3c0zjA3mltUEhHUQVnAk9jPiOE.png", alt: "Silhouette standing in a portal of blue light" } },
    { image: { src: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur" } },
    { image: { src: IMG + "tnhhSZFTZJJS9ozDNSjSwKHwJI.png", alt: "Glowing metallic figure in the dark" } },
    { image: { src: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background" } },
]

const EASE = [0.32, 0.72, 0, 1] as const
const PHONE = 810

// The biggest box with the image's shape that fits on screen, leaving room
// for the close button, counter and arrows.
function fitRect(aspect: number, vw: number, vh: number): Rect {
    const phone = vw < PHONE
    const side = phone ? 16 : 104
    const top = phone ? 64 : 76
    const bottom = phone ? 92 : 76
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

// The big image: the already-loaded grid image shows at once, and the sharper
// full-size image fades in on top when it has loaded.
function Media(p: { image: ImageValue; low?: string; onAspect: (a: number) => void }) {
    const { image, low, onAspect } = p
    const [ready, setReady] = useState(false)
    return (
        <>
            {low ? <img src={low} alt="" aria-hidden="true" draggable={false} style={fill} /> : null}
            <img
                src={image.src}
                srcSet={image.srcSet}
                sizes="100vw"
                alt={image.alt || ""}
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

/**
 * Zoom Lightbox
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function ZoomLightbox(props: Props) {
    const {
        items = [],
        columns = 3,
        gap = 12,
        ratio = "4 / 3",
        thumbRadius = 12,
        opening = "grow",
        duration = 0.55,
        imageRadius = 8,
        backdrop = "#000000",
        backdropOpacity = 92,
        counter = true,
        arrows = true,
        loop = true,
        buttonColor = "rgba(255, 255, 255, 0.12)",
        iconColor = "#FFFFFF",
        font,
        textColor = "#FFFFFF",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = useReducedMotion()

    const picked = (items || []).filter((it) => it && it.image && it.image.src)
    const list = picked.length ? picked : DEFAULT_ITEMS
    const count = list.length
    const cols = Math.max(1, Math.round(columns || 1))

    const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
    const dialogRef = useRef<HTMLDivElement>(null)
    const closeRef = useRef<HTMLButtonElement>(null)
    const lowSrc = useRef<Record<number, string>>({})
    const running = useRef<{ stop: () => void }[]>([])
    const busy = useRef(false)
    const returnFocus = useRef<HTMLButtonElement | null>(null)

    const [index, setIndex] = useState<number | null>(null)
    const [phase, setPhase] = useState<Phase>("closed")
    const [dir, setDir] = useState(1)
    const [aspects, setAspects] = useState<Record<number, number>>({})
    const [vp, setVp] = useState({ w: 1200, h: 800 })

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
    const dim = Math.min(Math.max(backdropOpacity, 0), 100) / 100
    const backdropOpacityMV = useTransform(shown, (v: number) => v * dim)

    const speed = reduceMotion ? 0 : Math.max(duration, 0.1)
    const grows = opening === "grow" && !reduceMotion

    const aspectFor = (i: number) => {
        if (aspects[i]) return aspects[i]
        const btn = thumbRefs.current[i]
        const img = btn ? btn.querySelector("img") : null
        if (img && img.naturalWidth && img.naturalHeight) return img.naturalWidth / img.naturalHeight
        return 1.5
    }

    const saveAspect = (i: number, a: number) => {
        setAspects((prev) => (Math.abs((prev[i] || 0) - a) < 0.001 ? prev : { ...prev, [i]: a }))
    }

    const stopRunning = () => {
        running.current.forEach((c) => c.stop())
        running.current = []
    }

    const openAt = (i: number) => {
        if (isStatic || busy.current || index !== null) return
        const btn = thumbRefs.current[i]
        if (!btn) return
        const r = btn.getBoundingClientRect()
        const img = btn.querySelector("img")
        if (img && img.currentSrc) lowSrc.current[i] = img.currentSrc
        const v = viewport()
        const t = fitRect(aspectFor(i), v.w, v.h)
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
            fr.set(thumbRadius)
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
        const s = fitRect(aspectFor(i), vp.w, vp.h)
        fx.set(s.x)
        fy.set(s.y)
        fw.set(s.w)
        fh.set(s.h)
        fr.set(imageRadius)
        fo.set(1)
        fs.set(1)
        const btn = thumbRefs.current[i]
        const r = btn ? btn.getBoundingClientRect() : null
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
                      [fr, thumbRadius],
                      [shown, 0],
                  ]
                : [
                      [fo, 0],
                      [fs, 0.94],
                      [shown, 0],
                  ]
        running.current = tweenAll(pairs, grows && onScreen ? speed : speed * 0.7, () => {
            busy.current = false
            returnFocus.current = btn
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
        if (index === null || phase !== "open" || !canGo(d)) return
        setDir(d)
        setIndex((index + d + count) % count)
    }

    const isOpen = index !== null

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
                const f = Array.from(dialogRef.current.querySelectorAll<HTMLButtonElement>("button:not([disabled])"))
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
    useEffect(() => () => stopRunning(), [])

    const phone = vp.w < PHONE
    const thumbSizes = "(max-width: 809px) 100vw, " + Math.ceil(100 / cols) + "vw"

    const buttonStyle: React.CSSProperties = {
        width: 44,
        height: 44,
        borderRadius: "50%",
        border: "none",
        padding: 0,
        margin: 0,
        background: buttonColor,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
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
                aria-label={d < 0 ? "Previous image" : "Next image"}
                disabled={!ok}
                onClick={() => go(d)}
                style={{ ...buttonStyle, opacity: ok ? 1 : 0.35, cursor: ok ? "pointer" : "default" }}
            >
                <Icon d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} color={iconColor} />
            </button>
        )
    }

    const current = index !== null ? list[index] : null
    const currentImage = (current && current.image) || {}
    const slideRect = index !== null ? fitRect(aspectFor(index), vp.w, vp.h) : null

    const overlay =
        isOpen && typeof document !== "undefined"
            ? createPortal(
                  <div
                      ref={dialogRef}
                      role="dialog"
                      aria-modal="true"
                      aria-label="Image viewer"
                      style={{ position: "fixed", inset: 0, zIndex: 2147483000 }}
                  >
                      <motion.div
                          onClick={close}
                          style={{ position: "absolute", inset: 0, background: backdrop, opacity: backdropOpacityMV }}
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
                                  image={currentImage}
                                  low={index !== null ? lowSrc.current[index] : undefined}
                                  onAspect={(a) => index !== null && saveAspect(index, a)}
                              />
                          </motion.div>
                      ) : null}

                      {phase === "open" && slideRect && index !== null ? (
                          <AnimatePresence initial={false} custom={dir}>
                              <motion.div
                                  key={index}
                                  custom={dir}
                                  variants={{
                                      enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                                      center: { x: 0, opacity: 1 },
                                      exit: (d: number) => ({ x: d * -60, opacity: 0 }),
                                  }}
                                  initial="enter"
                                  animate="center"
                                  exit="exit"
                                  transition={{ duration: reduceMotion ? 0 : 0.35, ease: EASE as any }}
                                  style={{
                                      position: "absolute",
                                      left: slideRect.x,
                                      top: slideRect.y,
                                      width: slideRect.w,
                                      height: slideRect.h,
                                      borderRadius: imageRadius,
                                      overflow: "hidden",
                                  }}
                              >
                                  <Media
                                      image={currentImage}
                                      low={lowSrc.current[index]}
                                      onAspect={(a) => saveAspect(index, a)}
                                  />
                              </motion.div>
                          </AnimatePresence>
                      ) : null}

                      <motion.div style={{ position: "absolute", inset: 0, opacity: shown, pointerEvents: "none" }}>
                          <div
                              style={{
                                  position: "absolute",
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  height: phone ? 64 : 76,
                                  padding: phone ? "0 12px 0 20px" : "0 24px 0 32px",
                                  boxSizing: "border-box",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                              }}
                          >
                              <div
                                  aria-live="polite"
                                  style={{
                                      fontSize: 14,
                                      lineHeight: "1em",
                                      ...(font || {}),
                                      color: textColor,
                                      fontVariantNumeric: "tabular-nums",
                                      visibility: counter ? "visible" : "hidden",
                                  }}
                              >
                                  {index !== null ? index + 1 + " / " + count : ""}
                              </div>
                              <button
                                  ref={closeRef}
                                  type="button"
                                  aria-label="Close"
                                  onClick={close}
                                  style={buttonStyle}
                              >
                                  <Icon d="M6 6l12 12M18 6L6 18" color={iconColor} />
                              </button>
                          </div>

                          {arrows && count > 1 ? (
                              phone ? (
                                  <div
                                      style={{
                                          position: "absolute",
                                          left: 0,
                                          right: 0,
                                          bottom: 24,
                                          display: "flex",
                                          justifyContent: "center",
                                          gap: 12,
                                      }}
                                  >
                                      {arrowButton(-1)}
                                      {arrowButton(1)}
                                  </div>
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
                const alt = img.alt || ""
                return (
                    <button
                        key={i}
                        ref={(el) => {
                            thumbRefs.current[i] = el
                        }}
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={"Open image " + (i + 1) + (alt ? ": " + alt : "")}
                        onClick={() => openAt(i)}
                        style={{
                            position: "relative",
                            display: "block",
                            width: "100%",
                            aspectRatio: ratio === "auto" ? undefined : ratio,
                            padding: 0,
                            margin: 0,
                            border: "none",
                            background: "transparent",
                            borderRadius: thumbRadius,
                            overflow: "hidden",
                            cursor: isStatic ? "default" : "zoom-in",
                            visibility: index === i ? "hidden" : "visible",
                        }}
                    >
                        <img
                            src={img.src}
                            srcSet={img.srcSet}
                            sizes={thumbSizes}
                            alt={alt}
                            loading={i < cols * 2 ? "eager" : "lazy"}
                            draggable={false}
                            onLoad={(e) => {
                                const t = e.currentTarget
                                if (t.naturalWidth && t.naturalHeight) saveAspect(i, t.naturalWidth / t.naturalHeight)
                            }}
                            style={{
                                display: "block",
                                width: "100%",
                                height: ratio === "auto" ? "auto" : "100%",
                                objectFit: "cover",
                            }}
                        />
                    </button>
                )
            })}
            {overlay}
        </div>
    )
}

addPropertyControls(ZoomLightbox, {
    items: {
        type: ControlType.Array,
        title: "Images",
        maxCount: 60,
        control: {
            type: ControlType.Object,
            controls: {
                image: { type: ControlType.ResponsiveImage, title: "Image" },
            },
        },
    },
    columns: { type: ControlType.Number, title: "Columns", min: 1, max: 6, step: 1, displayStepper: true, defaultValue: 3 },
    gap: { type: ControlType.Number, title: "Gap", min: 0, max: 80, step: 1, defaultValue: 12 },
    ratio: {
        type: ControlType.Enum,
        title: "Shape",
        options: ["1 / 1", "4 / 3", "3 / 2", "16 / 9", "3 / 4", "auto"],
        optionTitles: ["Square", "4:3", "3:2", "16:9", "Portrait 3:4", "Original"],
        defaultValue: "4 / 3",
    },
    thumbRadius: { type: ControlType.Number, title: "Radius", min: 0, max: 60, step: 1, defaultValue: 12 },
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
    backdrop: { type: ControlType.Color, title: "Backdrop", defaultValue: "#000000" },
    backdropOpacity: { type: ControlType.Number, title: "Darkness", min: 0, max: 100, step: 1, unit: "%", defaultValue: 92 },
    counter: { type: ControlType.Boolean, title: "Counter", defaultValue: true },
    arrows: { type: ControlType.Boolean, title: "Arrows", defaultValue: true },
    loop: {
        type: ControlType.Boolean,
        title: "Loop",
        defaultValue: true,
        description: "After the last image, start again from the first.",
    },
    buttonColor: { type: ControlType.Color, title: "Buttons", defaultValue: "rgba(255, 255, 255, 0.12)" },
    iconColor: { type: ControlType.Color, title: "Icons", defaultValue: "#FFFFFF" },
    font: {
        type: ControlType.Font,
        title: "Counter Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: { fontSize: 14, lineHeight: "1em", letterSpacing: "0em" },
    },
    textColor: {
        type: ControlType.Color,
        title: "Text",
        defaultValue: "#FFFFFF",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
