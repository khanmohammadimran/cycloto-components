# Helix Scroll Gallery

A 3D spiral of curved image cards that turns as you scroll. Each card leans with the spiral like a strip wrapped round a cylinder, and cards that face away show the back of the image: a mirror version. Works on any website: Webflow, WordPress, Shopify, Squarespace or plain HTML. No libraries needed.

![Demo](media/helix-scroll-gallery.gif)

**Live demo:** [cycloto.com/components/helix-scroll-gallery](https://cycloto.com/components/helix-scroll-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Helix Scroll Gallery by Cycloto · https://cycloto.com -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely (3 or more looks best). -->
<!-- All settings are optional — delete any line to use its default. -->
<style>helix-scroll-gallery:not(:defined){display:block;height:400vh;background:#0A0A0A}helix-scroll-gallery:not(:defined) img{display:none}</style>
<helix-scroll-gallery
  pin="true"
  scroll-length="400"
  spins="1.5"
  direction="left"
  travel="spiral"
  cards-per-turn="7"
  radius="42"
  card-gap="0.25"
  card-ratio="1.15"
  rise="0.45"
  tilt="0"
  curved="true"
  card-lean="true"
  corners="10"
  mirror-dim="0.35"
  perspective="1600"
  background="#0A0A0A"
  edge-fade="true"
  smoothing="0.12"
>
  <img src="https://framerusercontent.com/images/f2Hiv3rPl9FINhAf2tO1Qlb6n4.jpg?scale-down-to=1024" alt="Black sports car on a highway">
  <img src="https://framerusercontent.com/images/a25vuEwK0o7UbP6ExNehX5D3o.jpg?scale-down-to=1024" alt="Muscle car front view">
  <img src="https://framerusercontent.com/images/zE5ZDlL9Adr7j8fxYybXVmmkSUE.jpg?scale-down-to=1024" alt="Sports car in a garage">
  <img src="https://framerusercontent.com/images/yIKwilrvAxAhYLjF4pHvVTT2Ag.jpg?scale-down-to=1024" alt="Purple and blue abstract waves">
  <img src="https://framerusercontent.com/images/HKLy8oDLBssZVPQWN6PCuugCjug.jpg?scale-down-to=1024" alt="Colourful abstract gradient">
  <img src="https://framerusercontent.com/images/rzEBHAc8TZpZZxRsKfXLRf2tlQs.jpg?scale-down-to=1024" alt="Blue line-wave abstract">
  <img src="https://framerusercontent.com/images/0EH6BsMJwWJo52gJrUr9CXR1eMY.jpg?scale-down-to=1024" alt="Red to blue gradient">
  <img src="https://framerusercontent.com/images/kvMArpoKK1a4hOM8gr1441XPe3Q.jpg?scale-down-to=1024" alt="Road cyclists racing">
  <img src="https://framerusercontent.com/images/m1fqbKkmeMCUTqhlgIdGJPSv7w.jpg?scale-down-to=1024" alt="Loaded gravel bike at sunset">
</helix-scroll-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/helix-scroll-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/helix-scroll-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/helix-scroll-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `scroll-length` | number | `400` | how long the page stays pinned, in vh (100 = one screen) |
| `spins` | number | `1.5` | full turns over the whole scroll |
| `cards-per-turn` | number | `7` | cards in one turn of the spiral |
| `radius` | number | `42` | spiral width, % of the screen (capped on wide screens so cards stay in proportion) |
| `card-gap` | number | `0.25` | space between cards (0 = touching, 0.8 = very spread out) |
| `card-ratio` | number | `1.15` | card height ÷ width (1 = square, 1.5 = tall) |
| `rise` | number | `0.45` | how steeply the spiral climbs |
| `tilt` | number | `0` | degrees: lean the whole spiral sideways |
| `corners` | number | `10` | px rounded corners |
| `mirror-dim` | number | `0.35` | how much darker the mirrored backs are (0 – 1) |
| `perspective` | number | `1600` | camera distance: lower = stronger 3D |
| `smoothing` | number | `0.12` | how quickly it catches up with the scroll (0.02 = floaty, 1 = instant) |
| `direction` | text | `"left"` | "left" or "right" |
| `travel` | text | `"spiral"` | "spiral" = cards move along the spiral, "spin" = it only turns |
| `background` | text | `"#0A0A0A"` |  |
| `height` | text | `"600px"` | only used when pin="false" |
| `pin` | true / false | `true` | keep it on screen while scrolling |
| `curved` | true / false | `true` | bend cards round the spiral |
| `card-lean` | true / false | `true` | cards lean with the spiral's slope |
| `edge-fade` | true / false | `true` | soft fade at the top and bottom |
