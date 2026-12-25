// Day & Night Image by Cycloto · https://cycloto.com
import * as React from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// One image for light, one for dark. Follows the Day & Night Toggle, or the visitor's
// device when there is no toggle on the page. Only the image in use is downloaded.

const D = ':is(html[data-theme="dark"] .cyc-dni:not([data-on]), .cyc-dni[data-on="dark"])'
const dark = (sel: string, css: string) =>
    D + " " + sel + "{" + css + "}@media (prefers-color-scheme:dark){html:not([data-theme]) .cyc-dni:not([data-on]) " + sel + "{" + css + "}}"
const CSS = [
    ".cyc-dni{position:relative;overflow:hidden}.cyc-dni img{position:absolute;inset:0;width:100%;height:100%;display:block}.cyc-dni .d{display:none}",
    dark(".d", "display:block"),
    dark(".swap", "display:none"),
    dark(".invert", "filter:invert(1) hue-rotate(180deg)"),
    dark(".dim", "filter:brightness(.8)"),
].join("\n")

/**
 * @framerDisableUnlink
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 480
 * @framerIntrinsicHeight 320
 */
export default function DayNightImage(props: any) {
    const { light, dark: night, missing = "same", fit = "cover", radius = 0, previewDark = false, style } = props
    const canvas = RenderTarget.current() === RenderTarget.canvas
    const img = (i: any, cls: string) => (
        <img
            className={cls}
            src={i.src}
            srcSet={i.srcSet}
            sizes="(max-width: 809px) 100vw, 60vw"
            alt={i.alt || ""}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={{ objectFit: fit, objectPosition: (i.positionX || "center") + " " + (i.positionY || "center") }}
        />
    )
    const first = light?.src ? light : null
    const second = night?.src ? night : null
    return (
        <div className="cyc-dni" data-on={canvas ? (previewDark ? "dark" : "light") : undefined} style={{ width: "100%", height: "100%", borderRadius: radius, ...style }}>
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            {first && img(first, second ? "swap" : missing)}
            {second && img(second, first ? "d" : "")}
            {!first && !second && (
                <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(128,128,128,.18)", color: "#808080", font: "500 14px sans-serif" }}>Add a light and a dark image</div>
            )}
        </div>
    )
}

DayNightImage.displayName = "Day & Night Image"

addPropertyControls(DayNightImage, {
    light: { type: ControlType.ResponsiveImage, title: "Light Image" },
    dark: { type: ControlType.ResponsiveImage, title: "Dark Image" },
    missing: {
        type: ControlType.Enum,
        title: "No Dark Image",
        options: ["same", "invert", "dim"],
        optionTitles: ["Same", "Invert", "Dim"],
        defaultValue: "same",
        hidden: (p: any) => !!p.dark?.src,
        description: "Invert turns a black logo white.",
    },
    fit: { type: ControlType.Enum, title: "Fit", options: ["cover", "contain"], optionTitles: ["Fill", "Fit"], displaySegmentedControl: true, defaultValue: "cover" },
    radius: { type: ControlType.Number, title: "Radius", defaultValue: 0, min: 0, max: 200, unit: "px" },
    previewDark: {
        type: ControlType.Boolean,
        title: "Preview Dark",
        defaultValue: false,
        description: "Canvas only. Created by [Cycloto](https://cycloto.com)",
    },
})
