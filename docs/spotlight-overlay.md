# Spotlight Overlay

A cursor spotlight for any section. The section is covered in shade and a soft light follows the mouse, so visitors discover what is underneath. Wrap your section in the tag, or place the empty tag inside a section and it covers that section. Text, images, buttons and links stay normal page content and stay clickable. Size, soft edge, blur in the dark, brightness, colour tint and a custom cursor are all settings. On phones the light moves by itself and follows a finger. Works on any website: Webflow, WordPress, Shopify, Squarespace or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/framer-spotlight-effect](https://cycloto.com/components/framer-spotlight-effect)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Spotlight Overlay by Cycloto · https://cycloto.com -->
<!-- Put your own section inside the tag: text, images, buttons and links all stay clickable. -->
<!-- Already have a section on your page? Paste only <spotlight-overlay cover=".your-section"></spotlight-overlay> and the script. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  .spot-hero{display:grid;place-items:center;box-sizing:border-box;min-height:min(100vh,860px);padding:96px 24px;background:#111 url("https://framerusercontent.com/images/m1fqbKkmeMCUTqhlgIdGJPSv7w.jpg?scale-down-to=2048") center/cover;color:#FFFFFF;text-align:center;font-family:Inter,system-ui,sans-serif}
  .spot-hero h2{max-width:14ch;margin:0 auto 20px;font-size:clamp(40px,7vw,88px);font-weight:600;letter-spacing:-0.04em;line-height:1.02}
  .spot-hero p{max-width:44ch;margin:0 auto 32px;font-size:18px;line-height:1.5}
  .spot-hero a{display:inline-block;padding:14px 26px;border-radius:12px;background:#FFFFFF;color:#111111;font-size:16px;font-weight:500;text-decoration:none}
</style>

<spotlight-overlay
  size="220"
  fade="90"
  smoothness="60"
  on-leave="center"
  shade-color="rgba(6, 6, 6, 0.86)"
  cursor="crosshair"
  touch="auto">

  <section class="spot-hero">
    <div>
      <h2>Ride past the last road</h2>
      <p>Bikepacking trips through quiet valleys and open desert. Follow the light and see where it leads.</p>
      <a href="#">Plan a ride</a>
    </div>
  </section>
</spotlight-overlay>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/spotlight-overlay.min.js"></script>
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

`npm i cycloto` then `import "cycloto/spotlight-overlay"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/spotlight-overlay.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `size` | number | `220` | px radius of the light |
| `spread` | number | `30` | % of the light that is fully clear |
| `fade` | number | `90` | % length of the soft edge (0 = hard edge) |
| `intensity` | number | `100` | % how clear the middle of the light is |
| `smoothness` | number | `60` | 0 = sticks to the cursor, 100 = follows lazily |
| `phone-size` | number | `70` | % size of the light when the section is narrow |
| `blur` | number | `0` | px blur outside the light |
| `boost` | number | `15` | % brighter inside the light, in the section's own colours |
| `tint-amount` | number | `0` | % of the tint colour (0 = none) |
| `glow-size` | number | `110` | % size of the brighter area |
| `cursor-size` | number | `28` | px |
| `cursor-on-links` | number | `150` | % size of the cursor over links and buttons |
| `layer` | number | `5` | stacking order (z-index) of the shade above the section |
| `cover` | text | `""` | only for an empty tag: a CSS selector of the section to cover, e.g. ".hero". Empty = the section around the tag |
| `on-leave` | text | `"center"` | when the mouse leaves: center, stay, open (show the whole section) or close (all dark) |
| `shade-color` | text | `"rgba(6, 6, 6, 0.86)"` | use transparency to let some content show in the dark |
| `tint-color` | text | `"#FFE6C7"` | used when tint-amount is above 0 |
| `cursor` | text | `"crosshair"` | crosshair, ring, dot, image or off |
| `cursor-image` | text | `""` | image link for cursor="image" |
| `cursor-color` | text | `"#FFFFFF"` |  |
| `touch` | text | `"auto"` | phones: auto (moves by itself and follows a finger), finger or off (no shade) |
| `cursor-outline` | true / false | `true` | thin dark edge so the cursor shows on light and dark areas |
