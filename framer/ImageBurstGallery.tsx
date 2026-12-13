/**
 * Image Burst Gallery by Cycloto (https://cycloto.com)
 *
 * A neat stack of image cards that flips open into a deep 3D collage.
 * Open (hover or click): the stack swings fast to almost edge-on while
 * the other cards pop out behind the top card one after another. It then
 * swings back towards you while the cards rush forward past the top card
 * and spread into the collage, settling with a soft overshoot.
 * Close (click again, or tap anywhere on phones and tablets): the collage
 * swings the same way, slowly at first and then faster, while the cards
 * gather in. At edge-on it snaps back flat as the single top card.
 *
 * - Desktop: the stack glides after the mouse (Mouse Follow), front
 *   cards moving more than back cards; hovering a card lifts it a little.
 * - Touch: press and hold a card to lift it; a quick tap closes.
 * - Fully responsive: card size is worked out from the frame size, and
 *   tall (portrait) frames get a taller, narrower collage.
 * - Keyboard: Tab to focus, Enter or Space to open and close, Esc to close.
 */
import * as React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
    animate,
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
    type MotionValue,
} from "framer-motion"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

type ImageItem = { src?: string; srcSet?: string; alt?: string }

interface Props {
    images: ImageItem[]
    openOn: "hover" | "click"
    tapAnywhereToClose: boolean
    cardSize: number
    cardRatio: number
    radius: number
    spread: number
    depth: number
    openTime: number
    closeTime: number
    hoverLift: number
    tilt: number
    follow: number
    shadow: boolean
    background: string
    canvasState: "open" | "closed"
    style?: React.CSSProperties
}

const IMG = "https://framerusercontent.com/images/"
const Q = "?scale-down-to=1024"

// Default photos, used when the Images list is empty (for example right
// after the component is added to a new project).
const DEFAULT_IMAGES: ImageItem[] = [
    { src: IMG + "qPxFRT0vlhA9INVX5Q71qayo2LU.jpg" + Q, alt: "Misty blue forest with a pink sun" },
    { src: IMG + "vVpRC5vMabd1kyk2oJKt4tms.jpg" + Q, alt: "Figure in a suit against an orange sunset" },
    { src: IMG + "3dEm7ijLvvJgfJu3UltTwlFk4.jpg" + Q, alt: "Red 3D shapes balanced on a stage" },
    { src: IMG + "tnhhSZFTZJJS9ozDNSjSwKHwJI.png" + Q, alt: "Glowing metallic figure in blue light" },
    { src: IMG + "EqGyob9RLzLbdzlMOMzTcUCQ8.jpg" + Q, alt: "Corduroy cap and yellow glasses on old books" },
    { src: IMG + "m8nuA78Jy1qwSjlEmuMbPwXh3A.jpg" + Q, alt: "Silhouette with open arms on a grassy hill" },
    { src: IMG + "9ml8npIXwB41Ep2YfYvMaCIdAT4.png" + Q, alt: "Daisies in a sunny meadow" },
    { src: IMG + "rMa6QNt6ZtAJvZ7EnXypmRLMg0.jpg" + Q, alt: "Empty road curving through a dark forest" },
    { src: IMG + "9ml8npIXwB41Ep2YfYvMaCIdAT4.png" + Q, alt: "Daisies in a sunny meadow" },
    { src: IMG + "vSx0VbbJ24LxDAbmt4GvmE0T4.png" + Q, alt: "Dropper bottle against a cloudy sky" },
    { src: IMG + "i3c0zjA3mltUEhHUQVnAk9jPiOE.png" + Q, alt: "Silhouette among glowing blue light panels" },
    { src: IMG + "MFnj3zPNsg32R3O4sQy0n8guuJI.jpg" + Q, alt: "Red, blue and pink abstract gradient" },
]

