// Rolling Pricing Table by Cycloto · https://cycloto.com
// @ts-nocheck
import * as React from "react"
import { useEffect, useId, useRef } from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

// ===== ENGINE START (same block as src/rolling-pricing-table.js) =====
var EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
var THEMES = {
    light: {
        card: "#F5F5F7", ink: "#1D1D1F", muted: "#66666B", fcard: "#1D1D1F", fink: "#F5F5F7", fmuted: "#B0B0B6", glow: "#FF7A45",
        btn: "#FFFFFF", track: "#F0F0F2", thumb: "#FFFFFF", line: "rgba(0,0,0,0.08)", fline: "rgba(255,255,255,0.14)",
    },
    dark: {
        card: "#161618", ink: "#F5F5F7", muted: "#A1A1A6", fcard: "#242427", fink: "#FFFFFF", fmuted: "#B8B8BE", glow: "#FF7A45",
        btn: "rgba(255,255,255,0.1)", track: "#1C1C1E", thumb: "#3A3A3D", line: "rgba(255,255,255,0.1)", fline: "rgba(255,255,255,0.16)",
    },
}
var CSS_TEXT = [
    ".rpt,.rpt *,.rpt *::before,.rpt *::after{box-sizing:border-box}",
    ".rpt{container-type:inline-size;width:100%;font-family:var(--ff);font-size:var(--ts);line-height:1.5;color:var(--ink);text-align:left;-webkit-font-smoothing:antialiased}",
    ".rpt :where(h1,h2,h3,h4,h5,h6,p,ul,li){margin:0;padding:0;list-style:none;font:inherit;letter-spacing:inherit;color:inherit}",
    ".rpt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
    // Switch: two real radio buttons in equal halves, so the highlight only has to move by its own width
    ".rpt .sw{position:relative;display:grid;grid-template-columns:1fr 1fr;width:fit-content;max-width:100%;margin:0 auto 40px;padding:4px;border:0;border-radius:100px;background:var(--track);min-inline-size:0}",
    ".rpt .sw::before{content:'';position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:100px;background:var(--thumb);box-shadow:0 1px 2px rgba(0,0,0,.08),0 4px 12px rgba(0,0,0,.08)}",
    ".rpt.yr .sw::before{transform:translateX(100%)}",
    ".rpt .sw label{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:100px;font-size:15px;font-weight:500;line-height:1.2;white-space:nowrap;cursor:pointer;color:var(--muted);-webkit-tap-highlight-color:transparent}",
    ".rpt .sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}",
    ".rpt:not(.yr) .sw label:first-of-type,.rpt.yr .sw label:last-of-type{color:var(--ink)}",
    ".rpt .sw label:has(input:focus-visible){outline:2px solid var(--ink);outline-offset:2px}",
    ".rpt .sv{font-size:13px;color:var(--muted)}",
    "@media (hover:hover){.rpt .sw label:hover{color:var(--ink)}}",
    // Cards. The parts of all cards share the same rows, so prices and buttons line up
    ".rpt .cs{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--g);max-width:480px;margin:0 auto}",
    ".rpt .cd{position:relative;isolation:isolate;display:flex;flex-direction:column;min-width:0;padding:var(--p);border-radius:var(--r);background:var(--card)}",
    ".rpt .cd.f{--card:var(--fcard);--ink:var(--fink);--muted:var(--fmuted);--line:var(--fline);color:var(--ink)}",
    ".rpt.ff .cd.f{order:-1}",
    ".rpt .hd{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px}",
    ".rpt .nm{font-size:var(--ns);font-weight:500;line-height:1.3;letter-spacing:-0.02em;overflow-wrap:anywhere}",
    ".rpt .bd{padding:4px 10px;border-radius:100px;font-size:13px;font-weight:500;line-height:1.3;background:var(--ink);color:var(--on,var(--card))}",
    ".rpt .ds{margin-top:8px;color:var(--muted);text-wrap:pretty}",
    ".rpt .pr{margin-top:28px}",
    ".rpt .pl{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px}",
    ".rpt .nu{display:flex;font-size:var(--ps);font-weight:500;line-height:1.2;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;white-space:pre}",
    ".rpt .tx{display:block}",
    ".rpt .nu.wd{white-space:normal;overflow-wrap:anywhere}",
    // A digit is a strip of 0-9 behind a one-line window. The strip is drawn by CSS, so it is never read or copied as text
    ".rpt .dg{display:block;height:1.2em;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent)}",
    ".rpt .dg i{display:block;font-style:normal;transform:translateY(calc(var(--m)*-10%))}",
    ".rpt .dg i::before{content:'0\\A 1\\A 2\\A 3\\A 4\\A 5\\A 6\\A 7\\A 8\\A 9';white-space:pre}",
    ".rpt.yr .dg i{transform:translateY(calc(var(--y)*-10%))}",
    ".rpt.zero .dg i{transform:none}",
    // Characters only one of the two prices has open and close
    ".rpt .o{display:grid;grid-template-columns:1fr;opacity:1}",
    ".rpt .o>*{min-width:0;overflow:hidden}",
    ".rpt:not(.yr) .o.y,.rpt.yr .o.m{grid-template-columns:0fr;opacity:0}",
    ".rpt .un{color:var(--muted)}",
    ".rpt .ch{display:inline-block;vertical-align:middle;margin:-2px 0 0 8px;padding:2px 8px;border-radius:100px;font-size:13px;font-weight:500;line-height:1.3;color:var(--ink);white-space:nowrap;box-shadow:inset 0 0 0 1px var(--line);opacity:0;transform:scale(.6);transform-origin:0 50%}",
    ".rpt.yr .ch{opacity:1;transform:none}",
    ".rpt .nt{display:grid;min-height:1.5em;margin-top:4px;font-size:14px;color:var(--muted)}",
    ".rpt .nt>span{grid-area:1/1}",
    ".rpt:not(.yr) .nt .y,.rpt.yr .nt .m{opacity:0;visibility:hidden}",
    ".rpt:not(.yr) .sr.y,.rpt.yr .sr.m,.rpt:not(.yr) .un.y,.rpt.yr .un.m{display:none}",
    ".rpt .bt{display:flex;align-items:center;justify-content:center;min-height:48px;margin-top:24px;padding:10px 20px;border-radius:100px;font-size:var(--ts);font-weight:500;line-height:1.3;text-align:center;text-decoration:none;background:var(--btn);color:var(--ink);-webkit-tap-highlight-color:transparent}",
    ".rpt .f .bt{background:var(--ink);color:var(--on,var(--card))}",
    ".rpt .bt:focus-visible{outline:2px solid var(--ink);outline-offset:3px}",
    ".rpt .bt:active{transform:scale(.98)}",
    "@media (hover:hover){.rpt .bt[href]:hover{background:var(--ink);color:var(--on,var(--card))}.rpt .f .bt[href]:hover{background:var(--ink);opacity:.88}}",
    ".rpt .fs{display:grid;align-content:start;gap:12px;margin-top:28px;padding-top:28px;border-top:1px solid var(--line)}",
    ".rpt .fs li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px;color:var(--ink);overflow-wrap:break-word}",
    ".rpt .fs svg{width:20px;height:1.5em}",
    ".rpt .fs .no{color:var(--muted)}",
    // Light on the recommended card: a soft pool inside and a brighter line along the edge
    ".rpt .gl{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
    ".rpt .gl::before{content:'';position:absolute;left:var(--x,50%);top:var(--yy,0px);width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:radial-gradient(closest-side,var(--gw),color-mix(in srgb,var(--gw) 55%,transparent) 35%,color-mix(in srgb,var(--gw) 16%,transparent) 70%,transparent);opacity:.36;}",
    ".rpt .gl::after{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;background:radial-gradient(320px circle at var(--x,50%) var(--yy,0px),var(--gw),var(--line) 80%);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}",
    // Wider spaces: side by side
    "@container (min-width:600px){.rpt .cs.n2,.rpt .cs.n4{grid-template-columns:repeat(2,minmax(0,1fr));max-width:none}.rpt.ff .cs.n2 .f,.rpt.ff .cs.n4 .f{order:0}.rpt .cs.n2{max-width:840px}}",
    "@container (min-width:680px){.rpt .cs.n3{grid-template-columns:repeat(3,minmax(0,1fr));max-width:none}.rpt.ff .cs.n3 .f{order:0}}",
    "@container (min-width:1080px){.rpt .cs.n4{grid-template-columns:repeat(4,minmax(0,1fr))}}",
    "@container (min-width:600px) and (max-width:1000px){.rpt .cs{--p:min(var(--pp),22px);--ps:min(var(--pz),44px)}}",
    "@container (min-width:680px) and (max-width:860px){.rpt .cs.n3{--p:min(var(--pp),20px);--ps:min(var(--pz),36px)}}",
    "@container (min-width:1080px) and (max-width:1240px){.rpt .cs.n4{--p:min(var(--pp),24px);--ps:min(var(--pz),46px)}}",
    "@supports (grid-template-rows:subgrid){.rpt .cd{display:grid;grid-row:span 5;grid-template-rows:subgrid;row-gap:0}.rpt .cs{row-gap:0}.rpt .cd{margin-bottom:var(--g)}.rpt .cs{margin-bottom:calc(var(--g)*-1)}}",
    // Motion
    ".rpt.an .sw::before{transition:transform .45s " + EASE + "}",
    ".rpt.an .sw label{transition:color .25s ease}",
    ".rpt.an .dg i{transition:transform var(--sp) " + EASE + " calc(var(--i)*45ms)}",
    ".rpt.an .o{transition:grid-template-columns calc(var(--sp)*.7) " + EASE + ",opacity calc(var(--sp)*.5) ease}",
    ".rpt.an .nt>span{transition:opacity .25s ease .15s,visibility 0s .15s}.rpt.an:not(.yr) .nt>.y,.rpt.an.yr .nt>.m{transition:opacity .15s ease,visibility 0s .15s}",
    ".rpt.an .ch{transition:opacity .15s ease,transform .15s ease}",
    ".rpt.an.yr .ch{transition:opacity .2s ease .25s,transform .5s cubic-bezier(.34,1.56,.64,1) .25s}",
    ".rpt.an .bt{transition:transform .25s " + EASE + ",background-color .25s ease,color .25s ease,opacity .25s ease}",
    ".rpt.zero *{transition:none!important}",
    "@media (prefers-reduced-motion:reduce){.rpt *,.rpt *::before{transition:none!important}}",
].join("")

