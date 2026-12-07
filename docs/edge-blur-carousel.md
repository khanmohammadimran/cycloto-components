# Edge Blur Carousel

An endless row of image cards that slides on its own. The card in the middle stays sharp; near the left and right edges the pictures melt like liquid: they flare taller, smear outward, blur and split into rainbow streaks. Drawn with WebGL, with a simple blurred row as a fallback. Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/edge-blur-carousel](https://cycloto.com/components/edge-blur-carousel)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Edge Blur Carousel by Cycloto · https://cycloto.com -->
<!-- An endless sliding row of images. The middle one is sharp; near the edges the pictures melt like liquid with blur and rainbow streaks. -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely (up to 30). -->
<!-- All settings are optional — delete any line to use its default. -->
<style>edge-blur-carousel:not(:defined){display:block;height:100vh;min-height:200px;background:#0F1013}edge-blur-carousel:not(:defined) *{display:none}</style>
<edge-blur-carousel
  height="100vh"
  background="#0F1013"
  images-shown="3"
  phone-images-shown="1.4"
  phone-breakpoint="810"
  gap="48"
  card-ratio="0.78"
  max-card-height="74"
  radius="18"
  edge-blur="18"
  edge-stretch="60"
  liquid-smear="85"
  rainbow-edge="57"
  liquid-motion="25"
  side-fade="0"
  reflection="false"
  autoplay="true"
  pause="2.2"
  slide-time="1.1"
  direction="left"
  hover-pause="false"
  drag="true"
  arrows="false"
  dots="false"
  ui-color="#FFFFFF"
  label="Image carousel"
>
  <img src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=900&q=80&auto=format&fit=crop" alt="Pink and teal liquid paint swirl">
  <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop" alt="White vintage road bike against a dark wall">
  <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format&fit=crop" alt="Soft violet and blue abstract wave">
  <img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop" alt="Black sports car driving at dusk">
  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80&auto=format&fit=crop" alt="Group of road cyclists racing">
  <img src="https://images.unsplash.com/photo-1494905998402-395d579af36f?w=900&q=80&auto=format&fit=crop" alt="Black muscle car in warm sunset light">
</edge-blur-carousel>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/edge-blur-carousel.min.js"></script>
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

`npm i cycloto` then `import "cycloto/edge-blur-carousel"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/edge-blur-carousel.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `images-shown` | number | `3` | how many images fit across the width |
| `phone-images-shown` | number | `1.4` | the same, on small screens |
| `phone-breakpoint` | number | `810` | px, below this width the phone settings are used |
| `gap` | number | `48` | px between images (half of this on small screens) |
| `card-ratio` | number | `0.78` | width ÷ height: 0.78 portrait, 1 square, 1.5 landscape |
| `max-card-height` | number | `74` | %, tallest a card can be compared to the carousel height |
| `radius` | number | `18` | px rounded corners |
| `edge-blur` | number | `18` | px blur near the edges |
| `edge-stretch` | number | `60` | %, how much edge images flare taller |
| `liquid-smear` | number | `85` | %, how far edge images melt outward |
| `rainbow-edge` | number | `57` | %, colour split in the smear |
| `liquid-motion` | number | `25` | %, gentle ripple in the melted edges (0 = still) |
| `side-fade` | number | `0` | %, fades the far left and right into the background |
| `pause` | number | `2.2` | s, how long each image stays in the middle |
| `slide-time` | number | `1.1` | s, how long each slide takes |
| `autoplay` | true / false | `true` |  |
| `hover-pause` | true / false | `false` | true = stops while the mouse is over it |
| `drag` | true / false | `true` | drag with the mouse, swipe on phones |
| `arrows` | true / false | `false` |  |
| `dots` | true / false | `false` |  |
| `reflection` | true / false | `false` | soft mirror image under the cards |
| `height` | text | `"100vh"` | any CSS height, or a number in px |
| `direction` | text | `"left"` | left \| right |
| `ui-color` | text | `"#FFFFFF"` | arrows, dots and focus ring |
| `background` | text | `"#0F1013"` | any CSS colour, or "transparent" |
| `label` | text | `"Image carousel"` | name read out by screen readers |