// Collage spots: [x in card widths, y in card heights, depth 0 (back) to 1 (front), size].
// Card 0 (the top of the closed stack) ends up at the back on the right;
// the rest come forward past it. Depths are uneven on purpose.
const SLOTS: [number, number, number, number][] = [
    [0.62, -0.06, 0.0, 1.0],
    [-0.1, 0.05, 1.0, 1.0],
    [0.98, -0.1, 0.78, 0.92],
    [-0.95, 0.14, 0.6, 0.96],
    [-0.15, -0.44, 0.24, 0.88],
    [0.5, 0.44, 0.48, 0.86],
    [-0.62, -0.3, 0.12, 0.92],
    [-0.45, 0.47, 0.36, 0.88],
    [1.36, 0.14, 0.18, 0.86],
    [-1.38, -0.02, 0.07, 0.95],
    [0.82, 0.34, 0.9, 0.84],
    [0.06, 0.58, 0.04, 0.92],
    [-0.78, -0.08, 0.86, 0.86],
    [0.26, -0.58, 0.14, 0.84],
]

function slotFor(i: number): [number, number, number, number] {
    const base = SLOTS[i % SLOTS.length]
    const loop = Math.floor(i / SLOTS.length)
    if (loop === 0) return base
    // Extra cards beyond the 14 spots tuck in behind, nudged sideways.
    const side = loop % 2 === 1 ? 1 : -1
    return [base[0] + side * 0.22 * loop, base[1] + 0.12 * loop, Math.max(0.02, base[2] - 0.35 * loop), base[3] * 0.9]
}

// Small repeatable "random" numbers (0..1) so every card is a bit different.
function hash(i: number, salt: number) {
    const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
    return s - Math.floor(s)
}

function clamp01(v: number) {
    return v < 0 ? 0 : v > 1 ? 1 : v
}

function easeOut(t: number) {
    return 1 - Math.pow(1 - t, 3)
}

function mix(a: number, b: number, t: number) {
    return a + (b - a) * t
}

type CardGeo = {
    // collage
    x: number
    y: number
    z: number
    size: number
    // flat stack
    stack: number
    // opening deck: top card in front, the rest behind it
    dx: number
    dy: number
    dz: number
    // closing deck: cards gathered in, top card at the back
    cx: number
    cy: number
    cz: number
    // when this card starts moving (0..~0.5 of a phase)
    deckLag: number
    spreadLag: number
}
type Geo = {
    cw: number
    ch: number
    cards: CardGeo[]
    perspective: number
    // free space between the cards and the frame edge (px), open / closed
    roomX: number
    roomY: number
    roomClosedX: number
    roomClosedY: number
}

interface CardProps {
    index: number
    image: ImageItem
    geoRef: React.MutableRefObject<Geo>
    spreadMv: MotionValue<number>
    deckMv: MotionValue<number>
    modeMv: MotionValue<number>
    hopMv: MotionValue<number>
    tickMv: MotionValue<number>
    width: number
    height: number
    radius: number
    lifted: boolean
    lift: number
    instant: boolean
    shadow: string
    onEnter: (i: number, e: React.PointerEvent) => void
    onLeave: (i: number) => void
    onDown: (i: number, e: React.PointerEvent) => void
    onUp: () => void
}

