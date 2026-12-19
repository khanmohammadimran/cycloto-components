// Live CMS Search by Cycloto · https://cycloto.com
import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { motion, AnimatePresence, LayoutGroup } from "framer-motion"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const norm = (s: string) =>
    String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()

const sel = (name: string) =>
    '[data-framer-name="' + String(name).replace(/["\\]/g, "\\$&") + '"]'

const fill = (tpl: string, vars: Record<string, string | number>) =>
    String(tpl || "").replace(/\{(\w+)\}/g, (m, k) =>
        k in vars ? String(vars[k]) : m
    )

const listNames = (s: string) =>
    String(s || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)

type Tag = { label: string; count: number; first: number }

function collectRanges(roots: HTMLElement[], terms: string[], out: Range[]) {
    if (!terms.length) return
    for (const root of roots) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        let node = walker.nextNode() as Text | null
        while (node) {
            const lower = node.data.toLowerCase()
            for (const t of terms) {
                let i = lower.indexOf(t)
                while (i !== -1) {
                    const r = document.createRange()
                    r.setStart(node, i)
                    r.setEnd(node, i + t.length)
                    out.push(r)
                    i = lower.indexOf(t, i + t.length)
                }
            }
            node = walker.nextNode() as Text | null
        }
    }
}

const SearchIcon = ({ size = 18 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0, display: "block" }}
    >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
    </svg>
)

