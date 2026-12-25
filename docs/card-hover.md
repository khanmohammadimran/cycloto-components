# Card Hover Effects

One card, six hover effects: 3D tilt with a soft shine, a spotlight border that follows the mouse, lift and reveal, flip, layer parallax and a gradient border sweep. Use the built-in card or your own design. Works with a mouse, touch and the keyboard. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/framer-card-hover-effect](https://cycloto.com/components/framer-card-hover-effect)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Card Hover Effects by Cycloto · https://cycloto.com -->
<!-- Pick an effect: tilt, spotlight, lift, flip, parallax or sweep. -->
<!-- Inside each card: an image, a title (h3), a text (p) and a link (a). data-tag = the small label, data-back = shown on the back of a flip card. Leave out what you don't need. -->
<!-- Your own design: put it in one <div data-card>...</div> inside the tag (and <div data-back>...</div> for the back of a flip card). -->
<style>
  card-hover:not(:defined){display:block;aspect-ratio:.78;overflow:hidden}
  card-hover:not(:defined) > *{visibility:hidden}
  .card-hover-demo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:24px;box-sizing:border-box;max-width:1200px;margin:0 auto;padding:64px 16px;font-family:Inter,system-ui,sans-serif}
</style>
<div class="card-hover-demo">
  <card-hover effect="tilt">
    <img src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=900&q=80&auto=format" alt="Pink and blue swirls of paint" loading="lazy">
    <span data-tag>3D</span>
    <h3>3D Tilt + Shine</h3>
    <p>Tilts toward your cursor while a soft light glides across.</p>
    <a href="#">Learn more</a>
  </card-hover>

  <card-hover effect="spotlight" spotlight-color="#7B5CFF">
    <img src="https://images.unsplash.com/photo-1550684376-efcbd6e3f031?w=900&q=80&auto=format" alt="Rough black surface" loading="lazy">
    <span data-tag>Glow</span>
    <h3>Spotlight Border</h3>
    <p>A glow follows your cursor around the edge.</p>
    <a href="#">Learn more</a>
  </card-hover>

  <card-hover effect="lift">
    <img src="https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=900&q=80&auto=format" alt="Soft rainbow gradient" loading="lazy">
    <span data-tag>Reveal</span>
    <h3>Lift + Reveal</h3>
    <p>Rises, zooms the image and reveals the details.</p>
    <a href="#">Learn more</a>
  </card-hover>

  <card-hover effect="flip" flip-trigger="hover">
    <img src="https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=900&q=80&auto=format" alt="Flowing white lines" loading="lazy">
    <span data-tag>Flip</span>
    <h3>Flip</h3>
    <p>Turns over to show a back side. Tap on phones.</p>
    <span data-button>Flip me</span>
    <h3 data-back>The other side</h3>
    <p data-back>Add features, a price or a short story here.</p>
    <a data-back href="#">Get started</a>
  </card-hover>

  <card-hover effect="parallax">
    <img src="https://images.unsplash.com/photo-1604079628040-94301bb21b91?w=900&q=80&auto=format" alt="Orange glow on pale blue" loading="lazy">
    <span data-tag>Depth</span>
    <h3>Layer Parallax</h3>
    <p>Image, tag and text drift at different depths.</p>
    <a href="#">Learn more</a>
  </card-hover>

  <card-hover effect="sweep" sweep-color-1="#2440FF" sweep-color-2="#7B5CFF" sweep-color-3="#00B8FF">
    <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format" alt="Purple and blue waves" loading="lazy">
    <span data-tag>Border</span>
    <h3>Gradient Border Sweep</h3>
    <p>A color gradient races around the edge.</p>
    <a href="#">Learn more</a>
  </card-hover>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/card-hover.min.js"></script>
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

`npm i cycloto` then `import "cycloto/card-hover"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/card-hover.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `speed` | number | `0.45` | seconds an effect takes to play |
| `ratio` | number | `0.78` | card shape, width divided by height (1 = square, below 1 = tall) |
| `radius` | number | `20` | px rounded corners |
| `padding` | number | `16` | px space inside the card |
| `gap` | number | `14` | px between the image and the text |
| `image-radius` | number | `12` | px rounded corners of the image |
| `tilt-angle` | number | `12` | tilt: degrees the card leans |
| `tilt-scale` | number | `1.03` | tilt: how much the card grows (1 = not at all) |
| `shine` | number | `35` | tilt: %, strength of the light |
| `spotlight-size` | number | `360` | spotlight: px, size of the light |
| `spotlight-glow` | number | `28` | spotlight: %, light inside the card |
| `spotlight-border` | number | `2` | spotlight: px, thickness of the lit border |
| `lift-distance` | number | `10` | lift: px the card rises |
| `lift-zoom` | number | `1.08` | lift: how much the image zooms in (1 = not at all) |
| `depth` | number | `28` | parallax: px the layers drift apart |
| `parallax-angle` | number | `7` | parallax: degrees the card leans |
| `sweep-width` | number | `2` | sweep: px, thickness of the moving border |
| `sweep-lap` | number | `2.4` | sweep: seconds for one lap around the card |
| `effect` | text | `"tilt"` | tilt, spotlight, lift, flip, parallax or sweep |
| `flip-direction` | text | `"horizontal"` | flip: horizontal (sideways) or vertical (up and down) |
| `flip-trigger` | text | `"hover"` | flip: hover or click (phones always flip on tap) |
| `background` | text | `"#111113"` |  |
| `border-color` | text | `"rgba(255, 255, 255, 0.10)"` |  |
| `title-color` | text | `"#FFFFFF"` |  |
| `text-color` | text | `"#8F9999"` |  |
| `tag-background` | text | `"rgba(0, 0, 0, 0.55)"` |  |
| `tag-color` | text | `"#FFFFFF"` |  |
| `button-background` | text | `"#FFFFFF"` |  |
| `button-color` | text | `"#000000"` |  |
| `shadow-color` | text | `"rgba(0, 0, 0, 0.35)"` |  |
| `lift-shadow-color` | text | `"rgba(0, 0, 0, 0.55)"` | lift: shadow while the card is raised |
| `spotlight-color` | text | `"#7B5CFF"` | spotlight: color of the light |
| `sweep-color-1` | text | `"#2440FF"` |  |
| `sweep-color-2` | text | `"#7B5CFF"` | also tints the back of the flip card |
| `sweep-color-3` | text | `"#00B8FF"` |  |
| `sweep-glow` | true / false | `true` | sweep: soft glow around the card |
| `link-card` | true / false | `true` | the whole card opens the link inside it (on flip, only the button does) |
| `animate` | true / false | `true` | false = no movement |