function Card(p: CardProps) {
    const { index, geoRef } = p
    // Card position = flat stack -> deck (deckMv) -> collage (spreadMv).
    // modeMv picks the deck: 0 = opening deck, 1 = closing deck.
    const transform = useTransform([p.spreadMv, p.deckMv, p.modeMv, p.tickMv, p.hopMv], (v: number[]) => {
        const c = geoRef.current.cards[index]
        if (!c) return "none"
        const m = v[2]
        // Cards pop out one after another on open; on close they all snap
        // back together.
        const lag = c.deckLag * (1 - m)
        const d = easeOut(clamp01((v[1] - lag) / (1 - lag)))
        const s = easeOut(clamp01((v[0] - c.spreadLag) / (1 - c.spreadLag)))
        // The group spins one way through edge-on. At edge-on the spin jumps
        // from +90 to -90 and the deck is mirrored (x and z flipped), which
        // looks identical, so the spin carries on in the same direction
        // without showing the cards' backs.
        const sign = v[4] ? -1 : 1
        const deckX = sign * mix(c.dx, c.cx, m)
        const deckY = mix(c.dy, c.cy, m)
        const deckZ = sign * mix(c.dz, c.cz, m)
        const x1 = deckX * d
        const y1 = deckY * d
        const z1 = mix(c.stack, deckZ, d)
        const x = mix(x1, c.x, s)
        const y = mix(y1, c.y, s)
        const z = mix(z1, c.z, s)
        const k = mix(1, c.size, s)
        return (
            "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px," + z.toFixed(2) + "px) scale(" + k.toFixed(4) + ")"
        )
    })

    return (
        <motion.div
            onPointerEnter={(e) => p.onEnter(index, e)}
            onPointerLeave={() => p.onLeave(index)}
            onPointerDown={(e) => p.onDown(index, e)}
            onPointerUp={p.onUp}
            onPointerCancel={p.onUp}
            style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: p.width,
                height: p.height,
                marginLeft: -p.width / 2,
                marginTop: -p.height / 2,
                transformStyle: "preserve-3d",
                transform,
                pointerEvents: "auto",
            }}
        >
            <motion.div
                initial={false}
                animate={{ y: p.lifted ? -p.lift : 0, scale: p.lifted ? 1.025 : 1 }}
                transition={p.instant ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
                style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: p.radius,
                    overflow: "hidden",
                    background: "#1a1a1a",
                    boxShadow: p.shadow,
                }}
            >
                <img
                    src={p.image.src}
                    srcSet={p.image.srcSet}
                    alt={p.image.alt || "Gallery image " + (index + 1)}
                    draggable={false}
                    loading={index < 3 ? "eager" : "lazy"}
                    decoding="async"
                    style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        pointerEvents: "none",
                        WebkitTouchCallout: "none",
                    }}
                />
            </motion.div>
        </motion.div>
    )
}

/**
 * Image Burst Gallery
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 * @framerDisableUnlink
 */
