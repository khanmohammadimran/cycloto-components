# Scroll Reveal Gallery

Full-screen photos and videos that wipe in sideways, one over the other. The big title in the middle belongs to its slide, so the wipe edge cuts through the text and the old title is replaced in the same sweep. Two modes: "scroll" (the section pins while you scroll) or "auto" (the slides change on a timer and loop). Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/scroll-reveal-gallery](https://cycloto.com/components/scroll-reveal-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Scroll Reveal Gallery by Cycloto · https://cycloto.com -->
<!-- Slides: replace the src="..." links, the alt text and data-title (the big text). Add or remove lines freely. -->
<!-- A slide can be a <video> too. data-title-color (optional) gives one title its own colour. -->
<!-- All settings are optional — delete any line to use its default. mode="auto" plays the slides on a timer instead of on scroll. -->
<style>scroll-reveal-gallery:not(:defined){display:block;height:100vh;background:#0B0B0C}scroll-reveal-gallery:not(:defined) img,scroll-reveal-gallery:not(:defined) video{display:none}</style>
<scroll-reveal-gallery
  mode="scroll"
  wipe-from="left"
  scroll-per-slide="90"
  hold="15"
  interval="3"
  wipe-time="1.2"
  darken="22"
  padding="12"
  radius="14"
  title-size="112"
  title-color="#F4F2EE"
  background="#0B0B0C"
>
  <img src="https://framerusercontent.com/images/iy4MEgcbMMzbcyXMIfS3SscHE.png" alt="Rainbow ribbon light sculpture in a grey gallery" data-title="Color Ribbon">
  <img src="https://framerusercontent.com/images/i3c0zjA3mltUEhHUQVnAk9jPiOE.png" alt="Silhouette standing in a portal of blue light" data-title="Blue Portal">
  <video src="https://framerusercontent.com/assets/v8DgwRYM7VspQ8UcG0SNdGAL2U.mp4" aria-label="Slowly moving orange and red gradient" data-title="Warm Flow" muted playsinline></video>
  <img src="https://framerusercontent.com/images/tnhhSZFTZJJS9ozDNSjSwKHwJI.png" alt="Glowing metallic figure in the dark" data-title="Liquid Chrome" data-title-color="#0099FF">
  <img src="https://framerusercontent.com/images/x3UApZXIEUDRPrTX8c36A2TI.png" alt="Silhouette with motion blur on an amber background" data-title="Amber Drift">
</scroll-reveal-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-reveal-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/scroll-reveal-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-reveal-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `scroll-per-slide` | number | `90` | vh of scrolling for each slide (scroll mode) |
| `hold` | number | `15` | %, share of each scroll step where the slide rests (scroll mode) |
| `smoothing` | number | `50` | %, how softly the wipe follows the scroll (0 = locked to the scroll) |
| `interval` | number | `3` | seconds each slide stays before the next wipes in (auto mode) |
| `wipe-time` | number | `1.2` | seconds one wipe takes (auto mode) |
| `height` | number | `100` | vh, height of the section (auto mode) |
| `darken` | number | `22` | %, dark layer over the media so the title reads well |
| `padding` | number | `12` | px space around the media frame |
| `radius` | number | `14` | px rounded corners of the media frame |
| `title-size` | number | `112` | px title size on wide screens |
| `phone-title` | number | `45` | %, title size on a 390px phone (it grows to full size at 1200px) |
| `title-weight` | number | `500` | font weight of the titles |
| `mode` | text | `"scroll"` | scroll or auto |
| `wipe-from` | text | `"left"` | left or right |
| `background` | text | `"#0B0B0C"` |  |
| `title-color` | text | `"#F4F2EE"` | per slide: data-title-color on the img or video |
| `title-font` | text | `"inherit"` | any font family, e.g. Inter |
| `letter-spacing` | text | `"-0.045em"` |  |
