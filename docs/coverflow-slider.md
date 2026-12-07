# 3D Coverflow Slider

A row of image cards you scroll through like flipping records: the card in the middle faces you, the cards on each side turn away in 3D, fade to grey and sink into the dark. Scrolls natively (trackpad, touch swipe, mouse drag) and snaps each card into the centre. Optional mirror reflection, captions, arrows, dots and autoplay. Works on any website: Webflow, WordPress, Shopify, Squarespace, Wix or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components](https://cycloto.com/components)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- 3D Coverflow Slider by Cycloto · https://cycloto.com -->
<!-- Scroll through image cards: the middle one faces you, the side ones turn away in 3D and fade to grey. -->
<!-- Images: replace src="..." (link), alt="..." (description), data-title="..." (caption) and data-link="..." (optional page to open). Add or remove <img> lines freely. -->
<!-- All settings are optional — delete any line to use its default. -->
<style>coverflow-slider:not(:defined){display:block;height:640px;min-height:240px;background:#0F1013}coverflow-slider:not(:defined) *{display:none}</style>
<coverflow-slider
  height="640"
  background="#0F1013"
  card-width="420"
  card-ratio="0.8"
  max-card-height="74"
  radius="16"
  tilt="58"
  depth="240"
  side-spacing="34"
  center-gap="36"
  side-shade="55"
  side-grey="80"
  side-fade="10"
  reflection="true"
  captions="true"
  arrows="true"
  dots="true"
  start-image="0"
  autoplay="false"
  pause="3"
  slide-time="0.75"
  hover-pause="true"
  drag="true"
  phone-breakpoint="810"
  ui-color="#FFFFFF"
  label="Image cover flow"
>
  <img src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=900&q=80&auto=format&fit=crop" alt="Pink and teal liquid paint swirl" data-title="Liquid Colour" data-link="">
  <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop" alt="White vintage road bike against a dark wall" data-title="Vintage Road Bike" data-link="">
  <img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop" alt="Black sports car driving at dusk" data-title="Night Drive" data-link="">
  <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format&fit=crop" alt="Soft violet and blue abstract wave" data-title="Violet Wave" data-link="">
  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80&auto=format&fit=crop" alt="Group of road cyclists racing" data-title="The Peloton" data-link="">
  <img src="https://images.unsplash.com/photo-1494905998402-395d579af36f?w=900&q=80&auto=format&fit=crop" alt="Black muscle car in warm sunset light" data-title="Golden Hour" data-link="">
</coverflow-slider>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/coverflow-slider.min.js"></script>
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

`npm i cycloto` then `import "cycloto/coverflow-slider"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/coverflow-slider.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-width` | number | `420` | px, widest a card can be |
| `card-ratio` | number | `0.8` | width ÷ height: 0.8 portrait, 1 square, 1.5 landscape |
| `max-card-height` | number | `74` | %, tallest a card can be compared to the slider height |
| `radius` | number | `16` | px rounded corners |
| `tilt` | number | `58` | degrees the side cards turn away |
| `depth` | number | `240` | px how far the side cards sink back |
| `side-spacing` | number | `34` | %, distance between side cards (of the card width) |
| `center-gap` | number | `36` | px space between the middle card and its neighbours |
| `side-shade` | number | `55` | %, how much darker the side cards get |
| `side-grey` | number | `80` | %, how grey the side cards get (0 = full colour) |
| `side-fade` | number | `10` | %, fades the far left and right into the background |
| `start-image` | number | `0` | which image starts in the middle (0 = the middle one) |
| `pause` | number | `3` | s, how long each image stays in the middle (autoplay) |
| `slide-time` | number | `0.75` | s, how long a slide takes |
| `phone-breakpoint` | number | `810` | px, below this width the cards get smaller |
| `reflection` | true / false | `true` | soft mirror image under the cards |
| `captions` | true / false | `true` | title under the middle card (from data-title) |
| `arrows` | true / false | `true` |  |
| `dots` | true / false | `true` |  |
| `autoplay` | true / false | `false` |  |
| `hover-pause` | true / false | `true` | autoplay stops while the mouse is over it |
| `drag` | true / false | `true` | drag with the mouse (touch and trackpad always work) |
| `height` | text | `"640"` | any CSS height (e.g. 100vh), or a number in px |
| `background` | text | `"#0F1013"` | any CSS colour, or "transparent" |
| `ui-color` | text | `"#FFFFFF"` | arrows, dots, captions and focus ring |
| `label` | text | `"Image cover flow"` | name read out by screen readers |