const CloseIcon = ({ size = 12 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        aria-hidden="true"
        style={{ display: "block" }}
    >
        <path d="M6 6l12 12M18 6 6 18" />
    </svg>
)

/**
 * Live CMS Search
 *
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function LiveCMSSearch(props) {
    const {
        itemLayer,
        categoryLayer,
        searchIn,
        placeholder,
        shortcut,
        match,
        urlSync,
        highlight,
        highlightColor,
        pills,
        results,
        empty,
        font,
        pillFont,
        box,
        pill,
        metaColor,
        layout,
        canvas,
        animate,
        style,
    } = props

    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const rid = (React as any).useId
        ? (React as any).useId().replace(/[^a-zA-Z0-9]/g, "")
        : "a"
    const cls = "cyc-search-" + rid
    const hlName = "cyc-hl-" + rid

    const inputRef = useRef<HTMLInputElement>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const [narrow, setNarrow] = useState(false)
    const tagsKey = useRef("")
    const ready = useRef(false)

    const [query, setQuery] = useState("")
    const [tag, setTag] = useState<string | null>(null)
    const [tags, setTags] = useState<Tag[]>([])
    const [visible, setVisible] = useState(0)
    const [total, setTotal] = useState(0)
    const [focused, setFocused] = useState(false)
    const [canHover, setCanHover] = useState(false)

    // Read ?q= and ?tag= from the address on load
    useEffect(() => {
        if (isCanvas) return
        try {
            setCanHover(window.matchMedia("(hover: hover)").matches)
            if (urlSync) {
                const p = new URLSearchParams(window.location.search)
                const q = p.get("q")
                const t = p.get("tag")
                if (q) setQuery(q)
                if (t) setTag(t)
            }
        } catch (e) {}
        ready.current = true
    }, [])

    // Keep the address in sync (no page reload, no history spam)
    useEffect(() => {
        if (isCanvas || !urlSync || !ready.current) return
        const id = setTimeout(() => {
            try {
                const url = new URL(window.location.href)
                if (query.trim()) url.searchParams.set("q", query.trim())
                else url.searchParams.delete("q")
                if (tag) url.searchParams.set("tag", tag)
                else url.searchParams.delete("tag")
                if (url.href !== window.location.href)
                    window.history.replaceState(window.history.state, "", url.href)
            } catch (e) {}
        }, 250)
        return () => clearTimeout(id)
    }, [query, tag, urlSync])

    // "/" or Cmd/Ctrl + K focuses the search
    useEffect(() => {
        if (isCanvas || !shortcut) return
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement
            const typing =
                t &&
                (t.tagName === "INPUT" ||
                    t.tagName === "TEXTAREA" ||
                    t.tagName === "SELECT" ||
                    t.isContentEditable)
            const k = e.key
            if (
                (k === "/" && !typing) ||
                ((e.metaKey || e.ctrlKey) && (k === "k" || k === "K"))
            ) {
                e.preventDefault()
                inputRef.current?.focus()
            }
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [shortcut])

    // The filter: finds every layer named "Search Item" and shows/hides it
    useEffect(() => {
        if (isCanvas || typeof document === "undefined") return
        const terms = norm(query).split(" ").filter(Boolean)
        const rawTerms = query.toLowerCase().split(/\s+/).filter(Boolean)
        const tagN = tag ? norm(tag) : ""
        const fields = listNames(searchIn)
        const hlReg =
            typeof CSS !== "undefined" &&
            (CSS as any).highlights &&
            typeof (window as any).Highlight === "function"
                ? (CSS as any).highlights
                : null
        let raf = 0

        const run = () => {
            raf = 0
            const found = Array.from(
                document.querySelectorAll<HTMLElement>(sel(itemLayer))
            )
            const items = found.filter(
                (el) => !found.some((o) => o !== el && o.contains(el))
            )
            const counts = new Map<string, Tag>()
            const ranges: Range[] = []
            let shown = 0

            items.forEach((el, i) => {
                const tagLabels = Array.from(
                    el.querySelectorAll<HTMLElement>(sel(categoryLayer))
                )
                    .map((t) => (t.textContent || "").trim())
                    .filter(Boolean)
                tagLabels.forEach((label) => {
                    const k = norm(label)
                    const c = counts.get(k)
                    if (c) c.count++
                    else counts.set(k, { label, count: 1, first: i })
                })
                const roots = fields.length
                    ? fields.flatMap((n) =>
                          Array.from(el.querySelectorAll<HTMLElement>(sel(n)))
                      )
                    : [el]
                const text = norm(roots.map((r) => r.textContent || "").join(" "))
                const tagOk = !tagN || tagLabels.some((t) => norm(t) === tagN)
                const textOk =
                    !terms.length ||
                    (match === "any"
                        ? terms.some((t) => text.includes(t))
                        : terms.every((t) => text.includes(t)))
                const show = tagOk && textOk
                const wasHidden = el.dataset.cycHidden === "1"
                if (show) {
                    shown++
                    if (wasHidden) {
                        el.style.display = ""
                        delete el.dataset.cycHidden
                        if (animate && el.animate)
                            el.animate(
                                [
                                    { opacity: 0, transform: "translateY(12px) scale(0.98)" },
                                    { opacity: 1, transform: "none" },
                                ],
                                { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
                            )
                    }
                    if (highlight && hlReg) collectRanges(roots, rawTerms, ranges)
                } else if (!wasHidden) {
                    el.style.display = "none"
                    el.dataset.cycHidden = "1"
                }
            })

            if (hlReg) {
                if (ranges.length)
                    hlReg.set(hlName, new (window as any).Highlight(...ranges))
                else hlReg.delete(hlName)
            }

            const list = Array.from(counts.values())
            if (pills.sort === "az")
                list.sort((a, b) => a.label.localeCompare(b.label))
            else if (pills.sort === "order") list.sort((a, b) => a.first - b.first)
            else list.sort((a, b) => b.count - a.count || a.first - b.first)
            const key = JSON.stringify(list.map((t) => [t.label, t.count]))
            if (key !== tagsKey.current) {
                tagsKey.current = key
                setTags(list)
            }
            setVisible(shown)
            setTotal(items.length)
        }

        run()
        const mo = new MutationObserver(() => {
            if (!raf) raf = requestAnimationFrame(run)
        })
        mo.observe(document.body, { childList: true, subtree: true })
        return () => {
            mo.disconnect()
            if (raf) cancelAnimationFrame(raf)
        }
    }, [query, tag, itemLayer, categoryLayer, searchIn, match, highlight, animate, pills.sort])

    // Put everything back if the search bar is removed
    useEffect(() => {
        if (isCanvas) return
        return () => {
            document
                .querySelectorAll<HTMLElement>("[data-cyc-hidden]")
                .forEach((el) => {
                    el.style.display = ""
                    delete el.dataset.cycHidden
                })
            try {
                ;(CSS as any).highlights?.delete(hlName)
            } catch (e) {}
        }
    }, [])

    // Narrow layout (phones): measured on the search bar itself
    useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const check = () => setNarrow(el.offsetWidth < 600)
        const ro = new ResizeObserver(check)
        ro.observe(el)
        check()
        return () => ro.disconnect()
    }, [])

    // Canvas preview data
    const canvasTags: Tag[] = listNames(canvas.tags).map((label, i) => ({
        label,
        count: Math.max(1, 4 - i),
        first: i,
    }))
    const showTags = isCanvas ? canvasTags : tags
    const shownCount = isCanvas ? (canvas.empty ? 0 : 12) : visible
    const totalCount = isCanvas ? 12 : total
    const q = isCanvas && canvas.empty ? "chairs" : query
    const isEmpty = isCanvas ? canvas.empty : total > 0 && visible === 0
    const activeTag = isCanvas ? null : tag

    const reset = () => {
        setQuery("")
        setTag(null)
        inputRef.current?.focus()
    }

    const center = layout.align === "center"
    const scroll = pills.overflow === "scroll" || (pills.overflow === "auto" && narrow)
    const h = box.height
    const padL = Math.round(h * 0.34)
    const padR = Math.round(h * 0.2)

    const css =
        "." + cls + " input::placeholder{color:" + box.placeholder + ";opacity:1}" +
        "." + cls + " input{-webkit-appearance:none;appearance:none}" +
        "." + cls + "-pills::-webkit-scrollbar{display:none}" +
        (scroll
            ? "." + cls + "-pills{padding-right:32px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent)}"
            : "") +
        "." + cls + " .cyc-pill:hover .cyc-pill-base{background:" + pill.hoverFill + "}" +
        "." + cls + " .cyc-pill:focus-visible{outline:2px solid " + box.focusBorder + ";outline-offset:2px}" +
        "." + cls + " .cyc-clear:hover{background:" + box.clearHover + "}" +
        "::highlight(" + hlName + "){background-color:" + highlightColor + "}"

    const ring =
        "inset 0 0 0 1px " + (focused ? box.focusBorder : box.border) +
        ", 0 0 0 " + (focused ? 4 : 0) + "px " + box.ring +
        (box.shadow ? ", 0 1px 2px rgba(0,0,0,0.04), 0 12px 32px -16px rgba(0,0,0,0.18)" : "")

    const metaText =
        shownCount === totalCount && !q.trim() && !activeTag
            ? fill(results.allText, { count: shownCount, total: totalCount })
            : fill(results.text, { count: shownCount, total: totalCount })

    return (
        <div
            ref={rootRef}
            className={cls}
            style={{
                ...style,
                display: "flex",
                flexDirection: "column",
                alignItems: center ? "center" : "stretch",
                gap: layout.gap,
                width: "100%",
                boxSizing: "border-box",
            }}
        >
            <style>{css}</style>

            {/* Search box */}
            <div
                role="search"
                onMouseDown={(e) => {
                    if (e.target !== inputRef.current) {
                        e.preventDefault()
                        inputRef.current?.focus()
                    }
                }}
                style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                    maxWidth: center ? layout.maxWidth : undefined,
                    height: h,
                    padding: "0 " + padR + "px 0 " + padL + "px",
                    boxSizing: "border-box",
                    borderRadius: box.radius,
                    background: box.fill,
                    boxShadow: ring,
                    transition: "box-shadow 0.25s ease",
                    cursor: "text",
                }}
            >
                <span
                    style={{
                        color: focused ? box.text : box.icon,
                        transition: "color 0.25s ease",
                        display: "flex",
                    }}
                >
                    <SearchIcon size={Math.round(h * 0.33)} />
                </span>
                <input
                    ref={inputRef}
                    type="text"
                    role="searchbox"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label={placeholder}
                    placeholder={placeholder}
                    value={isCanvas ? q : query}
                    readOnly={isCanvas}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            if (query) setQuery("")
                            else inputRef.current?.blur()
                        }
                        if (e.key === "Enter") inputRef.current?.blur()
                    }}
                    style={{
                        flex: "1 1 0px",
                        minWidth: 0,
                        height: "100%",
                        border: "none",
                        outline: "none",
                        background: "transparent",
                        padding: 0,
                        margin: 0,
                        color: box.text,
                        ...font,
                    }}
                />
                <AnimatePresence initial={false} mode="popLayout">
                    {q ? (
                        <motion.button
                            key="clear"
                            type="button"
                            className="cyc-clear"
                            aria-label={box.clearLabel}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                                setQuery("")
                                inputRef.current?.focus()
                            }}
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.6 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            style={{
                                flexShrink: 0,
                                width: 28,
                                height: 28,
                                borderRadius: 100,
                                border: "none",
                                padding: 0,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: box.clearFill,
                                color: box.text,
                                cursor: "pointer",
                                transition: "background 0.2s ease",
                            }}
                        >
                            <CloseIcon />
                        </motion.button>
                    ) : shortcut && (canHover || isCanvas) && !focused ? (
                        <motion.kbd
                            key="kbd"
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            style={{
                                flexShrink: 0,
                                minWidth: 24,
                                height: 24,
                                padding: "0 7px",
                                boxSizing: "border-box",
                                borderRadius: 7,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                boxShadow: "inset 0 0 0 1px " + box.border,
                                color: box.icon,
                                marginRight: Math.max(0, padL - padR - 4),
                                ...pillFont,
                                fontSize: 12,
                                lineHeight: 1,
                            }}
                        >
                            /
                        </motion.kbd>
                    ) : null}
                </AnimatePresence>
            </div>

            {/* Category pills + result count */}
            {(pills.show || results.show) && (
                <div
                    style={{
                        display: "flex",
                        flexDirection: center || narrow ? "column" : "row",
                        flexWrap: center || narrow ? "nowrap" : "wrap",
                        alignItems: center ? "center" : narrow ? "flex-start" : "center",
                        justifyContent: center ? "center" : "space-between",
                        gap: 12,
                        width: "100%",
                        minWidth: 0,
                    }}
                >
                    {pills.show && showTags.length > 0 && (
                        <LayoutGroup id={cls}>
                            <div
                                className={cls + "-pills"}
                                role="group"
                                aria-label={pills.groupLabel}
                                style={{
                                    display: "flex",
                                    flexWrap: scroll ? "nowrap" : "wrap",
                                    justifyContent: center ? "center" : "flex-start",
                                    gap: pill.gap,
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    flex: center ? "0 1 auto" : narrow ? "0 0 auto" : "1 1 0px",
                                    width: center ? undefined : "100%",
                                    boxSizing: "border-box",
                                    overflowX: scroll ? "auto" : "visible",
                                    scrollbarWidth: "none",
                                }}
                            >
                                {[{ label: pills.allLabel, count: totalCount, first: -1, all: true } as any]
                                    .concat(showTags)
                                    .map((t: any) => {
                                        const active = t.all
                                            ? !activeTag
                                            : !!activeTag && norm(activeTag) === norm(t.label)
                                        return (
                                            <button
                                                key={t.all ? "__all" : t.label}
                                                type="button"
                                                className="cyc-pill"
                                                aria-pressed={active}
                                                onClick={() =>
                                                    setTag(t.all || active ? null : t.label)
                                                }
                                                style={{
                                                    position: "relative",
                                                    flexShrink: 0,
                                                    height: pill.height,
                                                    padding: "0 " + pill.padding + "px",
                                                    border: "none",
                                                    borderRadius: pill.radius,
                                                    background: "transparent",
                                                    cursor: "pointer",
                                                    color: active ? pill.activeText : pill.text,
                                                    transition: "color 0.3s ease",
                                                    whiteSpace: "nowrap",
                                                    WebkitTapHighlightColor: "transparent",
                                                    ...pillFont,
                                                }}
                                            >
                                                <span
                                                    className="cyc-pill-base"
                                                    style={{
                                                        position: "absolute",
                                                        inset: 0,
                                                        borderRadius: pill.radius,
                                                        background: pill.fill,
                                                        boxShadow: "inset 0 0 0 1px " + pill.border,
                                                        transition: "background 0.2s ease",
                                                    }}
                                                />
                                                {active && (
                                                    <motion.span
                                                        layoutId={cls + "-active"}
                                                        transition={
                                                            animate
                                                                ? { duration: 0.4, ease: EASE }
                                                                : { duration: 0 }
                                                        }
                                                        style={{
                                                            position: "absolute",
                                                            inset: 0,
                                                            borderRadius: pill.radius,
                                                            background: pill.activeFill,
                                                        }}
                                                    />
                                                )}
                                                <span
                                                    style={{
                                                        position: "relative",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 6,
                                                    }}
                                                >
                                                    {t.label}
                                                    {pills.showCounts && (
                                                        <span
                                                            style={{
                                                                opacity: 0.5,
                                                                fontSize: "0.85em",
                                                                fontVariantNumeric: "tabular-nums",
                                                            }}
                                                        >
                                                            {t.count}
                                                        </span>
                                                    )}
                                                </span>
                                            </button>
                                        )
                                    })}
                            </div>
                        </LayoutGroup>
                    )}
                    {results.show && (
                        <div
                            aria-live="polite"
                            style={{
                                ...pillFont,
                                color: metaColor,
                                whiteSpace: "nowrap",
                                fontVariantNumeric: "tabular-nums",
                                flexShrink: 0,
                            }}
                        >
                            {metaText}
                        </div>
                    )}
                </div>
            )}

            {/* No results */}
            <AnimatePresence initial={false}>
                {empty.show && isEmpty && (
                    <motion.div
                        key="empty"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
                        transition={{ duration: 0.4, ease: EASE }}
                        style={{
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            gap: 6,
                            padding: "56px 24px",
                            boxSizing: "border-box",
                            borderRadius: empty.radius,
                            background: empty.fill,
                            border: "1px dashed " + empty.border,
                        }}
                    >
                        <span
                            style={{
                                width: 44,
                                height: 44,
                                borderRadius: 100,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: pill.fill,
                                boxShadow: "inset 0 0 0 1px " + pill.border,
                                color: box.icon,
                                marginBottom: 10,
                            }}
                        >
                            <SearchIcon size={18} />
                        </span>
                        <div
                            style={{
                                ...font,
                                color: box.text,
                                fontWeight: 500,
                            }}
                        >
                            {q.trim()
                                ? fill(empty.title, { query: q.trim() })
                                : empty.titleNoQuery}
                        </div>
                        <div style={{ ...pillFont, color: metaColor, maxWidth: 360 }}>
                            {empty.text}
                        </div>
                        {empty.button && (
                            <button
                                type="button"
                                onClick={reset}
                                style={{
                                    marginTop: 14,
                                    height: pill.height,
                                    padding: "0 " + (pill.padding + 4) + "px",
                                    border: "none",
                                    borderRadius: pill.radius,
                                    background: pill.activeFill,
                                    color: pill.activeText,
                                    cursor: "pointer",
                                    ...pillFont,
                                }}
                            >
                                {empty.button}
                            </button>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

LiveCMSSearch.displayName = "Live CMS Search"

LiveCMSSearch.defaultProps = {
    itemLayer: "Search Item",
    categoryLayer: "Category",
    searchIn: "",
    placeholder: "Search projects…",
    shortcut: true,
    match: "all",
    urlSync: true,
    highlight: true,
    highlightColor: "rgba(255, 196, 0, 0.35)",
    pills: {
        show: true,
        allLabel: "All",
        sort: "count",
        showCounts: false,
        overflow: "auto",
        groupLabel: "Filter by category",
    },
    results: {
        show: true,
        text: "Showing {count} of {total}",
        allText: "{total} items",
    },
    empty: {
        show: true,
        title: "No results for “{query}”",
        titleNoQuery: "Nothing here yet",
        text: "Try a different word, or browse all categories.",
        button: "Clear search",
        fill: "rgba(255, 255, 255, 0.5)",
        border: "rgba(0, 0, 0, 0.12)",
        radius: 20,
    },
    font: { fontSize: 16, lineHeight: "1.4em" },
    pillFont: { fontSize: 14, lineHeight: "1.4em" },
    box: {
        height: 56,
        radius: 100,
        fill: "#FFFFFF",
        text: "#141414",
        placeholder: "#9A968E",
        icon: "#8A8780",
        border: "rgba(0, 0, 0, 0.08)",
        focusBorder: "rgba(0, 0, 0, 0.28)",
        ring: "rgba(0, 0, 0, 0.06)",
        clearFill: "rgba(0, 0, 0, 0.06)",
        clearHover: "rgba(0, 0, 0, 0.12)",
        clearLabel: "Clear search",
        shadow: true,
    },
    pill: {
        height: 36,
        padding: 16,
        radius: 100,
        gap: 8,
        fill: "#FFFFFF",
        hoverFill: "#ECEAE4",
        border: "rgba(0, 0, 0, 0.06)",
        text: "#3A3833",
        activeFill: "#141414",
        activeText: "#FFFFFF",
    },
    metaColor: "#8A8780",
    layout: { align: "left", gap: 20, maxWidth: 640 },
    canvas: { tags: "Architecture, Interior, Nature, Objects", empty: false },
    animate: true,
}

const D = LiveCMSSearch.defaultProps

addPropertyControls(LiveCMSSearch, {
    itemLayer: {
        type: ControlType.String,
        title: "Item Layer",
        defaultValue: D.itemLayer,
        description: "Name the card layer in your Collection List exactly this.",
    },
    categoryLayer: {
        type: ControlType.String,
        title: "Category Layer",
        defaultValue: D.categoryLayer,
        description: "Text layer inside the card. Its words become the pills.",
    },
    searchIn: {
        type: ControlType.String,
        title: "Search In",
        defaultValue: D.searchIn,
        placeholder: "All text",
        description: "Optional. Layer names to search, separated by commas.",
    },
    placeholder: {
        type: ControlType.String,
        title: "Placeholder",
        defaultValue: D.placeholder,
    },
    match: {
        type: ControlType.Enum,
        title: "Match",
        options: ["all", "any"],
        optionTitles: ["All Words", "Any Word"],
        displaySegmentedControl: true,
        defaultValue: D.match,
    },
    shortcut: {
        type: ControlType.Boolean,
        title: "Shortcut",
        defaultValue: D.shortcut,
        description: "Press / or Ctrl K to search.",
    },
    highlight: {
        type: ControlType.Boolean,
        title: "Highlight",
        defaultValue: D.highlight,
    },
    highlightColor: {
        type: ControlType.Color,
        title: "Mark Color",
        defaultValue: D.highlightColor,
        hidden: (p) => !p.highlight,
    },
    urlSync: {
        type: ControlType.Boolean,
        title: "Save in URL",
        defaultValue: D.urlSync,
        description: "Adds ?q= and ?tag= so searches can be shared.",
    },
    pills: {
        type: ControlType.Object,
        title: "Pills",
        controls: {
            show: { type: ControlType.Boolean, title: "Show", defaultValue: D.pills.show },
            allLabel: { type: ControlType.String, title: "All Label", defaultValue: D.pills.allLabel },
            sort: {
                type: ControlType.Enum,
                title: "Sort",
                options: ["count", "az", "order"],
                optionTitles: ["Most Used", "A to Z", "Page Order"],
                defaultValue: D.pills.sort,
            },
            showCounts: { type: ControlType.Boolean, title: "Counts", defaultValue: D.pills.showCounts },
            overflow: {
                type: ControlType.Enum,
                title: "Overflow",
                options: ["auto", "wrap", "scroll"],
                optionTitles: ["Auto", "Wrap", "Scroll"],
                displaySegmentedControl: true,
                defaultValue: D.pills.overflow,
                description: "Auto wraps on wide screens and swipes in one row on phones.",
            },
            groupLabel: { type: ControlType.String, title: "A11y Label", defaultValue: D.pills.groupLabel },
        },
    },
    results: {
        type: ControlType.Object,
        title: "Result Count",
        controls: {
            show: { type: ControlType.Boolean, title: "Show", defaultValue: D.results.show },
            text: {
                type: ControlType.String,
                title: "Filtered",
                defaultValue: D.results.text,
                description: "{count} and {total} are replaced.",
            },
            allText: { type: ControlType.String, title: "Unfiltered", defaultValue: D.results.allText },
        },
    },
    empty: {
        type: ControlType.Object,
        title: "No Results",
        controls: {
            show: { type: ControlType.Boolean, title: "Show", defaultValue: D.empty.show },
            title: {
                type: ControlType.String,
                title: "Title",
                defaultValue: D.empty.title,
                description: "{query} is replaced.",
            },
            titleNoQuery: { type: ControlType.String, title: "Title (Pill)", defaultValue: D.empty.titleNoQuery },
            text: { type: ControlType.String, title: "Text", defaultValue: D.empty.text, displayTextArea: true },
            button: { type: ControlType.String, title: "Button", defaultValue: D.empty.button },
            fill: { type: ControlType.Color, title: "Fill", defaultValue: D.empty.fill },
            border: { type: ControlType.Color, title: "Border", defaultValue: D.empty.border },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: D.empty.radius, min: 0, max: 60, displayStepper: true },
        },
    },
    font: {
        type: ControlType.Font,
        title: "Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: D.font,
    },
    pillFont: {
        type: ControlType.Font,
        title: "Small Font",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: D.pillFont,
    },
    box: {
        type: ControlType.Object,
        title: "Search Box",
        controls: {
            height: { type: ControlType.Number, title: "Height", defaultValue: D.box.height, min: 32, max: 96, displayStepper: true },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: D.box.radius, min: 0, max: 100, displayStepper: true },
            fill: { type: ControlType.Color, title: "Fill", defaultValue: D.box.fill },
            text: { type: ControlType.Color, title: "Text", defaultValue: D.box.text },
            placeholder: { type: ControlType.Color, title: "Placeholder", defaultValue: D.box.placeholder },
            icon: { type: ControlType.Color, title: "Icon", defaultValue: D.box.icon },
            border: { type: ControlType.Color, title: "Border", defaultValue: D.box.border },
            focusBorder: { type: ControlType.Color, title: "Focus Border", defaultValue: D.box.focusBorder },
            ring: { type: ControlType.Color, title: "Focus Glow", defaultValue: D.box.ring },
            clearFill: { type: ControlType.Color, title: "Clear Fill", defaultValue: D.box.clearFill },
            clearHover: { type: ControlType.Color, title: "Clear Hover", defaultValue: D.box.clearHover },
            clearLabel: { type: ControlType.String, title: "Clear Label", defaultValue: D.box.clearLabel },
            shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: D.box.shadow },
        },
    },
    pill: {
        type: ControlType.Object,
        title: "Pill Style",
        controls: {
            height: { type: ControlType.Number, title: "Height", defaultValue: D.pill.height, min: 24, max: 64, displayStepper: true },
            padding: { type: ControlType.Number, title: "Padding", defaultValue: D.pill.padding, min: 4, max: 40, displayStepper: true },
            radius: { type: ControlType.Number, title: "Radius", defaultValue: D.pill.radius, min: 0, max: 100, displayStepper: true },
            gap: { type: ControlType.Number, title: "Gap", defaultValue: D.pill.gap, min: 0, max: 40, displayStepper: true },
            fill: { type: ControlType.Color, title: "Fill", defaultValue: D.pill.fill },
            hoverFill: { type: ControlType.Color, title: "Hover Fill", defaultValue: D.pill.hoverFill },
            border: { type: ControlType.Color, title: "Border", defaultValue: D.pill.border },
            text: { type: ControlType.Color, title: "Text", defaultValue: D.pill.text },
            activeFill: { type: ControlType.Color, title: "Active Fill", defaultValue: D.pill.activeFill },
            activeText: { type: ControlType.Color, title: "Active Text", defaultValue: D.pill.activeText },
        },
    },
    metaColor: {
        type: ControlType.Color,
        title: "Muted Text",
        defaultValue: D.metaColor,
    },
    layout: {
        type: ControlType.Object,
        title: "Layout",
        controls: {
            align: {
                type: ControlType.Enum,
                title: "Align",
                options: ["left", "center"],
                optionTitles: ["Left", "Center"],
                displaySegmentedControl: true,
                defaultValue: D.layout.align,
            },
            gap: { type: ControlType.Number, title: "Gap", defaultValue: D.layout.gap, min: 0, max: 80, displayStepper: true },
            maxWidth: {
                type: ControlType.Number,
                title: "Box Width",
                defaultValue: D.layout.maxWidth,
                min: 200,
                max: 1600,
                hidden: (p) => p.layout?.align !== "center",
            },
        },
    },
    canvas: {
        type: ControlType.Object,
        title: "Canvas Preview",
        controls: {
            tags: {
                type: ControlType.String,
                title: "Sample Pills",
                defaultValue: D.canvas.tags,
                description: "Only for the canvas. Live pills come from your CMS.",
            },
            empty: { type: ControlType.Boolean, title: "No Results", defaultValue: D.canvas.empty },
        },
    },
    animate: {
        type: ControlType.Boolean,
        title: "Animate",
        defaultValue: D.animate,
        description: "Created by [Cycloto](https://cycloto.com)",
    },
})
