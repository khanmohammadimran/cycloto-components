# Depth Carousel

An infinite 3D image carousel with perspective folding, edge blur, floor reflection and smooth spring motion. Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or plain HTML. No libraries needed.

![Demo](media/depth-carousel.gif)

**Live demo:** [cycloto.com/components/depth-carousel](https://cycloto.com/components/depth-carousel)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Depth Carousel by Cycloto · https://cycloto.com -->
<!-- To change images: replace the src="..." links below. Add or remove <img> lines freely. -->
<!-- All settings are optional — delete any line to use its default. -->
<depth-carousel
  height="100vh"
  autoplay="step"
  interval="2.8"
  direction="next"
  wheel="all"
  drag="true"
  edge-blur="10"
  reflection="0.12"
  radius="18"
  background-color="#0E0B12"
  background-image="https://images.unsplash.com/photo-1489493512598-d08130f49bea?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=2400"
>
  <img src="https://images.unsplash.com/photo-1566226677912-c333af37181f?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Model wrapped in sheer fabric" data-title="Drift">
  <img src="https://images.unsplash.com/photo-1776705865123-f58d0ec06653?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Athlete with curly hair, close-up" data-title="Focus">
  <img src="https://images.unsplash.com/photo-1780695298088-0146c39a1d22?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Model in white bodysuit on a white cube" data-title="Form">
  <img src="https://images.unsplash.com/photo-1514933166859-a5cf1ce2ca17?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Athlete in black sports top" data-title="Pulse">
  <img src="https://images.unsplash.com/photo-1778395528405-267415a962e7?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Model posing against white backdrop" data-title="Street">
  <img src="https://images.unsplash.com/photo-1688395197085-908b2bccbb9e?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Black and white portrait in a jacket" data-title="Mono">
  <img src="https://images.unsplash.com/photo-1779401812711-990f00472e0c?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Model on a stool in a bright studio" data-title="Studio">
  <img src="https://images.unsplash.com/photo-1658537642992-f0cddaa9cbc4?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Portrait in a black shirt" data-title="Shadow">
  <img src="https://images.unsplash.com/photo-1778395497150-2c5920894162?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Model in cap and varsity jacket" data-title="Varsity">
  <img src="https://images.unsplash.com/photo-1559227514-606d502a6c26?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1200" alt="Man with hands behind his head" data-title="Ease">
</depth-carousel>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/depth-carousel.min.js"></script>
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

`npm i cycloto` then `import "cycloto/depth-carousel"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/depth-carousel.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `grain` | number | `0.07` |  |
| `height` | text | `"100vh"` |  |
| `background-image` | text | `""` |  |
| `background-color` | text | `"#0E0B12"` |  |
| `overlay` | text | `"rgba(8, 10, 24, 0.28)"` |  |
| `autoplay` | text | `"step"` | step \| continuous \| off |
| `direction` | text | `"next"` | next \| previous |
| `wheel` | text | `"horizontal"` | off \| horizontal \| all |
| `caption-color` | text | `"#FFFFFF"` |  |