export default function ImageBurstGallery(props: Props) {
    const {
        images = [],
        openOn = "hover",
        tapAnywhereToClose = true,
        cardSize = 26,
        cardRatio = 1.4,
        radius = 14,
        spread = 100,
        depth = 100,
        openTime = 1,
        closeTime = 1,
        hoverLift = 14,
        tilt = 0,
        follow = 50,
        shadow = true,
        background = "#000000",
        canvasState = "open",
        style,
    } = props

    const isStatic = useIsStaticRenderer()
    const reduceMotion = !!useReducedMotion()
    const instant = isStatic || reduceMotion
    const rootRef = useRef<HTMLDivElement>(null)

    const list = useMemo(() => {
        const valid = (images || []).filter((im) => im && im.src)
        return valid.length ? valid : DEFAULT_IMAGES
    }, [images])
    const n = list.length

    // ---------- size ----------
    const [size, setSize] = useState({ w: 1200, h: 800 })
    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const measure = () => {
            const w = el.offsetWidth
            const h = el.offsetHeight
            if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
        }
        measure()
        if (typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    // ---------- layout ----------
    const geo: Geo = useMemo(() => {
        const W = size.w
        const H = size.h
        const portrait = W / H < 0.9
        const small = W < 810
        const xs = (portrait ? 0.6 : 1) * (spread / 100)
        const ys = (portrait ? 1.6 : 1) * (spread / 100)
        const ratio = Math.max(0.4, cardRatio)
        const d = Math.max(0, depth / 100)

        const raw = list.map((_, i) => slotFor(i))
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
        raw.forEach(([x, y]) => {
            minX = Math.min(minX, x); maxX = Math.max(maxX, x)
            minY = Math.min(minY, y); maxY = Math.max(maxY, y)
        })
        const cx = (minX + maxX) / 2
        const cy = (minY + maxY) / 2
        const halfX = ((maxX - minX) / 2) * xs + 0.1 * d
        const halfY = ((maxY - minY) / 2) * ys

        // Front cards look bigger through the perspective; leave room.
        const grow = 1 + 0.25 * d
        const byW = (W * 0.56) / ((halfX + 0.5) * grow)
        const byH = (H * 0.56) / ((halfY + 0.5) * ratio * grow)
        const byPct = W * (cardSize / 100) * (small ? 1.6 : 1)
        const cw = Math.max(40, Math.min(byPct, byW, byH))
        const ch = cw * ratio

        // Opening deck: uneven gaps going back from the top card. The deck is
        // centred on the pivot, so edge-on it fans out on both sides.
        const gaps = raw.map((_, i) => (i > 0 ? cw * (0.05 + 0.07 * hash(i, 1)) * Math.max(0.3, d) : 0))
        const total = gaps.reduce((a, b) => a + b, 0)
        let back = 0
        const cards = raw.map(([x, y, z, sz], i) => {
            back += gaps[i]
            const colX = (x - cx) * xs * cw
            const colY = (y - cy) * ys * ch
            const colZ = (z - 0.5) * cw * 2.0 * d
            return {
                x: colX,
                y: colY,
                z: colZ,
                size: sz,
                stack: -i * 0.8,
                dx: (hash(i, 2) - 0.5) * cw * 0.1,
                dy: (hash(i, 3) - 0.5) * ch * 0.2,
                dz: total / 2 - back,
                cx: colX * 0.12,
                cy: colY * 0.3,
                cz: colZ * 0.3,
                deckLag: n > 1 ? (i / (n - 1)) * 0.45 : 0,
                spreadLag: hash(i, 4) * 0.14,
            }
        })
        // How far the group can glide before cards get cut off by the frame.
        let ex = 0
        let ey = 0
        cards.forEach((c) => {
            ex = Math.max(ex, Math.abs(c.x) + (cw * c.size) / 2)
            ey = Math.max(ey, Math.abs(c.y) + (ch * c.size) / 2)
        })
        return {
            cw,
            ch,
            cards,
            perspective: cw * 7.5,
            roomX: Math.max(0, W / 2 - ex * grow),
            roomY: Math.max(0, H / 2 - ey * grow),
            roomClosedX: Math.max(0, W / 2 - cw * 0.6),
            roomClosedY: Math.max(0, H / 2 - ch * 0.6),
        }
    }, [size.w, size.h, list, n, spread, depth, cardSize, cardRatio])

    // Cards read the layout from a ref; bump `tick` so they redraw on change.
    const geoRef = useRef(geo)
    geoRef.current = geo
    const tickMv = useMotionValue(0)
    useEffect(() => {
        tickMv.set(tickMv.get() + 1)
    }, [geo, tickMv])

    // ---------- motion values ----------
    // spin:     swing of the whole group (deg)
    // deckMv:   0 = flat stack, 1 = spread into a deck
    // spreadMv: 0 = deck, 1 = collage
    // modeMv:   which deck (0 = opening, 1 = closing)
    const startOpen = isStatic && canvasState === "open"
    const spin = useMotionValue(0)
    const deckMv = useMotionValue(startOpen ? 1 : 0)
    const spreadMv = useMotionValue(startOpen ? 1 : 0)
    const modeMv = useMotionValue(0)
    const hopMv = useMotionValue(0)

    // Canvas: always show the chosen still state.
    useEffect(() => {
        if (!isStatic) return
        const o = canvasState === "open"
        spin.set(0)
        deckMv.set(o ? 1 : 0)
        spreadMv.set(o ? 1 : 0)
        modeMv.set(0)
        hopMv.set(0)
    }, [isStatic, canvasState, spin, deckMv, spreadMv, modeMv, hopMv])

    // ---------- state ----------
    const [liveOpen, setLiveOpen] = useState(false)
    const open = isStatic ? canvasState === "open" : liveOpen
    const [hoverIdx, setHoverIdx] = useState(-1)
    const [pressIdx, setPressIdx] = useState(-1)
    const [canHover, setCanHover] = useState(false)

    const suppressHover = useRef(false)
    const hoverOpenedAt = useRef(0)
    const longPress = useRef(false)
    const pressTimer = useRef<any>(null)
    const runId = useRef(0)
    const running = useRef<any[]>([])

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
        const update = () => setCanHover(mq.matches)
        update()
        if (mq.addEventListener) mq.addEventListener("change", update)
        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", update)
        }
    }, [])

    // Optional mouse tilt (springy) on the open collage.
    const rx = useMotionValue(0)
    const ry = useMotionValue(0)
    const srx = useSpring(rx, { stiffness: 90, damping: 18 })
    const sry = useSpring(ry, { stiffness: 90, damping: 18 })

    // Mouse follow: the whole stack glides softly towards the cursor.
    // It moves in 3D, so front cards shift more than back cards (parallax).
    const fx = useMotionValue(0)
    const fy = useMotionValue(0)
    const sfx = useSpring(fx, { stiffness: 60, damping: 16, mass: 0.8 })
    const sfy = useSpring(fy, { stiffness: 60, damping: 16, mass: 0.8 })

    const stopRunning = () => {
        running.current.forEach((c) => c && c.stop && c.stop())
        running.current = []
    }
    useEffect(
        () => () => {
            runId.current++
            stopRunning()
            clearTimeout(pressTimer.current)
        },
        []
    )

    const tween = (mv: MotionValue<number>, to: any, opts: any) => {
        const c = animate(mv, to, opts)
        running.current.push(c)
        return c
    }

    // Timeline, matched to the reference frame by frame (at Open Time 1s).
    // The group always spins the same way, like a card turning over:
    //  open  0.00-0.26s  speed up into edge-on; cards pop out behind the top
    //                    card one after another
    //        0.26-0.47s  carry on turning, fast, to ~20deg; cards spread out
    //        ...-2.27s   long soft settle to flat
    //  close  the opening in reverse: slow start, fast into edge-on while
    //         the cards gather, then ease out into the flat stack (~0.9s)
    const play = useCallback(
        async (toOpen: boolean) => {
            const id = ++runId.current
            stopRunning()

            if (reduceMotion) {
                spin.set(0)
                modeMv.set(0)
                hopMv.set(0)
                deckMv.set(toOpen ? 1 : 0)
                spreadMv.set(toOpen ? 1 : 0)
                return
            }

            // Half turn to edge-on, then hop to the mirrored side and keep
            // turning the same way. Skipped when already past the hop.
            const turnToEdge = async (dur: number, ease: any, extra: any[]) => {
                if (spin.get() <= -45) return true
                await Promise.all([tween(spin, 90, { duration: dur, ease }), ...extra])
                if (id !== runId.current) return false
                hopMv.set(1 - hopMv.get())
                spin.set(-90)
                return true
            }

            if (toOpen) {
                const T = Math.max(0.3, openTime)
                // Starting from (nearly) closed: use the opening deck.
                if (deckMv.get() < 0.05) {
                    modeMv.set(0)
                    hopMv.set(0)
                }
                const p1 = 0.26 * T // accelerate into edge-on (frames 11-19)
                const p2 = 0.21 * T // keep turning, fast, to ~-20deg (frames 19-26)
                const p3 = 1.8 * T // long soft settle to flat (frames 26-86)
                const ok = await turnToEdge(p1, [0.45, 0, 0.9, 0.55], [
                    tween(deckMv, 1, { duration: p1, ease: "linear" }),
                ])
                if (!ok) return
                deckMv.set(1)
                const from = spin.get()
                const mid = Math.max(from, -22)
                await Promise.all([
                    tween(spin, [from, mid, 0], {
                        duration: p2 + p3,
                        times: [0, p2 / (p2 + p3), 1],
                        ease: [
                            [0.15, 0.75, 0.4, 1],
                            [0.2, 0.5, 0.4, 1],
                        ],
                    }),
                    tween(spreadMv, 1, { duration: 0.6 * T, ease: "linear" }),
                ])
            } else {
                // Closing = the opening played backwards: the collage starts
                // turning slowly and speeds up back the way it came, the cards
                // gather into the same tight deck, then it slows down into the
                // flat stack.
                const T = Math.max(0.3, closeTime)
                const a = 0.4 * T // slow start (reverse of the open's settle)
                const b = 0.21 * T // fast into edge-on while cards gather
                const c = 0.26 * T // ease out of edge-on into the stack
                if (spreadMv.get() > 0.95) {
                    modeMv.set(0)
                    hopMv.set(1)
                }
                if (spin.get() < 45) {
                    const from = spin.get()
                    const mid = Math.min(from, -22)
                    const gather = Math.min(0.6 * T, a + b)
                    await Promise.all([
                        tween(spin, [from, mid, -90], {
                            duration: a + b,
                            times: [0, a / (a + b), 1],
                            ease: [
                                [0.6, 0, 0.8, 0.5],
                                [0.6, 0, 0.85, 0.25],
                            ],
                        }),
                        tween(spreadMv, 0, { duration: gather, delay: a + b - gather, ease: "linear" }),
                    ])
                    if (id !== runId.current) return
                    hopMv.set(1 - hopMv.get())
                    spin.set(90)
                }
                await Promise.all([
                    tween(spin, 0, { duration: c, ease: [0.1, 0.45, 0.55, 1] }),
                    tween(spreadMv, 0, { duration: c, ease: "linear" }),
                    tween(deckMv, 0, { duration: c, ease: "linear" }),
                ])
                if (id !== runId.current) return
                modeMv.set(0)
                hopMv.set(0)
            }
        },
        [openTime, closeTime, reduceMotion, spin, deckMv, spreadMv, modeMv, hopMv]
    )

    const setOpen = useCallback(
        (o: boolean) => {
            setLiveOpen(o)
            play(o)
        },
        [play]
    )

    const close = useCallback(() => {
        setOpen(false)
        setHoverIdx(-1)
        setPressIdx(-1)
        rx.set(0)
        ry.set(0)
    }, [setOpen, rx, ry])

    // Tap / click anywhere outside closes.
    useEffect(() => {
        if (isStatic || !liveOpen || !tapAnywhereToClose) return
        const onDown = (e: PointerEvent) => {
            const root = rootRef.current
            if (root && e.target instanceof Node && root.contains(e.target)) return
            close()
        }
        document.addEventListener("pointerdown", onDown, true)
        return () => document.removeEventListener("pointerdown", onDown, true)
    }, [isStatic, liveOpen, tapAnywhereToClose, close])

    const toggle = () => {
        if (liveOpen) {
            suppressHover.current = true
            close()
        } else {
            setOpen(true)
        }
    }

    const onRootClick = () => {
        if (isStatic) return
        if (longPress.current) {
            longPress.current = false
            return
        }
        // A click right after hover opened it means "open", not "close".
        if (liveOpen && Date.now() - hoverOpenedAt.current < 900) return
        toggle()
    }

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            toggle()
        } else if (e.key === "Escape" && liveOpen) {
            close()
        }
    }

    // Pointer moves are batched to one update per animation frame.
    const movePoint = useRef<{ x: number; y: number } | null>(null)
    const moveFrame = useRef(0)
    useEffect(() => () => cancelAnimationFrame(moveFrame.current), [])

    const applyMove = () => {
        moveFrame.current = 0
        const pt = movePoint.current
        const root = rootRef.current
        if (!pt || !root) return
        const r = root.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return
        // -1 (left / top edge) to 1 (right / bottom edge)
        const nx = Math.max(-1, Math.min(1, ((pt.x - r.left) / r.width - 0.5) * 2))
        const ny = Math.max(-1, Math.min(1, ((pt.y - r.top) / r.height - 0.5) * 2))
        if (follow > 0) {
            // Glide at most into the free space around the cards (so they
            // are not cut off), never more than 18% of the frame, with a
            // small minimum so the effect is still felt on full layouts.
            const g = geoRef.current
            const roomX = liveOpen ? g.roomX : g.roomClosedX
            const roomY = liveOpen ? g.roomY : g.roomClosedY
            const amt = follow / 100
            const maxX = amt * Math.max(r.width * 0.03, Math.min(r.width * 0.18, roomX))
            const maxY = amt * Math.max(r.height * 0.03, Math.min(r.height * 0.18, roomY))
            fx.set(nx * maxX)
            fy.set(ny * maxY)
        }
        if (liveOpen && tilt > 0) {
            ry.set(nx * tilt)
            rx.set(-ny * tilt)
        }
    }

    const onRootMove = (e: React.PointerEvent) => {
        if (isStatic || !canHover || reduceMotion || e.pointerType !== "mouse") return
        movePoint.current = { x: e.clientX, y: e.clientY }
        if (!moveFrame.current) moveFrame.current = requestAnimationFrame(applyMove)
    }

    const onRootLeave = () => {
        cancelAnimationFrame(moveFrame.current)
        moveFrame.current = 0
        movePoint.current = null
        suppressHover.current = false
        setHoverIdx(-1)
        rx.set(0)
        ry.set(0)
        fx.set(0)
        fy.set(0)
    }

    const onCardEnter = (i: number, e: React.PointerEvent) => {
        if (isStatic || e.pointerType !== "mouse" || !canHover) return
        if (!liveOpen) {
            if (openOn === "hover" && !suppressHover.current) {
                hoverOpenedAt.current = Date.now()
                setOpen(true)
            }
            return
        }
        setHoverIdx(i)
    }

    const onCardLeave = (i: number) => {
        setHoverIdx((h) => (h === i ? -1 : h))
    }

    const onCardDown = (i: number, e: React.PointerEvent) => {
        if (isStatic || e.pointerType === "mouse" || !liveOpen) return
        longPress.current = false
        setPressIdx(i)
        clearTimeout(pressTimer.current)
        pressTimer.current = setTimeout(() => {
            longPress.current = true
        }, 350)
    }

    const onCardUp = () => {
        clearTimeout(pressTimer.current)
        setPressIdx(-1)
    }

    const cardShadow = shadow ? "0 18px 40px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.3)" : "none"

    return (
        <div
            ref={rootRef}
            className="cyc-fsg"
            role="button"
            tabIndex={0}
            aria-expanded={open}
            aria-label={open ? "Close image stack" : "Open image stack"}
            onClick={onRootClick}
            onKeyDown={onKeyDown}
            onPointerMove={onRootMove}
            onPointerLeave={onRootLeave}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                background,
                perspective: geo.perspective,
                overflow: "hidden",
                cursor: "pointer",
                userSelect: "none",
                WebkitUserSelect: "none",
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
                outline: "none",
            }}
        >
            <style>{".cyc-fsg:focus-visible{box-shadow:inset 0 0 0 2px #4d9fff;}"}</style>
            <motion.div
                style={{
                    position: "absolute",
                    inset: 0,
                    transformStyle: "preserve-3d",
                    pointerEvents: "none",
                    x: instant ? 0 : sfx,
                    y: instant ? 0 : sfy,
                    rotateX: instant ? 0 : srx,
                    rotateY: instant ? 0 : sry,
                }}
            >
                <motion.div
                    style={{
                        position: "absolute",
                        inset: 0,
                        transformStyle: "preserve-3d",
                        pointerEvents: "none",
                        rotateY: spin,
                    }}
                >
                    {list.map((im, i) => (
                        <Card
                            key={i}
                            index={i}
                            image={im}
                            geoRef={geoRef}
                            spreadMv={spreadMv}
                            deckMv={deckMv}
                            modeMv={modeMv}
                            hopMv={hopMv}
                            tickMv={tickMv}
                            width={geo.cw}
                            height={geo.ch}
                            radius={radius}
                            lifted={open && (hoverIdx === i || pressIdx === i)}
                            lift={hoverLift * Math.max(0.5, Math.min(1.3, geo.cw / 260))}
                            instant={instant}
                            shadow={cardShadow}
                            onEnter={onCardEnter}
                            onLeave={onCardLeave}
                            onDown={onCardDown}
                            onUp={onCardUp}
                        />
                    ))}
                </motion.div>
            </motion.div>
        </div>
    )
}

