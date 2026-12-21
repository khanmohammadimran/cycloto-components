# Scroll Expand Gallery

Full-screen photos and videos where each next slide appears as a small card in the middle and grows until it fills the frame, covering the one before it. The big title belongs to its slide, so the growing card shows the new title inside it while the old one stays around it. Two modes: "scroll" (the section pins while you scroll) or "auto" (the slides grow in on a timer and loop). Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/scroll-expand-gallery](https://cycloto.com/components/scroll-expand-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Scroll Expand Gallery by Cycloto · https://cycloto.com -->
<!-- Slides: replace the src="..." links, the alt text and data-title (the big text). Add or remove lines freely. -->
<!-- A slide can be a <video> too. data-title-color (optional) gives one title its own colour. -->
<!-- All settings are optional — delete any line to use its default. mode="auto" plays the slides on a timer instead of on scroll. -->
<style>scroll-expand-gallery:not(:defined){display:block;height:100vh;background:#0B0B0C}scroll-expand-gallery:not(:defined) img,scroll-expand-gallery:not(:defined) video{display:none}</style>
<scroll-expand-gallery
  mode="scroll"
  start-size="0"
  card-radius="12"
  zoom="0"
  scroll-per-slide="90"
  hold="15"
  interval="3"
  grow-time="1.2"
  darken="22"
  padding="12"
  radius="14"
  title-size="112"
  title-color="#F4F2EE"
  background="#0B0B0C"
>
  <img src="https://framerusercontent.com/images/kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png" alt="Man in white walking barefoot with motion blur on a blue background" data-title="In Motion">
  <video src="https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4" aria-label="Slowly moving waves of orange, pink and teal" data-title="Color Waves" muted playsinline></video>
  <img src="https://framerusercontent.com/images/ziG9v1Bdn9OMqWNCE8KgYqTyo.png" alt="Car speeding down a sunlit city street with motion blur" data-title="City Rush">
  <img src="https://framerusercontent.com/images/4eEegpJVerCyJvoU9S3QeKHCV4.png" alt="Black and white reeds swaying in a calm lake" data-title="Still Water" data-title-color="#FFFFFF">
</scroll-expand-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-expand-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/scroll-expand-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-expand-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `start-size` | number | `0` | %, how big the card is when it first appears (0 = grows from a point) |
| `card-radius` | number | `12` | px rounded corners of the growing card (they flatten as it fills the frame) |
| `zoom` | number | `0` | %, the photo starts this much zoomed in and settles as the card grows |
| `scroll-per-slide` | number | `90` | vh of scrolling for each slide (scroll mode) |
| `hold` | number | `15` | %, share of each scroll step where the slide rests (scroll mode) |
| `smoothing` | number | `50` | %, how softly the cards follow the scroll (0 = locked to the scroll) |
| `interval` | number | `3` | seconds each slide stays before the next grows in (auto mode) |
| `grow-time` | number | `1.2` | seconds one card takes to grow (auto mode) |
| `height` | number | `100` | vh, height of the section (auto mode) |
| `darken` | number | `22` | %, dark layer over the media so the title reads well |
| `padding` | number | `12` | px space around the media frame |
| `radius` | number | `14` | px rounded corners of the media frame |
| `title-size` | number | `112` | px title size on wide screens |
| `phone-title` | number | `45` | %, title size on a 390px phone (it grows to full size at 1200px) |
| `title-weight` | number | `500` | font weight of the titles |
| `mode` | text | `"scroll"` | scroll or auto |
| `background` | text | `"#0B0B0C"` |  |
| `title-color` | text | `"#F4F2EE"` | per slide: data-title-color on the img or video |
| `title-font` | text | `"inherit"` | any font family, e.g. Inter |
| `letter-spacing` | text | `"-0.045em"` |  |
