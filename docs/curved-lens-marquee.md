# Curved Lens Marquee

An endless strip of tall image cards seen through a curved lens: the card in the middle is the biggest, and the cards get smaller and bend toward both edges. The strip slides on its own and also moves as you scroll; by default the section stays pinned while you scroll through it. The edges can fade out, blur out (progressive blur) or both. Drawn with WebGL, with a simple flat row as a fallback. Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/cms-curved-marquee](https://cycloto.com/components/cms-curved-marquee)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Curved Lens Marquee by Cycloto · https://cycloto.com -->
<!-- An endless strip of tall cards through a curved lens: big in the middle, smaller and bent toward the edges. Slides on its own and moves as you scroll (pinned while you scroll past). -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely (up to 30). -->
<!-- All settings are optional — delete any line to use its default. edge-effect: both, fade, blur or none. Set sticky="false" to use height="..." instead of pinning. -->
<style>curved-lens-marquee:not(:defined){display:block;height:100vh;background:#050505}curved-lens-marquee:not(:defined) *{display:none}</style>
<curved-lens-marquee
  sticky="true"
  scroll-length="200"
  scroll-travel="6"
  background="#050505"
  card-ratio="0.72"
  center-height="70"
  phone-width="46"
  gap="14"
  radius="14"
  edge-size="30"
  curve-shape="2"
  edge-effect="both"
  fade-size="18"
  edge-blur="12"
  blur-start="45"
  side-dim="20"
  side-grayscale="0"
  shine="30"
  autoplay="true"
  direction="left"
  speed="60"
  hover-pause="false"
  drag="true"
  label="Image carousel"
>
  <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop" alt="White vintage road bike against a dark wall">
  <img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop" alt="Black sports car driving at dusk">
  <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format&fit=crop" alt="Soft violet and blue abstract wave">
  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80&auto=format&fit=crop" alt="Group of road cyclists racing">
  <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=900&q=80&auto=format&fit=crop" alt="Silver muscle car in a dim garage">
  <img src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=900&q=80&auto=format&fit=crop" alt="Deep blue and red abstract gradient">
  <img src="https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=900&q=80&auto=format&fit=crop" alt="Yellow supercar parked under trees">
  <img src="https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=900&q=80&auto=format&fit=crop" alt="Empty road curving through a dark forest">
  <img src="https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=900&q=80&auto=format&fit=crop" alt="White hypercar front under city lights">
  <img src="https://images.unsplash.com/photo-1494905998402-395d579af36f?w=900&q=80&auto=format&fit=crop" alt="Black muscle car in warm sunset light">
</curved-lens-marquee>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curved-lens-marquee.min.js"></script>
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

`npm i cycloto` then `import "cycloto/curved-lens-marquee"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curved-lens-marquee.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-ratio` | number | `0.72` | width ÷ height: 0.72 tall poster, 1 square, 1.5 landscape |
| `center-height` | number | `70` | %, height of the middle card compared to the strip |
| `phone-width` | number | `46` | %, width of the middle card on small screens |
| `phone-breakpoint` | number | `810` | px, below this width phone-width is used |
| `gap` | number | `14` | px between cards |
| `radius` | number | `14` | px rounded corners |
| `edge-size` | number | `30` | %, card size at the edges (lower = stronger curve) |
| `curve-shape` | number | `2` | 0.6 – 4: low = pointed lens, high = flat middle |
| `fade-size` | number | `18` | %, how wide the edge fade is (edge-effect fade or both) |
| `edge-blur` | number | `12` | px, blur at the edges (edge-effect blur or both) |
| `blur-start` | number | `45` | %, how far from the middle the blur begins |
| `side-dim` | number | `20` | %, darkens the side cards |
| `side-grayscale` | number | `0` | %, takes the colour out of the side cards |
| `shine` | number | `30` | %, light streak sweeping over the middle card (0 = off) |
| `speed` | number | `60` | px per second for autoplay |
| `scroll-length` | number | `200` | vh, how long the strip stays pinned (sticky only) |
| `scroll-travel` | number | `6` | cards the strip moves while you scroll past it |
| `autoplay` | true / false | `true` |  |
| `sticky` | true / false | `true` | true = pins the strip while the page scrolls through it |
| `hover-pause` | true / false | `false` | true = stops while the mouse is over it |
| `drag` | true / false | `true` | drag with the mouse, swipe on phones |
| `edge-effect` | text | `"both"` | both \| fade \| blur \| none |
| `direction` | text | `"left"` | left \| right |
| `height` | text | `"100vh"` | used when sticky is false: any CSS height, or a number in px |
| `background` | text | `"#050505"` | any CSS colour, or "transparent" |
| `label` | text | `"Image carousel"` | name read out by screen readers |
