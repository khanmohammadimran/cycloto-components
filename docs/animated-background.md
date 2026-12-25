# Animated Background

Five moving backgrounds in one tag: Silk, Aurora, Liquid, Grid and Dots. Pick a style, set four colors, and a flat section becomes a slow, living one. A soft glow follows the mouse or finger, the edges can fade into the page, and a little film grain keeps the gradients smooth. It is drawn live in the browser, so there is no video to download. Works on any website. No libraries needed. Put your section inside the tag and it shows on top of the background. Already have a section? Put an empty tag with fill-parent="true" inside it, and the background fills that section behind its content. Accessibility: the background is decorative (hidden from screen readers) and never blocks clicks. With "Reduce motion" turned on it shows a still picture without the glow. It pauses off screen and while the tab is in the background. Browsers without WebGL get a plain gradient.

**Live demo:** [cycloto.com/components/framer-animated-background](https://cycloto.com/components/framer-animated-background)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Animated Background by Cycloto · https://cycloto.com -->
<!-- Put your own section inside the tag: text, images, buttons and links all stay clickable. -->
<!-- Already have a section on your page? Paste <animated-background look="silk" fill-parent="true"></animated-background> inside it, plus the script. -->
<!-- Change look to "silk", "aurora", "liquid", "grid" or "dots". -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  .moving-hero{display:grid;place-items:center;box-sizing:border-box;min-height:min(100vh,860px);padding:96px 24px;color:#FFFFFF;text-align:center;font-family:Inter,system-ui,sans-serif}
  .moving-hero h2{max-width:14ch;margin:0 auto 20px;font-size:clamp(40px,7vw,88px);font-weight:600;letter-spacing:-0.04em;line-height:1.02}
  .moving-hero p{max-width:44ch;margin:0 auto 32px;font-size:18px;line-height:1.5}
  .moving-hero a{display:inline-block;padding:14px 26px;border-radius:12px;background:#FFFFFF;color:#111111;font-size:16px;font-weight:500;text-decoration:none}
</style>

<animated-background
  look="silk"
  base-color="#04050B"
  color-1="#2440FF"
  color-2="#7B5CFF"
  color-3="#00B8FF"
  speed="1"
  fade="none"
  mouse-glow="true">

  <section class="moving-hero">
    <div>
      <h2>Sound for quiet rooms</h2>
      <p>Speakers made for late evenings and low volumes. Every note stays clear, even at a whisper.</p>
      <a href="#">Hear the difference</a>
    </div>
  </section>
</animated-background>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/animated-background.min.js"></script>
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

`npm i cycloto` then `import "cycloto/animated-background"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/animated-background.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `speed` | number | `1` | how fast it moves (0 = still, 4 = fast) |
| `scale` | number | `1` | size of the shapes in silk, aurora and liquid (0.3–3) |
| `strength` | number | `1` | how strong the colors look (0–1.5) |
| `grain` | number | `0.5` | film grain (0 = none, 2 = a lot) |
| `quality` | number | `0.75` | sharpness (0.25–1); lower is lighter on phones |
| `line-size` | number | `1` | px, grid: thickness of the lines |
| `line-space` | number | `48` | px, grid: space between the lines |
| `dot-size` | number | `1.6` | px, dots: size of each dot |
| `dot-space` | number | `22` | px, dots: space between the dots |
| `glow-radius` | number | `260` | px, size of the mouse glow |
| `glow-strength` | number | `1` | how bright the mouse glow is (0–2) |
| `look` | text | `"silk"` | "silk", "aurora", "liquid", "grid" or "dots" |
| `base-color` | text | `"#04050B"` | background color |
| `color-1` | text | `"#2440FF"` | first color to blend (any CSS color) |
| `color-2` | text | `"#7B5CFF"` | second color to blend |
| `color-3` | text | `"#00B8FF"` | third color to blend, also the color of the mouse glow |
| `fade` | text | `"none"` | blend the edges into the page: "none", "bottom", "top-bottom" or "edges" |
| `mouse-glow` | true / false | `true` | true = a soft light follows the mouse or finger |
| `animate` | true / false | `true` | false = a still background (the mouse glow still works) |
| `fill-parent` | true / false | `false` | true = fill the section this tag is in, behind its content |
