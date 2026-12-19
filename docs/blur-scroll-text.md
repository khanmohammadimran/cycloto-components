# Blur Scroll Text

A paragraph that comes into focus as you scroll. Each word or letter starts blurred and clears in a soft wave, with one of five styles: rise (Focus Rise), fold (Fold Up), wash (Colour Wash), zoom (Zoom Focus) and bloom (Centre Bloom). The wave follows the scroll with a little smoothing, or plays once when the text comes into view. The text uses your page's font, size and colour, so style it like any other paragraph. Works on any website. No libraries needed.

**Live demo:** [cycloto.com/components/blur-scroll-text](https://cycloto.com/components/blur-scroll-text)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Blur Scroll Text by Cycloto · https://cycloto.com -->
<!-- Text: write your paragraph between the tags. Use <br> for a new line. It uses your page's font, size and colour. -->
<!-- Effects: rise · fold · wash · zoom · bloom. All settings are optional — delete any line to use its default. -->
<style>blur-scroll-text:not(:defined){visibility:hidden}</style>
<blur-scroll-text
  effect="rise"
  mode="scroll"
  blur="10"
  wave="35"
  start="90"
  end="40"
  smoothing="60"
  accent="#4F7CFF"
  style="font-size:48px;line-height:1.2;letter-spacing:-0.02em;font-weight:500;color:#F2F2F2"
>
  Every great ride starts in a blur. The road is noise, the wind is noise, and then one steady turn of the pedal brings the whole world into focus.
</blur-scroll-text>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/blur-scroll-text.min.js"></script>
```

**2. Paste it into your platform:**

| Platform | Where to paste |
|---|---|
| **Webflow** | Add panel (+) → **Code Embed** → paste → Save & Close → Publish |
| **WordPress** | Edit the page → add a **Custom HTML** block → paste → Update. (WordPress.com needs the Business plan or higher for scripts.) |
| **Shopify** | Online Store → Themes → Customize → Add section → **Custom Liquid** → paste → Save |
| **Squarespace** | Edit the page → add a **Code** block → paste → Save |
| **Wix** | Add (+) → Embed Code → **Embed HTML** → Code → paste → Update |
| **Plain HTML** | Paste it where it should appear, inside `<body>` |

**3. Make it yours:** swap the `src="..."` links for your own image links, and change any setting from the table below. Delete a setting line to use its default.

### For developers

`npm i cycloto` then `import "cycloto/blur-scroll-text"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/blur-scroll-text.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `blur` | number | `10` | px blur at the start |
| `start` | number | `90` | %, starts when the top of the text reaches this point of the screen (100 = bottom) |
| `end` | number | `40` | %, fully sharp when the bottom of the text reaches this point (0 = top) |
| `wave` | number | `35` | %, how many pieces clear together: small = one by one, large = all at once |
| `smoothing` | number | `60` | %, how softly the wave glides after the scroll (0 = locked to the scroll) |
| `duration` | number | `1.6` | seconds, only for mode="once" |
| `effect` | text | `"rise"` | "rise", "fold", "wash", "zoom" or "bloom" |
| `mode` | text | `"scroll"` | "scroll" = follow the scroll, "once" = play when it comes into view |
| `color` | text | `"currentColor"` | text colour (defaults to the page's colour) |
| `accent` | text | `"#4F7CFF"` | the colour letters start from in "wash" |
| `align` | text | `""` | "left", "center" or "right" (defaults to the page's alignment) |
| `replay` | true / false | `false` | mode="once": play again every time it comes back into view |
