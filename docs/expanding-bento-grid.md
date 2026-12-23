# Expanding Bento Grid

A bento grid whose tiles open. Click a tile and it grows to fill the grid and shows more: text, and a button if you want one. The other tiles slide out of the way and glide back when you close it. Choose a size for each tile (small, wide, tall or large) and the grid fits them together without gaps on every screen. Tiles can hold an image, a video or a plain color. Write the tiles as normal HTML. No libraries needed. Keyboard: Tab and Enter open a tile, Escape closes it. Events: "bento-open" and "bento-close" (detail: index, title).

**Live demo:** [cycloto.com/components/framer-bento-grid](https://cycloto.com/components/framer-bento-grid)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Expanding Bento Grid by Cycloto · https://cycloto.com -->
<!-- 1. Each <article> is one tile (3 to 8 look best). data-size is small, wide, tall or large. The grid fits them together without gaps. -->
<!-- 2. The heading and first <p> show on the closed tile. Everything inside data-details shows when it opens. -->
<!-- 3. An <a> becomes the button in the open tile. No data-details? Then the whole tile is the link. -->
<!-- 4. Use an <img>, a <video>, or only data-color for a plain tile. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  expanding-bento-grid{display:block;max-width:1200px;margin:0 auto}
  .bento-demo{padding:80px 24px;background:#FFFFFF;font-family:system-ui,sans-serif;color:#1D1D1F}
  .bento-demo h2{max-width:1200px;margin:0 auto 32px;font-size:clamp(32px,5vw,48px);font-weight:600;letter-spacing:-0.03em;line-height:1.1}
</style>

<div class="bento-demo">
  <h2>A cabin by the lake</h2>
  <expanding-bento-grid
    row-height="240"
    gap="12"
    radius="24"
    theme="light">

    <article data-size="large">
      <img src="https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?w=1600&q=80&auto=format&fit=crop" alt="Log cabin between tall pine trees">
      <h3>The cabin</h3>
      <p>Two rooms, one stove, no neighbors.</p>
      <div data-details>
        <p>Built from local pine in 1962 and restored by hand. There is a double bed, a sofa bed, and a kitchen with everything you need for a slow weekend.</p>
        <p>Sleeps four.</p>
      </div>
      <a href="#book">Check dates</a>
    </article>
    <article data-size="wide">
      <img src="https://images.unsplash.com/photo-1439853949127-fa647821eba0?w=1600&q=80&auto=format&fit=crop" alt="Turquoise lake with mountains behind it" data-position="50% 70%">
      <h3>The lake</h3>
      <p>Three minutes on foot.</p>
      <div data-details>
        <p>The path starts behind the cabin and ends at a small wooden jetty. The water is cold until July and perfect after that.</p>
        <p>A rowing boat and two life vests are included.</p>
      </div>
    </article>
    <article data-size="tall">
      <img src="https://images.unsplash.com/photo-1612366753600-df819204bc65?w=1200&q=80&auto=format&fit=crop" alt="Clay pot on a burning wood stove">
      <h3>The stove</h3>
      <p>Heat and dinner.</p>
      <div data-details>
        <p>It warms both rooms in half an hour and cooks a stew in three. We leave the first fire ready, so you only need a match.</p>
      </div>
    </article>
    <article data-size="small" data-color="#C9DCCB">
      <h3>Check-in from 15:00</h3>
      <p>A key box by the door.</p>
      <div data-details>
        <p>You get the code by message on the morning you arrive. Come as late as you like, the porch light stays on.</p>
        <p>Check-out is at 11:00.</p>
      </div>
    </article>
    <article data-size="small">
      <img src="https://images.unsplash.com/photo-1600181718409-9fe89f2a6fce?w=1200&q=80&auto=format&fit=crop" alt="Cup of coffee on a window sill" data-position="50% 75%">
      <h3>Slow mornings</h3>
      <p>Coffee is on us.</p>
      <div data-details>
        <p>Beans from the roaster in the village, a hand grinder and a good window to sit at.</p>
      </div>
    </article>
    <article data-size="small">
      <img src="https://images.unsplash.com/photo-1592751854100-135b9021364c?w=1200&q=80&auto=format&fit=crop" alt="Stack of split firewood">
      <h3>Firewood</h3>
      <p>As much as you need.</p>
      <div data-details>
        <p>Dry birch, stacked under the roof next to the door. Take what you need, there is always more.</p>
      </div>
    </article>
    <article data-size="wide">
      <img src="https://images.unsplash.com/photo-1506452305024-9d3f02d1c9b5?w=1600&q=80&auto=format&fit=crop" alt="Pine forest in the fog">
      <h3>The trails</h3>
      <p>Four walks from the door.</p>
      <div data-details>
        <p>From a half-hour loop along the shore to a full day over the ridge. All four are marked, and the map hangs next to the door.</p>
      </div>
    </article>
    <article data-size="small" data-color="#1F3A2E">
      <h3>Book your stay</h3>
      <p>Open all year.</p>
      <a href="#book">Book</a>
    </article>
  </expanding-bento-grid>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/expanding-bento-grid.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/expanding-bento-grid.min.js"></script>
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

`npm i cycloto` then `import "cycloto/expanding-bento-grid"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/expanding-bento-grid.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `row-height` | number | `240` | px height of one row on computers and tablets |
| `phone-row-height` | number | `176` | px height of one row on phones |
| `phone-columns` | number | `2` | columns on phones: 2 or 1 |
| `gap` | number | `12` | px space between the tiles |
| `radius` | number | `24` | px rounded corners |
| `padding` | number | `24` | px space around the text in a tile |
| `title-size` | number | `20` | px size of the titles (larger on large tiles) |
| `text-size` | number | `16` | px size of all other text |
| `speed` | number | `0.6` | seconds a tile takes to open |
| `heading-level` | number | `3` | heading level of the titles for screen readers |
| `theme` | text | `"light"` | light, dark or auto (follows the visitor's device) |
| `tile-color` | text | `""` | colours are optional: empty = the theme's own colour |
| `text-color` | text | `""` |  |
| `muted-color` | text | `""` | the longer text in an open tile |
| `close-label` | text | `"Close"` | read aloud by screen readers |
| `font-family` | text | `"inherit"` |  |
| `zoom` | true / false | `true` | images zoom slightly under the mouse |
| `animate` | true / false | `true` |  |