var icon = function (d) {
    return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"
}
var TICK = icon('<path d="m4.5 10.5 3.8 3.8 7.4-8.4"/>')
var DASH = icon('<path d="M6 10h8"/>')

function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] })
}
function fill(t, v) {
    return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m })
}
// Text that goes inside the <style> tag
function safe(s) {
    return String(s).replace(/[<>{};]/g, "")
}
function safeLink(s) {
    s = String(s || "").trim()
    return /^\s*(javascript|data|vbscript):/i.test(s) ? "" : s
}
// "$1,200.50 USD" → before "$", whole "1,200", point ".", cents "50", after " USD". Text without a number → null
function parse(text) {
    var m = String(text == null ? "" : text).trim().match(/^([^\d]*)(\d[\d.,'’\u00a0\u202f ]*\d|\d)(.*)$/)
    if (!m) return null
    var d = m[2].match(/^(.*\d)([.,])(\d{1,2})$/)
    var whole = d ? d[1] : m[2]
    var sep = (whole.match(/[^\d]/) || [""])[0]
    return {
        before: m[1], whole: whole, point: d ? d[2] : "", cents: d ? d[3] : "", after: m[3],
        sep: sep || (d && d[2] === "," ? "." : ","),
        value: Number(whole.replace(/[^\d]/g, "") + "." + (d ? d[3] : "0")),
    }
}
// Writes a number the way the price was written
function write(value, like) {
    var cents = Math.round(value * 100)
    var whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+$)/g, like.sep)
    var rest = cents % 100
    return like.before + whole + (rest ? (like.point || (like.sep === "." ? "," : ".")) + (rest < 10 ? "0" : "") + rest : "") + like.after
}
// The price as separate characters, able to show both prices
function digits(a, b) {
    var n = 0
    var one = function (x, y) {
        var dx = /\d/.test(x || ""), dy = /\d/.test(y || "")
        var strip = function (m, t) { return '<span class="dg"><i style="--m:' + m + ";--y:" + t + ";--i:" + n++ + '"></i></span>' }
        var text = function (t) { return '<span class="tx">' + esc(t) + "</span>" }
        if (x === y) return dx ? strip(x, y) : x ? text(x) : ""
        if (dx && dy) return strip(x, y)
        return (x ? '<span class="o m">' + (dx ? strip(x, 0) : text(x)) + "</span>" : "") + (y ? '<span class="o y">' + (dy ? strip(0, y) : text(y)) + "</span>" : "")
    }
    var pa = parse(a), pb = parse(b)
    if (!pa || !pb) return one(a, b)
    var out = one(pa.before, pb.before), i
    // Whole numbers line up from the right: ones above ones, tens above tens
    var len = Math.max(pa.whole.length, pb.whole.length)
    for (i = len; i > 0; i--) out += one(pa.whole[pa.whole.length - i] || "", pb.whole[pb.whole.length - i] || "")
    out += one(pa.point, pb.point)
    for (i = 0; i < Math.max(pa.cents.length, pb.cents.length); i++) out += one(pa.cents[i] || "", pb.cents[i] || "")
    return out + one(pa.after, pb.after)
}
function saving(plan, perYear) {
    var m = parse(plan.monthly), y = parse(plan.yearly)
    if (!m || !y || !m.value || !y.value) return 0
    var full = perYear ? m.value * 12 : m.value
    return Math.max(0, Math.floor((1 - y.value / full) * 100 + 1e-6))
}

// ---- A card's own colors ----
// Any CSS color as [r, g, b, alpha]. A Framer color style is read from its fallback value
function rgba(color) {
    var s = String(color || "").trim(), m, n
    if ((m = s.match(/^var\([^,]+,\s*(.+)\)$/))) return rgba(m[1])
    if ((m = s.match(/^#([\da-f]{3,8})$/i))) {
        var h = m[1].length < 5 ? m[1].replace(/./g, "$&$&") : m[1]
        n = [0, 2, 4, 6].map(function (i) { return parseInt(h.substr(i, 2), 16) })
        return [n[0], n[1], n[2], h.length > 6 ? n[3] / 255 : 1]
    }
    if (!(m = s.match(/^(rgb|hsl|color)a?\((.+)\)$/i))) return null
    n = (m[2].match(/(^|[\s,/])-?[\d.]+(e-?\d+)?%?/g) || []).map(function (x) {
        x = x.replace(/^[\s,/]+/, "")
        return /%$/.test(x) ? parseFloat(x) / 100 : parseFloat(x)
    })
    if (n.length < 3) return null
    var a = n[3] == null ? 1 : n[3], kind = m[1].toLowerCase()
    if (kind === "color") return [n[0] * 255, n[1] * 255, n[2] * 255, a]
    if (kind === "rgb") return /%/.test(m[2].split(/[,\s]/)[0]) ? [n[0] * 255, n[1] * 255, n[2] * 255, a] : [n[0], n[1], n[2], a]
    var f = function (i) {
        var k = (((i + n[0] / 30) % 12) + 12) % 12
        return 255 * (n[2] - n[1] * Math.min(n[2], 1 - n[2]) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    }
    return [f(0), f(8), f(4), a]
}
function mix(top, under, part) {
    return [0, 1, 2].map(function (i) { return top[i] * part + under[i] * (1 - part) })
}
function light(c) {
    var v = c.slice(0, 3).map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) })
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
}
function contrast(a, b) {
    a = light(a); b = light(b)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
// The rule for one card with its own fill. Text, button and lines are worked out from the card color
function paint(sel, p, dark) {
    var card = safe(p.cardColor || "#1D1D1F"), raw = rgba(card) || [245, 245, 247, 1]
    var base = mix(raw, dark ? [0, 0, 0] : [255, 255, 255], raw[3])
    var ink = p.textColor ? safe(p.textColor) : contrast([29, 29, 31], base) >= contrast([245, 245, 247], base) ? "#1D1D1F" : "#F5F5F7"
    var tone = rgba(ink) || [29, 29, 31], part = 0.68
    while (part < 1 && contrast(mix(tone, base, part), base) < 4.6) part += 0.04
    var style = /^var\(/.test(card)
    if (style) part = Math.max(part, 0.85)
    var see = function (n) { return "color-mix(in srgb,var(--ink) " + Math.round(Math.min(1, n) * 100) + "%,transparent)" }
    var l = light(base), darkText = light(tone) < l
    // The button moves away from the text color, so its label stays easy to read
    var btn = style || (darkText ? l > 0.93 : l < 0.05) ? see(darkText && !style ? 0.06 : 0.12) : darkText ? "rgba(255,255,255,.85)" : "rgba(0,0,0,.22)"
    return sel + "{--card:" + card + ";--ink:" + ink + ";--muted:" + see(part) + ";--line:" + see(0.14) + ";--btn:" + btn +
        (raw[3] < 1 ? ";--on:rgb(" + base.map(Math.round).join(",") + ")" : "") + ";--gw:" + safe(p.glowColor || "#FF7A45") + ";color:var(--ink)}" +
        // A color style can change in dark mode, so there the browser picks the text color
        (style && !p.textColor ? "@supports (color:lab(from red l a b)){" + sel + "{--ink:lab(from var(--card) clamp(11,(51 - l)*1000,96.5) 0 0 / 1)}}" : "")
}
function ownFill(p) {
    return p.fill === "solid" || p.fill === "gradient"
}

// The whole section as HTML. scope: a class that belongs to this one section.
function render(plans, c, scope) {
    var perYear = c.yearlyPrice === "year"
    plans = plans.map(function (p) {
        return Object.assign({}, p, { monthly: p.monthly || p.yearly || "", yearly: p.yearly || p.monthly || "", both: !!(p.monthly && p.yearly) })
    })
    var savings = plans.map(function (p) { return p.both ? saving(p, perYear) : 0 })
    var most = Math.max.apply(null, savings.concat(0))
    var least = Math.min.apply(null, savings.filter(Boolean).concat(most))
    var saveText = most ? fill(least === most ? c.saveText : c.saveUpTo, { percent: most }) : ""
    var showSwitch = c.showSwitch && plans.some(function (p) { return p.both })
    var yearly = c.period === "yearly"
    var level = Math.min(6, Math.max(1, Math.round(c.headingLevel) || 3))

    var o = c.colors || {}
    var vars = function (t) {
        var v = {}
        for (var k in t) v[k] = o[k] || t[k]
        return "--card:" + v.card + ";--ink:" + v.ink + ";--muted:" + v.muted + ";--fcard:" + v.fcard + ";--fink:" + v.fink + ";--fmuted:" + v.fmuted + ";--gw:" + v.glow + ";--btn:" + v.btn + ";--track:" + v.track + ";--thumb:" + v.thumb + ";--line:" + v.line + ";--fline:" + v.fline + ";"
    }
    var S = ".rpt." + scope
    var font = function (cls, f) {
        var css = ""
        for (var k in f || {}) {
            if (k === "fontSize" || k === "textAlign" || (k === "lineHeight" && cls === " .nu") || f[k] == null || typeof f[k] === "object") continue
            css += k.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase() }) + ":" + safe(f[k]) + ";"
        }
        return css ? S + cls + "{" + css + "}" : ""
    }
    var css =
        CSS_TEXT +
        S + "{" + vars(THEMES[c.theme === "dark" ? "dark" : "light"]) +
        "--p:" + c.padding + "px;--pp:" + c.padding + "px;--r:" + c.radius + "px;--g:" + c.gap + "px;--ps:" + c.priceSize + "px;--pz:" + c.priceSize + "px;--ns:" + c.nameSize + "px;--ts:" + c.textSize + "px;--sp:" + Math.max(0, c.speed) + "s;--ff:" + safe(c.fontFamily || "inherit") + "}" +
        (c.theme === "auto" ? "@media (prefers-color-scheme:dark){" + S + "{" + vars(THEMES.dark) + "}}" : "") +
        font("", (c.fonts || {}).text) + font(" .nm", (c.fonts || {}).name) + font(" .nu", (c.fonts || {}).price) +
        plans.map(function (p, i) { return ownFill(p) ? paint(S + " .cd.k" + i, p, c.theme === "dark") : "" }).join("")

    var out = "<style>" + css.replace(/</g, "") + "</style>" +
        '<div class="rpt ' + scope + (yearly ? " yr" : "") + (c.animate ? " an" : "") + (c.featuredFirst ? " ff" : "") + '">'
    if (showSwitch) {
        var radio = function (value, label, extra) {
            return '<label><input type="radio" name="' + scope + '" value="' + value + '"' + ((value === "yearly") === yearly ? " checked" : "") + "><span>" + esc(label) + "</span>" + extra + "</label>"
        }
        out += '<fieldset class="sw"><legend class="sr">' + esc(c.monthlyLabel + " / " + c.yearlyLabel) + "</legend>" +
            radio("monthly", c.monthlyLabel, "") +
            radio("yearly", c.yearlyLabel, saveText ? '<span class="sv">' + esc(saveText) + "</span>" : "") + "</fieldset>"
    }
    out += '<div class="cs n' + Math.min(4, plans.length) + '">'
    plans.forEach(function (p, i) {
        var pm = parse(p.monthly), py = parse(p.yearly)
        var free = function (x) { return !x || !x.value }
        var unitM = free(pm) ? "" : !p.monthly || (!p.both && perYear && p.onlyYearly) ? c.yearText : c.monthText
        var unitY = free(py) ? "" : p.both && perYear ? c.yearText : p.onlyYearly && perYear ? c.yearText : c.monthText
        var total = py && !free(py) ? write(perYear ? py.value : py.value * 12, py) : ""
        var noteM = p.both && !free(pm) ? c.monthlyNote : ""
        var noteY = p.both && !free(py) ? fill(perYear ? c.yearlyTotalNote : c.yearlyNote, { total: total, month: write(perYear ? py.value / 12 : py.value, py) }) : ""
        var say = function (price, unit) { return esc(price + (unit ? " " + unit.replace(/^\s*\/\s*/, "/ ") : "")) }
        var unit = unitM === unitY ? (unitM ? '<span class="un">' + esc(unitM) + "</span>" : "") : (unitM ? '<span class="un m">' + esc(unitM) + "</span>" : "") + (unitY ? '<span class="un y">' + esc(unitY) + "</span>" : "")
        var link = safeLink(p.link), linkY = safeLink(p.linkYearly) || link
        var now = yearly ? linkY : link || linkY
        out += '<div class="cd k' + i + (p.featured ? " f" : "") + '">' +
            '<div class="hd"><h' + level + ' class="nm">' + esc(p.name) + "</h" + level + ">" + (p.featured && p.badge ? '<span class="bd">' + esc(p.badge) + "</span>" : "") + "</div>" +
            '<p class="ds">' + esc(p.description) + "</p>" +
            '<div class="pr"><span class="sr m">' + say(p.monthly, unitM) + '</span><span class="sr y">' + say(p.yearly, unitY) + "</span>" +
            '<div class="pl" aria-hidden="true"><span class="nu' + (pm || py ? "" : " wd") + '">' + digits(p.monthly, p.yearly) + "</span>" + unit +
            "</div>" +
            '<div class="nt"><span class="m">' + esc(noteM) + '</span><span class="y">' + esc(noteY) + (savings[i] && showSwitch ? '<span class="ch">−' + savings[i] + "%</span>" : "") + "</span></div></div>" +
            (p.button ? '<a class="bt"' + (now ? ' href="' + esc(now) + '"' : "") + ' data-m="' + esc(link || linkY) + '" data-y="' + esc(linkY) + '"' + (p.newTab ? ' target="_blank" rel="noopener"' : "") + ">" + esc(p.button) + '<span class="sr">: ' + esc(p.name) + "</span></a>" : "<span></span>") +
            ((p.features || []).length
                ? '<ul class="fs" role="list">' + p.features.map(function (f) {
                      return '<li' + (f.off ? ' class="no"' : "") + ">" + (f.off ? DASH : TICK) + "<span>" + (f.off ? '<span class="sr">' + esc(c.notIncluded || "Not included") + ": </span>" : "") + esc(f.text) + "</span></li>"
                  }).join("") + "</ul>"
                : "<span></span>") +
            ((ownFill(p) ? p.fill === "gradient" : p.featured && c.glow) ? '<span class="gl" aria-hidden="true"></span>' : "") + "</div>"
    })
    return out + "</div></div>"
}

// Makes the drawn section work. Returns a function that stops it.
function wire(host, root, c) {
    var off = []
    var on = function (t, type, fn, opt) {
        t.addEventListener(type, fn, opt)
        off.push(function () { t.removeEventListener(type, fn, opt) })
    }
    var w = root.querySelector(".rpt")
    if (!w) return function () {}
    var show = function (yearly) {
        w.classList.toggle("yr", yearly)
        root.querySelectorAll(".bt").forEach(function (b) {
            var to = b.getAttribute(yearly ? "data-y" : "data-m")
            if (to) b.setAttribute("href", to)
        })
    }
    root.querySelectorAll(".sw input").forEach(function (r) {
        // The browser may bring back an earlier choice after "back"
        if (r.checked) show(r.value === "yearly")
        on(r, "change", function () {
            show(r.value === "yearly")
            host.dispatchEvent(new CustomEvent("pricing-change", { bubbles: true, detail: { period: r.value } }))
        })
    })
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches

    // ---- Light that follows the mouse ----
    root.querySelectorAll(".gl").forEach(function (g) {
        var card = g.parentNode, raf = 0, x = 0, y = 0, tx = 0, ty = 0
        var home = function () { tx = card.offsetWidth / 2; ty = 0 }
        var put = function () {
            g.style.setProperty("--x", x.toFixed(1) + "px")
            g.style.setProperty("--yy", y.toFixed(1) + "px")
        }
        var step = function () {
            x += (tx - x) * 0.12
            y += (ty - y) * 0.12
            var done = Math.abs(tx - x) + Math.abs(ty - y) < 0.5
            if (done) { x = tx; y = ty }
            put()
            raf = done ? 0 : requestAnimationFrame(step)
        }
        var go = function () { if (!raf) raf = requestAnimationFrame(step) }
        var rest = function () { if (raf) return; home(); x = tx; y = ty; put() }
        rest()
        if (window.ResizeObserver) {
            var ro = new ResizeObserver(rest)
            ro.observe(card)
            off.push(function () { ro.disconnect() })
        }
        if (c.animate && !calm) {
            on(card, "pointermove", function (e) {
                if (e.pointerType === "touch") return
                var b = card.getBoundingClientRect()
                // The section may be scaled on the page
                var k = b.width / card.offsetWidth || 1
                tx = (e.clientX - b.left) / k
                ty = (e.clientY - b.top) / k
                go()
            })
            on(card, "pointerleave", function () { home(); go() })
        }
        off.push(function () { cancelAnimationFrame(raf) })
    })

    // ---- Prices count up when they first scroll into view (never when already visible) ----
    if (c.rollIn && c.animate && !calm && window.IntersectionObserver) {
        var cards = root.querySelector(".cs")
        if (cards.getBoundingClientRect().top > window.innerHeight) {
            w.classList.add("zero")
            var io = new IntersectionObserver(function (e) {
                if (!e[e.length - 1].isIntersecting) return
                io.disconnect()
                void w.offsetWidth
                w.classList.remove("zero")
            }, { rootMargin: "0px 0px -15% 0px" })
            io.observe(cards)
            off.push(function () { io.disconnect(); w.classList.remove("zero") })
        }
    }
    return function () { off.forEach(function (f) { f() }) }
}
// ===== ENGINE END =====

const size = (font, fallback) => parseFloat(font?.fontSize) || fallback

/**
 * Rolling Pricing Table
 *
 * @framerDisableUnlink
 * @framerIntrinsicWidth 1120
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function RollingPricingTable(props) {
    const { plans, billing, theme, colors, nameFont, priceFont, textFont, layout, motion, text, onSwitch, style } = props
    const ref = useRef(null)
    const still = useIsStaticRenderer()
    const scope = "rpt" + useId().replace(/[^a-zA-Z0-9]/g, "")

    const list = (plans || []).slice(0, 4).map((p) => ({
        name: p.name,
        description: p.description,
        monthly: p.monthly,
        yearly: p.yearly,
        onlyYearly: !p.monthly,
        featured: p.featured,
        badge: p.badge,
        fill: p.fill,
        cardColor: p.cardColor,
        glowColor: p.glowColor,
        textColor: p.textColor,
        button: p.button,
        link: p.link,
        linkYearly: p.linkYearly,
        newTab: p.newTab,
        features: String(p.features || "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => (/^[-–] ?/.test(l) ? { text: l.replace(/^[-–] ?/, ""), off: true } : { text: l })),
    }))
    const c = {
        period: billing.first, yearlyPrice: billing.yearlyPrice, showSwitch: billing.show,
        headingLevel: 3, padding: layout.padding, radius: layout.radius, gap: layout.gap, featuredFirst: layout.featuredFirst,
        priceSize: size(priceFont, 56), nameSize: size(nameFont, 20), textSize: size(textFont, 16),
        fonts: { name: nameFont, price: priceFont, text: textFont }, fontFamily: "inherit",
        speed: motion.speed, glow: motion.glow, rollIn: motion.rollIn && !still, animate: motion.animate && !still,
        monthlyLabel: text.monthly, yearlyLabel: text.yearly, saveText: text.save, saveUpTo: text.save && text.saveUpTo,
        monthText: text.month, yearText: text.year, monthlyNote: text.monthlyNote, yearlyNote: text.yearlyNote, yearlyTotalNote: text.yearlyTotalNote, notIncluded: text.notIncluded,
        theme: theme === "custom" ? "light" : theme, colors: theme === "custom" ? colors : {},
    }
    const html = render(list, c, scope)
    const told = useRef(onSwitch)
    told.current = onSwitch

    useEffect(() => {
        const host = ref.current
        if (!host || still) return
        const heard = (e) => told.current && told.current(e.detail.period)
        host.addEventListener("pricing-change", heard)
        const stop = wire(host, host, c)
        return () => {
            host.removeEventListener("pricing-change", heard)
            stop()
        }
    }, [html, still])

    if (!list.length) return <div style={{ ...style, padding: 24, textAlign: "center" }}>Add a plan in the settings.</div>
    return <div ref={ref} style={{ ...style, position: "relative", width: "100%" }} dangerouslySetInnerHTML={{ __html: html }} />
}

RollingPricingTable.displayName = "Rolling Pricing Table"

const D = {
    plans: [
        { name: "Solo", description: "For one person with one website.", monthly: "$15", yearly: "$12", button: "Choose Solo", link: "", linkYearly: "", newTab: false, features: "1 website\n10 GB of storage\nEmail support\n- Team members", featured: false, badge: "Most popular" },
        { name: "Studio", description: "For small teams with several clients.", monthly: "$40", yearly: "$32", button: "Choose Studio", link: "", linkYearly: "", newTab: false, features: "10 websites\n100 GB of storage\nReply within one day\n5 team members", featured: true, badge: "Most popular" },
        { name: "Agency", description: "For agencies that look after many sites.", monthly: "$120", yearly: "$96", button: "Choose Agency", link: "", linkYearly: "", newTab: false, features: "Unlimited websites\n1 TB of storage\nReply within one hour\nUnlimited team members", featured: false, badge: "Most popular" },
    ],
    billing: { show: true, first: "monthly", yearlyPrice: "month" },
    theme: "light",
    colors: { card: "#F5F5F7", ink: "#1D1D1F", muted: "#66666B", btn: "#FFFFFF", line: "rgba(0, 0, 0, 0.08)", fcard: "#1D1D1F", fink: "#F5F5F7", fmuted: "#B0B0B6", glow: "#FF7A45", track: "#F0F0F2", thumb: "#FFFFFF" },
    nameFont: { fontSize: 20, lineHeight: "1.3em", letterSpacing: "-0.02em" },
    priceFont: { fontSize: 56, letterSpacing: "-0.04em" },
    textFont: { fontSize: 16, lineHeight: "1.5em" },
    layout: { padding: 28, radius: 24, gap: 16, featuredFirst: true },
    motion: { animate: true, speed: 0.8, glow: true, rollIn: true },
    text: { monthly: "Monthly", yearly: "Yearly", save: "Save {percent}%", saveUpTo: "Save up to {percent}%", month: "/month", year: "/year", monthlyNote: "Billed monthly", yearlyNote: "{total} billed yearly", yearlyTotalNote: "About {month} a month", notIncluded: "Not included" },
}
RollingPricingTable.defaultProps = D

const str = (title, defaultValue, more) => ({ type: ControlType.String, title, defaultValue, ...more })
const bool = (title, defaultValue, more) => ({ type: ControlType.Boolean, title, defaultValue, ...more })
const num = (title, defaultValue, min, max, more) => ({ type: ControlType.Number, title, defaultValue, min, max, displayStepper: true, ...more })
const color = (title, defaultValue) => ({ type: ControlType.Color, title, defaultValue })

addPropertyControls(RollingPricingTable, {
    plans: {
        type: ControlType.Array,
        title: "Plans",
        maxCount: 4,
        defaultValue: D.plans,
        control: {
            type: ControlType.Object,
            controls: {
                name: str("Name", "Plan"),
                description: str("Description", "Who is this plan for?", { displayTextArea: true }),
                monthly: str("Monthly", "$20", { placeholder: "$20", description: "With your currency sign. “Free” or “Contact us” works too." }),
                yearly: str("Yearly", "$16", { placeholder: "$16" }),
                button: str("Button", "Choose plan", { placeholder: "No button" }),
                link: { type: ControlType.Link, title: "Link" },
                linkYearly: { type: ControlType.Link, title: "Yearly Link", description: "Empty = the same link for both." },
                newTab: bool("New Tab", false),
                features: str("Features", "First feature\nSecond feature", { displayTextArea: true, description: "One per line. Start a line with “- ” if it is not included." }),
                featured: bool("Recommended", false),
                badge: str("Badge", "Most popular", { placeholder: "No badge", hidden: (p) => !p.featured }),
                fill: { type: ControlType.Enum, title: "Fill", options: ["default", "solid", "gradient"], optionTitles: ["Default", "Solid", "Gradient"], defaultValue: "default", description: "Default follows the theme. Gradient adds a glow that follows the mouse." },
                cardColor: { ...color("Card Color", "#1D1D1F"), hidden: (p) => !ownFill(p) },
                glowColor: { ...color("Glow Color", "#FF7A45"), hidden: (p) => p.fill !== "gradient" },
                textColor: { type: ControlType.Color, title: "Text Color", optional: true, description: "Empty = picked for you, so it stays readable.", hidden: (p) => !ownFill(p) },
            },
        },
    },
    billing: {
        type: ControlType.Object,
        title: "Billing",
        controls: {
            show: bool("Switch", true),
            first: { type: ControlType.Enum, title: "Start With", options: ["monthly", "yearly"], optionTitles: ["Monthly", "Yearly"], displaySegmentedControl: true, defaultValue: "monthly" },
            yearlyPrice: { type: ControlType.Enum, title: "Yearly Is", options: ["month", "year"], optionTitles: ["Per Month", "Per Year"], displaySegmentedControl: true, defaultValue: "month", description: "What your yearly prices mean: the price per month when paid yearly, or the total for a year." },
        },
    },
    theme: { type: ControlType.Enum, title: "Theme", options: ["light", "dark", "auto", "custom"], optionTitles: ["Light", "Dark", "Auto", "Custom"], defaultValue: D.theme },
    colors: {
        type: ControlType.Object,
        title: "Colors",
        hidden: (p) => p.theme !== "custom",
        controls: {
            card: color("Card", D.colors.card), ink: color("Text", D.colors.ink), muted: color("Soft Text", D.colors.muted), btn: color("Button", D.colors.btn), line: color("Lines", D.colors.line),
            fcard: color("Recommended", D.colors.fcard), fink: color("Rec. Text", D.colors.fink), fmuted: color("Rec. Soft Text", D.colors.fmuted), glow: color("Light", D.colors.glow),
            track: color("Switch", D.colors.track), thumb: color("Switch Active", D.colors.thumb),
        },
    },
    nameFont: { type: ControlType.Font, title: "Name Font", controls: "extended", defaultFontType: "sans-serif", defaultValue: { variant: "Medium", fontSize: 20, lineHeight: "1.3em", letterSpacing: "-0.02em" } },
    priceFont: { type: ControlType.Font, title: "Price Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, defaultValue: { variant: "Medium", fontSize: 56, lineHeight: "1.2em", letterSpacing: "-0.04em" } },
    textFont: { type: ControlType.Font, title: "Text Font", controls: "extended", defaultFontType: "sans-serif", displayTextAlignment: false, defaultValue: { variant: "Regular", fontSize: 16, lineHeight: "1.5em" } },
    layout: {
        type: ControlType.Object,
        title: "Cards",
        controls: { padding: num("Padding", 28, 12, 60), radius: num("Radius", 24, 0, 60), gap: num("Gap", 16, 0, 60), featuredFirst: bool("Phone Order", true, { enabledTitle: "Rec. First", disabledTitle: "Same" }) },
    },
    motion: {
        type: ControlType.Object,
        title: "Motion",
        controls: {
            animate: bool("Animate", true),
            speed: num("Speed", 0.8, 0.2, 2, { step: 0.1, unit: "s", hidden: (p) => !p.animate }),
            rollIn: bool("Count Up", true, { description: "Prices count up when they first scroll into view.", hidden: (p) => !p.animate }),
            glow: bool("Light", true),
        },
    },
    text: {
        type: ControlType.Object,
        title: "Text",
        controls: {
            monthly: str("Monthly", D.text.monthly), yearly: str("Yearly", D.text.yearly),
            save: str("Saving", D.text.save, { placeholder: "Hidden", description: "{percent} is worked out from your prices." }),
            saveUpTo: str("Up To", D.text.saveUpTo, { description: "Used when the plans save different amounts." }),
            month: str("Per Month", D.text.month), year: str("Per Year", D.text.year),
            monthlyNote: str("Month Note", D.text.monthlyNote),
            yearlyNote: str("Year Note", D.text.yearlyNote, { description: "{total} is worked out too." }),
            yearlyTotalNote: str("Total Note", D.text.yearlyTotalNote, { description: "Used when your yearly prices are Per Year." }),
            notIncluded: str("Not Included", D.text.notIncluded, { description: "Read aloud by screen readers." }),
        },
    },
    onSwitch: { type: ControlType.EventHandler, title: "On Switch", description: "Created by [Cycloto](https://cycloto.com)" },
})
