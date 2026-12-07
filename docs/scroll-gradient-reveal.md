# Scroll Gradient Reveal

A scroll-driven "rising hill" gradient. The section starts as one calm solid colour. As you scroll, a soft hill of colour rises from the bottom of the screen: its edge is a smooth blurred band of your gradient colours and its inside is the "after" colour. One scroll-wheel click shows a faint glow; keep scrolling and the hill grows until it fills the screen. The screen stays pinned (sticky) while this happens. Optional text before and after the reveal. Works on any website: Webflow, WordPress, Shopify, Squarespace or plain HTML. No libraries needed.

![Demo](media/scroll-gradient-reveal.gif)

**Live demo:** [cycloto.com/components/scroll-gradient-reveal](https://cycloto.com/components/scroll-gradient-reveal)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Scroll Gradient Reveal by Cycloto · https://cycloto.com -->
<!-- Colours: change before-color, gradient (up to 6, comma separated) and after-color. -->
<!-- Text: set show-before-text / show-after-text to "false" to hide it. -->
<!-- All settings are optional — delete any line to use its default. -->
<style>scroll-gradient-reveal:not(:defined){display:block;height:300vh;background:#F7F3F0}</style>
<scroll-gradient-reveal
  before-color="#F7F3F0"
  gradient="#F1E3DC, #D9A48C, #B0603F, #5E2A1B"
  after-color="#120A07"
  scroll-length="3"
  show-before-text="true"
  before-text="Scroll to"
  before-text-2="reveal the glow"
  before-text-color="#1A0F0B"
  before-text-color-2="rgba(26, 15, 11, 0.45)"
  before-position="center"
  show-after-text="true"
  after-text="For more"
  after-text-2="cycloto.com"
  after-text-color="#F3F5F9"
  after-text-color-2="rgba(243, 245, 249, 0.5)"
  after-position="center"
  font-family="Inter, system-ui, sans-serif"
  font-size="56"
  font-weight="600"
></scroll-gradient-reveal>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-gradient-reveal.min.js"></script>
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

`npm i cycloto` then `import "cycloto/scroll-gradient-reveal"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/scroll-gradient-reveal.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `scroll-length` | number | `3` | how many screens of scrolling the reveal lasts |
| `wave-height` | number | `0.6` | hill height (0 = flat, 1.5 = very tall) |
| `wave-width` | number | `0.25` | hill width (0.05 = narrow spike, 1 = wide dome) |
| `wave-position` | number | `0.5` | 0 = left edge, 0.5 = middle, 1 = right edge |
| `softness` | number | `0.38` | how wide the coloured edge is (0.05 – 1) |
| `grain` | number | `4` | film grain, also hides colour banding (0 – 20) |
| `smoothness` | number | `0.12` | how gently it follows your scrolling (0 – 0.95) |
| `font-size` | number | `56` | px, screens 1200px wide or more |
| `tablet-font-size` | number | `48` | px, 810px – 1199px |
| `phone-font-size` | number | `34` | px, below 810px |
| `font-weight` | number | `600` |  |
| `before-color` | text | `"#F7F3F0"` |  |
| `gradient` | text | `"#F1E3DC, #D9A48C, #B0603F, #5E2A1B"` | up to 6, comma separated |
| `after-color` | text | `"#120A07"` |  |
| `show-before-text` | text | `"true"` |  |
| `before-text` | text | `"Scroll to"` |  |
| `before-text-2` | text | `"reveal the glow"` |  |
| `before-text-color` | text | `"#1A0F0B"` |  |
| `before-text-color-2` | text | `"rgba(26, 15, 11, 0.45)"` |  |
| `before-position` | text | `"center"` |  |
| `show-after-text` | text | `"true"` |  |
| `after-text` | text | `"For more"` |  |
| `after-text-2` | text | `"cycloto.com"` |  |
| `after-text-color` | text | `"#F3F5F9"` |  |
| `after-text-color-2` | text | `"rgba(243, 245, 249, 0.5)"` |  |
| `after-position` | text | `"center"` |  |
| `font-family` | text | `"Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"` |  |
| `letter-spacing` | text | `"-0.06em"` |  |
| `line-height` | text | `"1.05"` |  |
