# Card Toss

A card stack that stays on screen while you scroll. Your photos and videos sit in a fanned pile. The front card is tossed aside with a light spin, the next one straightens and steps forward, and the pile fans out again behind it. Scroll back up and the cards return. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/framer-card-stack](https://cycloto.com/components/framer-card-stack)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Card Toss by Cycloto · https://cycloto.com -->
<!-- Cards: replace the src="..." links and the alt text. Add or remove lines freely; 5 or 6 cards look best. -->
<!-- A card can be a <video> too. To make a card a link, wrap it: <a href="/my-page"><img ...></a> -->
<!-- data-title is only shown when show-titles="true". Two-word titles look best. -->
<!-- All settings are optional — delete any line to use its default. -->
<style>card-toss:not(:defined){display:block;height:100vh;background:#111113}card-toss:not(:defined) *{display:none}</style>
<card-toss
  card-width="720"
  ratio="1.33"
  phone-ratio="0.8"
  radius="20"
  show="6"
  tilt="4"
  visible="3"
  darken="8"
  border-width="0"
  border-color="rgba(255, 255, 255, 0.35)"
  shadow="45"
  direction="alternate"
  spin="14"
  scroll-per-card="90"
  smoothing="65"
  spring="20"
  show-titles="false"
  background="#111113"
>
  <img src="https://images.unsplash.com/photo-1482192505345-5655af888cc4?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Wooden boathouse on a calm mountain lake" data-title="Still Water">
  <img src="https://images.unsplash.com/photo-1473580044384-7ba9967e16a0?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Rippled sand dunes under a low sun" data-title="Dry Heat">
  <img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Snowy peaks above a sea of clouds at dusk" data-title="Above Cloud">
  <img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Turquoise waves on a pink beach at sunrise" data-title="Low Tide">
  <img src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Path through a sunlit green forest" data-title="Deep Green">
  <img src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1600&h=1200&fit=crop&q=80&auto=format" alt="Dark blue sea under a pale sky" data-title="Open Sea">
</card-toss>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/card-toss.min.js"></script>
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

`npm i cycloto` then `import "cycloto/card-toss"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/card-toss.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-width` | number | `720` | px on a 1440px screen; the cards grow and shrink with the screen |
| `ratio` | number | `1.33` | card shape, width divided by height (1 = square, below 1 = tall) |
| `phone-ratio` | number | `0` | card shape on screens below 810px (0 = same as ratio) |
| `radius` | number | `20` | px rounded corners |
| `show` | number | `6` | %, how much covered cards stick out |
| `tilt` | number | `4` | degrees covered cards lean |
| `visible` | number | `3` | how many covered cards you can see (1 – 5) |
| `darken` | number | `8` | %, how much darker each step back in the pile is |
| `border-width` | number | `1` | px, drawn inside the card (0 = no border) |
| `shadow` | number | `45` | %, strength of the shadow |
| `spin` | number | `14` | degrees a card turns as it is tossed |
| `scroll-per-card` | number | `90` | vh of scrolling for each card |
| `hold` | number | `20` | %, share of each scroll step where the card rests before the toss |
| `smoothing` | number | `65` | %, how softly the cards follow the scroll (0 = locked to the scroll) |
| `spring` | number | `20` | %, bounce of the pile as it steps forward |
| `title-size` | number | `120` | px, largest size of the big titles |
| `title-weight` | number | `600` | font weight of the big titles |
| `direction` | text | `"alternate"` | where cards are tossed: alternate, left or right |
| `background` | text | `"#111113"` |  |
| `border-color` | text | `"rgba(255, 255, 255, 0.35)"` |  |
| `title-color` | text | `"#FFFFFF"` |  |
| `title-font` | text | `"inherit"` | any font family, e.g. Inter |
| `show-titles` | true / false | `false` | big titles beside the pile (above and below it on phones), from data-title |
