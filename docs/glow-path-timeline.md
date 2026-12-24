# Glow Path Timeline

A vertical timeline that lights up as people scroll. A point of light travels down a curved line. When it reaches a step, the dot switches on, the card slides in and the date rolls to its new number like a counter. Scroll back up and it plays in reverse. Cards on both sides of the line or on one side, and one column on tablets and phones. Light, dark and auto themes, or your own colors. Write the steps as normal HTML, so search engines and screen readers can read them. Visitors who prefer less motion see the finished timeline. No libraries needed.

**Live demo:** [cycloto.com/components/framer-timeline](https://cycloto.com/components/framer-timeline)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Glow Path Timeline by Cycloto · https://cycloto.com -->
<!-- 1. Each <article> is one step. Put its date in <time>: a year, a month or a word. Numbers roll, words fade in. -->
<!-- 2. The image and the link are optional: delete the <img> or <a> line if you don't need it. -->
<!-- 3. Want your own card color? Add card-color="#1B2A6B" to the tag, or card-fill="gradient" as well for a glow that follows the mouse. The text color is picked for you. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  glow-path-timeline{display:block;max-width:1120px;margin:0 auto}
  .timeline-demo{padding:96px 24px;background:#000000;font-family:system-ui,sans-serif;color:#F5F5F7}
  .timeline-demo h2{margin:0 0 96px;font-size:clamp(36px,6vw,64px);font-weight:600;letter-spacing:-0.03em;line-height:1.1;text-align:center}
</style>

<div class="timeline-demo">
  <h2>Ten years of light</h2>
  <glow-path-timeline
    theme="dark"
    line-color="#FF7A45"
    sides="both"
    step-space="280">

    <article>
      <time>2016</time>
      <img src="https://framerusercontent.com/images/ds6A92sm94Yx70vA20mrEve9w.jpg" alt="Round glass table lamp glowing on a dark table">
      <h3>One lamp on a kitchen table</h3>
      <p>It started with a single glass globe, made after work and sold to a neighbor.</p>
    </article>
    <article>
      <time>2018</time>
      <img src="https://framerusercontent.com/images/8NXhPoCIkFk02Nn94pDEYQvZ21k.jpg" alt="Three round pendant lamps hanging at different heights">
      <h3>A workshop of our own</h3>
      <p>We moved into an old boat shed and began making pendants in small batches.</p>
    </article>
    <article>
      <time>2020</time>
      <img src="https://framerusercontent.com/images/UlB8Q7ml5L0wX3yTbnkoIpI7mU.jpg" alt="Large glowing ring lamp above a dark floor">
      <h3>The Ring</h3>
      <p>One continuous circle of light. It is still the lamp people write to us about.</p>
      <a href="#the-ring">See the lamp</a>
    </article>
    <article>
      <time>2023</time>
      <img src="https://framerusercontent.com/images/nTmpSXsnBuoXdMyHADRWfp8s0Q.jpg" alt="Three upright tube lamps of different heights">
      <h3>Made to be repaired</h3>
      <p>Every lamp now opens with one screwdriver, and we keep parts for all of them.</p>
    </article>
    <article>
      <time>2026</time>
      <img src="https://framerusercontent.com/images/uc7DGiLLubVTEATuKz91Foyvds.jpg" alt="Glowing arch between two round lamps">
      <h3>Lighting whole rooms</h3>
      <p>Ten years in, we plan light for homes, cafés and small hotels.</p>
    </article>
  </glow-path-timeline>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/glow-path-timeline.min.js"></script>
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

`npm i cycloto` then `import "cycloto/glow-path-timeline"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/glow-path-timeline.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `step-space` | number | `280` | px space between the steps. More space means more scrolling before the next card. Phones and tablets use 60% of it |
| `light-at` | number | `65` | how far down the screen the light travels, in % of its height |
| `speed` | number | `0.8` | seconds a card takes to slide in |
| `line-width` | number | `2` | px thickness of the line |
| `padding` | number | `28` | px space inside each card |
| `radius` | number | `24` | px rounded corners |
| `date-size` | number | `88` | px size of the dates. Phones and tablets use 48 at most |
| `title-size` | number | `24` | px size of the titles |
| `text-size` | number | `16` | px size of all other text |
| `sides` | text | `"both"` | cards on both sides of the line, or one. Tablets and phones always use one column |
| `line-shape` | text | `"curved"` | curved or straight |
| `line-color` | text | `"#FF7A45"` | the lit line, the dots and the light on the cards |
| `theme` | text | `"dark"` | light, dark or auto (follows the visitor's device) |
| `card-fill` | text | `""` | empty = the theme's own cards, solid = one color, gradient = a glow that follows the mouse |
| `card-color` | text | `""` | for solid and gradient cards. The text color is picked for you, so it stays readable |
| `card-glow-color` | text | `""` | the glow on gradient cards. Empty = the line color |
| `text-color` | text | `""` | colors are optional: empty = the theme's own color |
| `muted-color` | text | `""` | the text under the titles (theme cards only) |
| `date-color` | text | `""` |  |
| `track-color` | text | `""` | the part of the line that is not lit yet |
| `edge-color` | text | `""` | the thin line around theme cards |
| `font-family` | text | `"inherit"` |  |
| `glow` | true / false | `true` | soft glow around the line and the dots |
| `animate` | true / false | `true` |  |
