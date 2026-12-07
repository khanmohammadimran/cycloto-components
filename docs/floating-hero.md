# Floating Images Hero

A pinned, full-screen hero: photos drift gently and fly outward in depth as you scroll, while the headline rolls letter by letter from Text 1 to Text 2 to Text 3. When the scroll ends, the page continues normally. Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or plain HTML. No libraries needed.

![Demo](media/floating-hero.gif)

**Live demo:** [cycloto.com/components/floating-image](https://cycloto.com/components/floating-image)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Floating Images Hero by Cycloto · https://cycloto.com -->
<!-- Texts: each <p> line is one headline. They change, rolling letter by letter, as visitors scroll. -->
<!-- Photos: replace the src="..." links. Add or remove <img> lines freely. -->
<!-- All settings are optional — delete any line to use its default. -->
<floating-hero
  scroll-length="400"
  image-size="100"
  mobile-image-size="100"
  text-effect="letters"
  text-motion="scroll"
  roll-length="60"
  stagger="0.025"
  font-size="46"
  font-family="inherit"
  text-color="#1D1D1B"
  background="#F4F2EB"
>
  <p>Spaces designed for living.</p>
  <p>Built to last a lifetime.</p>
  <p>Crafted for the way you live.</p>
  <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80" alt="Photo 1">
  <img src="https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80" alt="Photo 2">
  <img src="https://images.unsplash.com/photo-1534353436294-0dbd4bdac845?auto=format&fit=crop&w=800&q=80" alt="Photo 3">
  <img src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80" alt="Photo 4">
  <img src="https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80" alt="Photo 5">
  <img src="https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80" alt="Photo 6">
  <img src="https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80" alt="Photo 7">
  <img src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80" alt="Photo 8">
  <img src="https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80" alt="Photo 9">
  <img src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80" alt="Photo 10">
  <img src="https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80" alt="Photo 11">
</floating-hero>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/floating-hero.min.js"></script>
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

`npm i cycloto` then `import "cycloto/floating-hero"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/floating-hero.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `scroll-length` | number | `400` | how long the hero stays pinned, in vh (min 150) |
| `image-count` | number | `28` | photos flying past (phones use about half) |
| `image-size` | number | `100` | % (100 = original size) |
| `mobile-image-size` | number | `100` | % on phones (under 768px) |
| `drift-speed` | number | `1` | gentle floating (0 = off) |
| `depth` | number | `1.2` | how far photos fly outward / grow |
| `radius` | number | `6` | px |
| `max-width` | number | `760` | headline max width, px |
| `font-size` | number | `46` | px (phones scale it down) |
| `font-weight` | number | `500` |  |
| `line-height` | number | `1.16` |  |
| `roll-length` | number | `60` | % of each text's scroll spent rolling (text-motion="scroll") |
| `roll-speed` | number | `0.6` | seconds per letter roll (text-motion="play") |
| `stagger` | number | `0.025` | seconds between letters |
| `background` | text | `"#F4F2EB"` |  |
| `text-color` | text | `"#1D1D1B"` |  |
| `font-family` | text | `"inherit"` | inherit = use the website's font |
| `letter-spacing` | text | `"-0.025em"` |  |
| `subline` | text | `""` |  |
| `text-effect` | text | `"letters"` | letters \| words \| none |
| `text-motion` | text | `"scroll"` | scroll = letters follow the scroll smoothly \| play = each change plays by itself |
| `heading` | text | `"h2"` | h1 … h6 (use h1 only if the page has no other h1) |
