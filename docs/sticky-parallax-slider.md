# Sticky Parallax Slider

The section pins to the screen while you scroll down. The row of cards slides sideways, each photo drifts inside its card (parallax), and the number at the bottom shows which slide is in the centre. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components](https://cycloto.com/components)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Sticky Parallax Slider by Cycloto · https://cycloto.com -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely. -->
<!-- All settings are optional — delete any line to use its default. -->
<style>sticky-parallax-slider:not(:defined){display:block;height:100vh;background:#0D0D0E}sticky-parallax-slider:not(:defined) img{display:none}</style>
<sticky-parallax-slider
  background="#0D0D0E"
  card-width="300"
  card-height="430"
  gap="14"
  radius="2"
  scroll-per-slide="45"
  parallax="16"
  smoothing="60"
  show-total="false"
>
  <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1000&q=80&auto=format&fit=crop" alt="White vintage road bike against a dark wall">
  <img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1000&q=80&auto=format&fit=crop" alt="Black sports car driving at dusk">
  <img src="https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=1000&q=80&auto=format&fit=crop" alt="Empty road curving through a dark forest">
  <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1000&q=80&auto=format&fit=crop" alt="Silver muscle car in a dim garage">
  <img src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=1000&q=80&auto=format&fit=crop" alt="Deep blue and red abstract gradient">
  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1000&q=80&auto=format&fit=crop" alt="Group of road cyclists racing">
</sticky-parallax-slider>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/sticky-parallax-slider.min.js"></script>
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

`npm i cycloto` then `import "cycloto/sticky-parallax-slider"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/sticky-parallax-slider.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-width` | number | `300` | px |
| `card-height` | number | `430` | px |
| `gap` | number | `14` | px space between cards |
| `radius` | number | `2` | px rounded corners |
| `scroll-per-slide` | number | `45` | vh of scrolling for each slide |
| `parallax` | number | `16` | %, how far the photo drifts inside its card (0 = off) |
| `smoothing` | number | `60` | %, how softly the row glides after the scroll (0 = locked to the scroll) |
| `small-screens` | number | `72` | %, card size when the slider is narrower than 810px |
| `counter-bottom` | number | `40` | px from the bottom |
| `background` | text | `"#0D0D0E"` |  |
| `counter-color` | text | `"rgba(242, 242, 242, 0.85)"` |  |
| `counter-size` | text | `"14px"` |  |
| `show-total` | true / false | `false` | show "3 — 10" instead of "3" |
| `counter` | true / false | `true` | show the slide number |
