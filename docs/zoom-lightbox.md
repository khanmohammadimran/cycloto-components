# Zoom Lightbox

A lightbox gallery for photos and videos. Click an image and it grows from its spot on the page to full screen; close it and it shrinks back into place. Pinch, scroll or double-tap to zoom and drag to look around; swipe sideways to move and swipe down to close. Videos (file, YouTube or Vimeo) play in the same gallery. Captions, a thumbnails strip, a counter and a soft blurred backdrop. Arrow keys and Escape work too. Two sources: "own" shows the images inside the tag as a grid; "page" opens images already on your page (mark each card with data-lightbox-item). Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/framer-lightbox](https://cycloto.com/components/framer-lightbox)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Zoom Lightbox by Cycloto · https://cycloto.com -->
<!-- Images: replace the src="..." links, the alt text and data-caption. Add or remove lines freely. -->
<!-- A video: a <video src="..."> line, or an image with data-video="YouTube, Vimeo or .mp4 link" (the image becomes its cover). -->
<!-- Your own cards instead (e.g. a CMS list): set source="page" and add data-lightbox-item to each card (data-lightbox-caption on its caption text). -->
<!-- All settings are optional — delete any line to use its default. -->
<style>zoom-lightbox:not(:defined){display:block;min-height:300px}zoom-lightbox:not(:defined) img,zoom-lightbox:not(:defined) video{display:none}</style>
<zoom-lightbox
  columns="3"
  phone-columns="2"
  gap="12"
  radius="12"
  ratio="4 / 3"
  opening="grow"
  speed="0.55"
  backdrop="blur"
  zoom="true"
  max-zoom="3"
  thumbnails="true"
  captions="true"
>
  <img src="https://framerusercontent.com/images/iy4MEgcbMMzbcyXMIfS3SscHE.png" alt="Rainbow ribbon light sculpture in a grey gallery" data-caption="Ribbon of light">
  <img src="https://framerusercontent.com/images/4eEegpJVerCyJvoU9S3QeKHCV4.png" alt="Black and white reeds swaying in a calm lake" data-caption="Still water">
  <img src="https://framerusercontent.com/images/i3c0zjA3mltUEhHUQVnAk9jPiOE.png" alt="Silhouette standing in a portal of blue light" data-caption="Blue portal">
  <img src="https://framerusercontent.com/images/ziG9v1Bdn9OMqWNCE8KgYqTyo.png" alt="Car speeding down a sunlit city street with motion blur" data-caption="City rush">
  <video src="https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4" aria-label="Slowly moving waves of orange, pink and teal" data-caption="Colour waves (video)" muted playsinline></video>
  <img src="https://framerusercontent.com/images/kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png" alt="Man in white walking barefoot with motion blur on a blue background" data-caption="In motion">
</zoom-lightbox>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/zoom-lightbox.min.js"></script>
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

`npm i cycloto` then `import "cycloto/zoom-lightbox"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/zoom-lightbox.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `columns` | number | `3` | grid columns on desktop and tablet (own source) |
| `phone-columns` | number | `2` | grid columns on phones, below 810px (own source) |
| `gap` | number | `12` | px space between the grid images (own source) |
| `radius` | number | `12` | px rounded corners of the grid images (own source) |
| `speed` | number | `0.55` | seconds the open and close animation takes |
| `open-radius` | number | `8` | px rounded corners of the open image |
| `max-zoom` | number | `3` | how far the open image can zoom in (1.5 to 5) |
| `darkness` | number | `92` | %, how dark the backdrop is |
| `font-size` | number | `14` | px size of the counter and captions |
| `source` | text | `"own"` | own (the images inside the tag) or page (images already on the page) |
| `items` | text | `"[data-lightbox-item]"` | page source: which cards on the page open in the lightbox |
| `caption` | text | `"[data-lightbox-caption]"` | page source: the text inside each card used as its caption |
| `ratio` | text | `"4 / 3"` | shape of the grid images, e.g. 1 / 1, 3 / 2, 16 / 9, or auto (own source) |
| `opening` | text | `"grow"` | grow (from its spot) or fade |
| `backdrop` | text | `"blur"` | blur (blurred copy of the open image) or color |
| `backdrop-color` | text | `"#000000"` |  |
| `button-color` | text | `"rgba(38, 38, 44, 0.72)"` | background of the round buttons, counter and thumbnails |
| `icon-color` | text | `"#FFFFFF"` |  |
| `text-color` | text | `"#FFFFFF"` | counter and caption text |
| `font` | text | `"inherit"` | any font family, e.g. Inter |
| `zoom` | true / false | `true` | pinch, scroll or double-tap the open image to zoom in |
| `counter` | true / false | `true` | show "2 / 6" at the top |
| `arrows` | true / false | `true` | previous and next buttons |
| `thumbnails` | true / false | `true` | strip of small previews at the bottom |
| `captions` | true / false | `true` | show captions under the open image |
| `loop` | true / false | `true` | after the last image, start again from the first |
