# Liquid Glass Lens

A liquid glass cursor: a round glass lens follows the mouse and bends whatever is underneath it. The middle magnifies, the rim wraps the page around its edge with soft rainbow fringes, and the lens stretches when the mouse moves fast. It is purely decorative and never blocks clicks. Chrome and Edge show real refraction; Safari and Firefox show a frosted glass lens instead. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Place it once, just before </body>. It sits fixed over the whole page. Accessibility: hidden from screen readers (aria-hidden). With "Reduce motion" turned on it follows the mouse directly, without smoothing or stretching. It pauses while the browser tab is in the background.

**Live demo:** [cycloto.com/components/liquid-glass-cursor](https://cycloto.com/components/liquid-glass-cursor)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Liquid Glass Lens by Cycloto · https://cycloto.com -->
<!-- Paste once, just before </body>. The lens sits over the whole page and never blocks clicks. -->
<!-- Chrome and Edge show real glass bending; Safari and Firefox show frosted glass. -->
<!-- All settings are optional — delete any line to use its default. -->
<liquid-glass-lens
  size="140"
  density="100"
  edge-width="40"
  magnify="125"
  rainbow="100"
  frost="0"
  tint="rgba(255, 255, 255, 0.04)"
  shine="100"
  smoothing="35"
  stretch="100"
  center-dot="false"
  dot-color="#ffffff"
  hide-cursor="false"
  touch-mode="off"
></liquid-glass-lens>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/liquid-glass-lens.min.js"></script>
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

`npm i cycloto` then `import "cycloto/liquid-glass-lens"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/liquid-glass-lens.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `size` | number | `140` | px lens diameter (40–400) |
| `density` | number | `100` | %, how hard the rim bends the page (0–250) |
| `edge-width` | number | `40` | %, share of the lens that curves; small = flat glass with a thin rim (5–90) |
| `magnify` | number | `125` | %, how much the middle enlarges (100–220) |
| `rainbow` | number | `100` | %, colour split around the rim; 0 = clear glass (0–250) |
| `frost` | number | `0` | px blur inside the lens (0–20) |
| `shine` | number | `100` | %, rim light, highlight and shadow (0–200) |
| `smoothing` | number | `35` | 0 = sticks to the mouse, 100 = floats behind it |
| `stretch` | number | `100` | %, squash when the mouse moves fast (0–200) |
| `z-index` | number | `9999` | stacking order; keep it above your content |
| `tint` | text | `"rgba(255, 255, 255, 0.04)"` | any CSS colour washed over the glass |
| `dot-color` | text | `"#ffffff"` | colour of the centre dot |
| `touch-mode` | text | `"off"` | phones and tablets: "off" or "finger" (the lens follows the finger) |
| `center-dot` | true / false | `false` | true = a small dot in the middle of the lens |
| `hide-cursor` | true / false | `false` | true = hide the normal arrow on the whole page, so only the lens shows |