addPropertyControls(ImageBurstGallery, {
    images: {
        type: ControlType.Array,
        title: "Images",
        control: { type: ControlType.ResponsiveImage },
        maxCount: 24,
    },
    openOn: {
        type: ControlType.Enum,
        title: "Open On",
        options: ["hover", "click"],
        optionTitles: ["Hover or Click", "Click Only"],
        displaySegmentedControl: true,
        defaultValue: "hover",
    },
    tapAnywhereToClose: {
        type: ControlType.Boolean,
        title: "Tap Outside",
        enabledTitle: "Closes",
        disabledTitle: "Ignore",
        defaultValue: true,
    },
    cardSize: {
        type: ControlType.Number,
        title: "Card Size",
        min: 8,
        max: 40,
        step: 1,
        unit: "%",
        defaultValue: 26,
    },
    cardRatio: {
        type: ControlType.Number,
        title: "Card Height",
        min: 0.6,
        max: 2,
        step: 0.05,
        unit: "x",
        defaultValue: 1.4,
    },
    radius: { type: ControlType.Number, title: "Radius", min: 0, max: 60, step: 1, defaultValue: 14 },
    spread: { type: ControlType.Number, title: "Spread", min: 40, max: 160, step: 5, unit: "%", defaultValue: 100 },
    depth: { type: ControlType.Number, title: "Depth", min: 0, max: 200, step: 5, unit: "%", defaultValue: 100 },
    openTime: { type: ControlType.Number, title: "Open Time", min: 0.3, max: 4, step: 0.1, unit: "s", defaultValue: 1 },
    closeTime: { type: ControlType.Number, title: "Close Time", min: 0.3, max: 4, step: 0.05, unit: "s", defaultValue: 1 },
    hoverLift: {
        type: ControlType.Number,
        title: "Hover Lift",
        min: 0,
        max: 40,
        step: 1,
        unit: "px",
        defaultValue: 14,
        description: "For a 260px card; scales with the card size.",
    },
    tilt: { type: ControlType.Number, title: "Mouse Tilt", min: 0, max: 20, step: 1, unit: "°", defaultValue: 0 },
    follow: {
        type: ControlType.Number,
        title: "Mouse Follow",
        min: 0,
        max: 100,
        step: 5,
        unit: "%",
        defaultValue: 50,
        description: "Mouse and trackpad only. Stays inside the frame.",
    },
    shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: true },
    background: { type: ControlType.Color, title: "Background", defaultValue: "#000000" },
    canvasState: {
        type: ControlType.Enum,
        title: "Canvas View",
        options: ["open", "closed"],
        optionTitles: ["Open", "Closed"],
        displaySegmentedControl: true,
        defaultValue: "open",
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
