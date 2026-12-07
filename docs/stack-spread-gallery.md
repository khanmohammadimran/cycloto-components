# Stack Spread Gallery

Image cards grow in one by one on a messy pile, then fan out into a tilted, skewed spread with a springy motion. Click any card to bring it to the front of a neat deck; click again to spread. Works on any website: Webflow, WordPress, Shopify, Squarespace or plain HTML. No libraries needed.

![Demo](media/stack-spread-gallery.gif)

**Live demo:** [cycloto.com/components/stack-spread-gallery](https://cycloto.com/components/stack-spread-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Stack Spread Gallery by Cycloto · https://cycloto.com -->
<!-- Cards pop in one by one into a messy pile, then fan out into a tilted spread. Click a card to bring it to the front; click again to spread. -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely (up to 16). -->
<!-- All settings are optional — delete any line to use its default. -->
<style>stack-spread-gallery:not(:defined){display:block;height:100vh;min-height:200px}stack-spread-gallery:not(:defined) *{display:none}</style>
<stack-spread-gallery
  height="100vh"
  max-width="1400"
  trigger="auto"
  autoplay="false"
  click-to-front="true"
  front-size="1.2"
  front-speed="0.45"
  stack-peek="10"
  hold-spread="2.5"
  hold-stack="0.6"
  card-width="220"
  height-ratio="1.3"
  radius="18"
  spread="115"
  tilt="-45"
  skew="-8"
  perspective="0"
  arc="0"
  on-top="right"
  card-interval="0.14"
  grow-from="0"
  grow-time="0.45"
  pile-messiness="3"
  pile-offset="4"
  pause-before-spread="0.35"
  spread-time="0.9"
  bounce="0.2"
  stagger="0.03"
  auto-fit="true"
  fit-padding="24"
  shadow="true"
  shadow-color="rgba(0,0,0,0.18)"
  shadow-blur="30"
  border="0"
  border-color="rgba(255,255,255,0.6)"
  hover-lift="16"
  hover-scale="1.03"
  hover-speed="0.4"
>
  <img src="https://framerusercontent.com/images/YUcWKN3TAXHhnPd4nBp7vmhidpw.png?scale-down-to=1024" alt="Colorful glass panel architecture">
  <img src="https://framerusercontent.com/images/brYObuPlU2feVRhzqtoh5CnYVgI.png?scale-down-to=1024" alt="Monochrome architecture">
  <img src="https://framerusercontent.com/images/cijqySvnOgJEvTwQEex6vVhCyzc.png?scale-down-to=1024" alt="Tall city building">
  <img src="https://framerusercontent.com/images/ZMcVFJWHwanCQtKAZtQV3ZwMQ.png?scale-down-to=1024" alt="City at twilight">
  <img src="https://framerusercontent.com/images/dnVS0tLuXXm7g0DaniFUmjgKM.png?scale-down-to=1024" alt="Red and white metal facade">
  <img src="https://framerusercontent.com/images/Rm6FnzidM7zzCW8At20wY2SSKQ.png?scale-down-to=1024" alt="Modern architecture">
</stack-spread-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/stack-spread-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/stack-spread-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/stack-spread-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `max-width` | number | `1400` | px, widest the gallery gets (0 = no limit) |
| `front-size` | number | `1.2` | size of the clicked card in front |
| `front-speed` | number | `0.45` | s, how fast a card jumps to the front |
| `stack-peek` | number | `10` | px, how much of each card behind peeks out |
| `hold-spread` | number | `2.5` | s, autoplay: time the spread stays open |
| `hold-stack` | number | `0.6` | s, autoplay: time the pile stays closed |
| `card-width` | number | `220` | px |
| `height-ratio` | number | `1.3` | card height = width x ratio |
| `radius` | number | `18` | px rounded corners |
| `spread` | number | `115` | px between cards when spread |
| `tilt` | number | `-45` | deg, cards turn sideways when spread |
| `skew` | number | `-8` | deg, slant when spread |
| `perspective` | number | `0` | 0 = flat look, e.g. 1200 = real 3D depth |
| `arc` | number | `0` | px, bends the spread into a curve |
| `card-interval` | number | `0.14` | s between each card popping in |
| `grow-from` | number | `0` | starting size of each card (0 = a dot) |
| `grow-time` | number | `0.45` | s, how long each card takes to grow |
| `pile-messiness` | number | `3` | deg of random tilt in the pile |
| `pile-offset` | number | `4` | px of random nudge in the pile |
| `pause-before-spread` | number | `0.35` | s |
| `spread-time` | number | `0.9` | s |
| `bounce` | number | `0.2` | 0 = no bounce, 0.8 = very bouncy |
| `stagger` | number | `0.03` | s delay between cards when spreading |
| `fit-padding` | number | `24` | px kept free around the gallery when it scales down |
| `shadow-blur` | number | `30` | px |
| `border` | number | `0` | px border width |
| `hover-lift` | number | `16` | px a card rises on hover |
| `hover-scale` | number | `1.03` |  |
| `hover-speed` | number | `0.4` | s |
| `autoplay` | true / false | `false` | true = keeps replaying, false = plays once and stays spread |
| `click-to-front` | true / false | `true` |  |
| `auto-fit` | true / false | `true` | scales down to fit smaller screens |
| `shadow` | true / false | `true` |  |
| `height` | text | `"100vh"` | any CSS height, or a number in px |
| `trigger` | text | `"auto"` | auto \| hover \| click \| static |
| `on-top` | text | `"right"` | which side sits on top when spread: right \| left |
| `shadow-color` | text | `"rgba(0,0,0,0.18)"` |  |
| `border-color` | text | `"rgba(255,255,255,0.6)"` |  |
