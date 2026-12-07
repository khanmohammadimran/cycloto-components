# Curved Gallery

A 3D curved "corridor" image gallery. Cards stand on a curved wall shaped like a "U" seen from its open end: small and facing you in the middle, turning, growing and stretching toward you at the left and right edges, then sliding past. It drifts on its own and can be dragged or swiped. Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or plain HTML. No libraries needed.

![Demo](media/curved-gallery.gif)

**Live demo:** [cycloto.com/components/3d-curved-gallery](https://cycloto.com/components/3d-curved-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Curved Gallery by Cycloto · https://cycloto.com -->
<!-- To change images: replace the src="..." links below. Add or remove <img> lines freely. -->
<!-- All settings are optional — delete any line to use its default. -->
<curved-gallery
  height="560px"
  speed="30"
  direction="rtl"
  curve-strength="94"
  edge-blur="6"
  radius="6"
  background="#000000"
  label="Drag to explore"
  headline="Take a walk through the gallery"
  button-text="Get more free components"
  button-link="https://cycloto.com/components"
>
  <img src="https://picsum.photos/id/1015/600/700" alt="Gallery image 1">
  <img src="https://picsum.photos/id/1025/600/700" alt="Gallery image 2">
  <img src="https://picsum.photos/id/1035/600/700" alt="Gallery image 3">
  <img src="https://picsum.photos/id/1043/600/700" alt="Gallery image 4">
  <img src="https://picsum.photos/id/1050/600/700" alt="Gallery image 5">
  <img src="https://picsum.photos/id/1067/600/700" alt="Gallery image 6">
  <img src="https://picsum.photos/id/1074/600/700" alt="Gallery image 7">
  <img src="https://picsum.photos/id/1084/600/700" alt="Gallery image 8">
</curved-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curved-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/curved-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curved-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `speed` | number | `30` | auto-scroll speed (0 = still) |
| `curve-strength` | number | `94` | % how far the side walls turn toward you |
| `perspective` | number | `0.16` | camera lens: lower = wider lens, more stretch at the edges |
| `center-scale` | number | `0.25` | width of the flat middle (0–1) |
| `edge-scale` | number | `1` | how much the edges wrap toward you (0 = straight walls) |
| `edge-blur` | number | `6` | px |
| `edge-fade` | number | `25` | % |
| `card-size` | number | `100` | % card width |
| `card-height` | number | `112` | % of card width (100 = square) |
| `gap` | number | `6` | % of card width |
| `radius` | number | `6` | px |
| `tablet-below` | number | `1000` | gallery width (px) where tablet settings start |
| `mobile-below` | number | `600` | gallery width (px) where mobile settings start |
| `headline-size` | number | `0` | px (0 = automatic, scales with the gallery width) |
| `height` | text | `"560px"` |  |
| `direction` | text | `"rtl"` | rtl (right → left) \| ltr (left → right) |
| `fit` | text | `"cover"` | cover \| contain |
| `label` | text | `"Drag to explore"` |  |
| `touch-label` | text | `"Swipe to explore"` |  |
| `label-position` | text | `"left"` | left \| center |
| `counter` | text | `""` | empty = automatic "12 projects" |
| `label-color` | text | `"#8A8A8A"` |  |
| `background` | text | `"#000000"` |  |
| `font` | text | `"Inter, system-ui, -apple-system, sans-serif"` |  |
| `headline` | text | `""` | big title above the gallery (empty = none) |
| `headline-color` | text | `"#FFFFFF"` |  |
| `button-text` | text | `""` | button below the gallery (empty = no button) |
| `button-link` | text | `""` |  |
| `button-background` | text | `"#FFFFFF"` |  |
| `button-color` | text | `"#000000"` |  |
