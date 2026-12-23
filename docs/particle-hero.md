# Particle Hero

An animated hero section where your image, photo or logo is drawn with thousands of glowing dots. On load the dots fly in and assemble the picture, the mouse (or a finger) pushes them aside and they drift back, a click sends out a shock wave, and scrolling down breaks the picture into dust. The dots spread freely past the edges of the hero and fade out softly, so no box shows. Your headline, text and buttons sit beside it (or on top of it) as normal HTML, so search engines read them. Can also remove a plain photo background, so only the subject turns into dots. Works on any website. No libraries needed. Put one <img> inside the tag (the picture to draw) and your headline, text and buttons after it. The image must allow cross-origin use (Unsplash, jsDelivr, Framer and most CDNs do); if not, the plain image is shown instead. Accessibility: the dots are decorative (aria-hidden); the image's alt text stays on the page. With "Reduce motion" turned on the picture is drawn still, without the intro, mouse or scroll effects. It pauses off screen and while the tab is in the background.

**Live demo:** [cycloto.com/components/framer-hero-section](https://cycloto.com/components/framer-hero-section)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Particle Hero by Cycloto · https://cycloto.com -->
<!-- Picture: the <img> is drawn as thousands of dots. Use a photo, product shot or a transparent PNG logo. -->
<!-- Text: everything after the <img> is your hero text. Change the words, links and styles below. -->
<!-- Settings are optional — delete any line to use its default. Layouts: split · center. Intros: scatter · rise · explode · none. Hover: repel · swirl · none. -->
<style>
  particle-hero:not(:defined){visibility:hidden}
  particle-hero{color:#F2F2F2;font-family:Inter,system-ui,sans-serif}
  particle-hero .ph-eyebrow{display:inline-block;margin:0 0 20px;padding:6px 12px;border:1px solid rgba(255,255,255,.16);border-radius:99px;font-size:13px;color:#b9bec8}
  particle-hero h1{margin:0 0 20px;font-size:clamp(40px,6vw,84px);line-height:1;letter-spacing:-.035em;font-weight:600}
  particle-hero p{margin:0 0 32px;max-width:460px;font-size:18px;line-height:1.55;color:#9aa0aa}
  particle-hero .ph-buttons{display:flex;gap:12px;flex-wrap:wrap}
  particle-hero[layout="center"] .ph-buttons{justify-content:center}
  particle-hero a{display:inline-block;padding:14px 22px;border-radius:12px;font-size:15px;font-weight:500;text-decoration:none;transition:transform .2s,background .2s}
  particle-hero a:hover{transform:translateY(-2px)}
  particle-hero .ph-main{background:#F2F2F2;color:#0A0A0A}
  particle-hero .ph-ghost{color:#F2F2F2;border:1px solid rgba(255,255,255,.2)}
  particle-hero .ph-ghost:hover{background:rgba(255,255,255,.08)}
</style>
<particle-hero
  layout="split"
  intro="scatter"
  hover="repel"
  color-mode="image"
  particles="14000"
  dot-size="80"
  edge-fade="25"
  remove-background="false"
  tolerance="18"
  accent="#4F7CFF"
  background="#0A0A0A"
  height="100"
>
  <img src="https://cdn.jsdelivr.net/gh/khanmohammadimran/cycloto-components@main/21st/images/sunflower.webp" alt="A sunflower against a blue sky">
  <span class="ph-eyebrow">Design studio · Since 2019</span>
  <h1>We design brands that move people.</h1>
  <p>Websites, identities and motion for founders who want to be remembered. Move your mouse over the picture.</p>
  <div class="ph-buttons">
    <a class="ph-main" href="#">Start a project</a>
    <a class="ph-ghost" href="#">See our work</a>
  </div>
</particle-hero>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/particle-hero.min.js"></script>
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

`npm i cycloto` then `import "cycloto/particle-hero"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/particle-hero.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `particles` | number | `14000` | how many dots on a computer (phones use about half) |
| `dot-size` | number | `80` | %, dot size compared to the space between dots (20–200) |
| `image-scale` | number | `100` | %, size of the picture inside its area (20–150) |
| `brightness` | number | `125` | %, brightness of the dots (50–250) |
| `edge-fade` | number | `25` | %, soft fade at the picture's edges so no hard box shows (0–60) |
| `tolerance` | number | `18` | %, remove-background: how close to the corner colour a pixel must be to go (1–60) |
| `radius` | number | `120` | px, how far the mouse reaches |
| `force` | number | `100` | %, how hard the mouse pushes (0–300) |
| `return-speed` | number | `100` | %, how fast dots spring back home (20–300) |
| `drift` | number | `0.4` | px, gentle floating of every dot at rest (0 = still) |
| `intro-duration` | number | `2.2` | seconds the dots take to assemble on load |
| `text-delay` | number | `0.5` | seconds before the text fades in |
| `height` | number | `100` | vh, height of the hero (it never gets shorter than its text) |
| `layout` | text | `"split"` | "split" = text left, picture right · "center" = picture behind centred text |
| `intro` | text | `"scatter"` | "scatter", "rise", "explode" or "none" |
| `hover` | text | `"repel"` | "repel", "swirl" or "none" |
| `color-mode` | text | `"image"` | "image" = the picture's own colours · "solid" · "gradient" |
| `color` | text | `"#ffffff"` | dot colour for "solid", first colour for "gradient" |
| `color-2` | text | `"#4F7CFF"` | second colour for "gradient" |
| `accent` | text | `"#4F7CFF"` | colour dots light up with near the mouse |
| `background` | text | `"transparent"` | hero background (any CSS colour or gradient) |
| `scrim` | text | `"rgba(0, 0, 0, 0.72)"` | layout="center": soft shade behind the text so it stays readable ("none" to turn off) |
| `remove-background` | true / false | `false` | true = skip pixels that match the picture's corner colour (plain backdrops) |
| `size-by-brightness` | true / false | `true` | true = brighter parts get bigger dots, like a halftone print |
| `glow` | true / false | `true` | true = dots add up into a glow (best on dark backgrounds) |
| `click-burst` | true / false | `true` | true = a click or tap sends a shock wave through the dots |
| `scroll-dissolve` | true / false | `true` | true = the picture breaks into dust as you scroll past |
