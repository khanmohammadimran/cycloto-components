# Curtain Footer

A footer that waits under the page. As visitors reach the end, the page lifts like a curtain and uncovers it, while your name rises letter by letter in type as wide as the screen. It follows the scroll, so scrolling back reverses it. Put it last on the page. The sections above need no changes. Is the footer taller than the screen? Then it scrolls normally, so nothing is cut off. Write the footer as normal HTML, or put your own footer inside data-custom. No libraries needed.

**Live demo:** [cycloto.com/components/framer-footer-reveal](https://cycloto.com/components/framer-footer-reveal)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Curtain Footer by Cycloto · https://cycloto.com -->
<!-- 1. Put it last on the page, across the full width. The section above it lifts and uncovers it. -->
<!-- 2. name is the big name at the bottom. Delete it if you do not want one. -->
<!-- 3. Each <nav> is one column of links (up to 4). data-button makes a link the button. -->
<!-- 4. Have a footer already? Put it inside <div data-custom> … </div> and delete the rest. -->
<!-- All settings are optional: delete any line to use its default. -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@500&display=swap">
<style>
  curtain-footer{font-family:Geist,system-ui,sans-serif}
  .curtain-demo{padding:80px 24px 96px;background:#FFFFFF;font-family:system-ui,sans-serif;color:#1D1D1F}
  .curtain-demo h2{max-width:1200px;margin:0 auto 32px;font-size:clamp(32px,5vw,56px);font-weight:600;letter-spacing:-0.03em;line-height:1.1}
  .curtain-demo img{display:block;width:100%;max-width:1200px;height:min(70vh,640px);margin:0 auto;object-fit:cover;border-radius:24px}
</style>

<section class="curtain-demo">
  <h2>Tables made to outlast the house.</h2>
  <img src="https://images.unsplash.com/photo-1771596378772-858323ca698f?w=1800&q=80&auto=format&fit=crop" alt="Wooden table and chairs in low sunlight">
</section>

<curtain-footer
  name="Northfold"
  background="#020504"
  text-color="#FFFFFF"
  muted-color="#A1A1A8"
  page-color="#FFFFFF"
  edge-radius="32">

  <h2>Have a room in mind?</h2>
  <a data-button href="#contact">Send us the measurements</a>
  <nav>
    <h3>Furniture</h3>
    <a href="#tables">Tables</a>
    <a href="#chairs">Chairs</a>
    <a href="#shelves">Shelves</a>
    <a href="#repairs">Repairs</a>
  </nav>
  <nav>
    <h3>Workshop</h3>
    <a href="#about">About</a>
    <a href="#wood">Our wood</a>
    <a href="#visit">Visit us</a>
  </nav>
  <div data-social>
    <a href="#instagram">Instagram</a>
    <a href="#pinterest">Pinterest</a>
    <a href="#youtube">YouTube</a>
  </div>
  <small>© 2026 Northfold</small>
</curtain-footer>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curtain-footer.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curtain-footer.min.js"></script>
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

`npm i cycloto` then `import "cycloto/curtain-footer"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/curtain-footer.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `edge-radius` | number | `32` | px rounded corners on the edge of the page above. 0 = straight |
| `padding` | number | `40` | px space around the footer (smaller on phones) |
| `title-size` | number | `56` | px size of the short text (smaller on phones) |
| `text-size` | number | `16` | px size of all other text |
| `text-weight` | number | `500` | font weight of the links and small text |
| `name-weight` | number | `500` | font weight of the big name |
| `name` | text | `""` | the big name. Empty = no big name |
| `theme` | text | `"dark"` | dark, light or auto (follows the visitor's device) |
| `page-color` | text | `"#FFFFFF"` | colour of the section above, for the rounded edge |
| `background` | text | `""` | colours are optional: empty = the theme's own colour |
| `text-color` | text | `""` |  |
| `muted-color` | text | `""` | column titles and the bottom line |
| `button-text-color` | text | `""` | empty = the background colour |
| `name-color` | text | `""` | empty = the text colour |
| `font-family` | text | `"inherit"` |  |
| `reveal` | true / false | `true` | false = the footer scrolls like a normal section |
| `letters` | true / false | `true` | the letters of the name rise while you scroll |
