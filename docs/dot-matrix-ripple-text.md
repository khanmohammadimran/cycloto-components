# Dot Matrix Ripple Text

Big headline text drawn as a grid of tiny dots. Move the mouse over it and the dots are pushed out of the way, opening a hole that follows the cursor. The pushed dots light up in shifting colors and stretch into short streaks, then spring back into place when the cursor moves on. Put your headline inside the tag (each new line in the code is a new line of text). The real words stay on the page for screen readers and search engines. On touch screens the effect follows the finger and can glide on its own. Pauses off screen and respects reduced motion. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed.

**Live demo:** [cycloto.com/components/dot-matrix-ripple-text](https://cycloto.com/components/dot-matrix-ripple-text)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Dot Matrix Ripple Text by Cycloto · https://cycloto.com -->
<!-- Type your headline between the tags. Each new line here is a new line of text. -->
<!-- font-family: use a font your page already loads (bold, heavy fonts look best). -->
<!-- All settings are optional — delete any line to use its default. sizing="fixed" uses font-size and wraps long lines. -->
<style>dot-matrix-ripple-text:not(:defined){display:block;min-height:40vw;color:transparent}</style>
<dot-matrix-ripple-text
  sizing="fit"
  align="center"
  font-family="Anton, Impact, sans-serif"
  font-weight="400"
  line-height="1.1"
  letter-spacing="0.03em"
  dot-color="rgba(255, 255, 255, 0.22)"
  background="#0A0A0A"
  density="22"
  dot-size="55"
  dot-shape="square"
  radius="150"
  hole="70"
  streaks="60"
  color-mode="rainbow"
  colors="#7CFF6B, #2FD4FF, #8A5CFF, #FF4FD8"
  touch="auto"
>
  MOTION IS
  THE MESSAGE.
  EVERY DOT
  REACTS.
</dot-matrix-ripple-text>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/dot-matrix-ripple-text.min.js"></script>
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

`npm i cycloto` then `import "cycloto/dot-matrix-ripple-text"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/dot-matrix-ripple-text.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `font-size` | number | `120` | px text size when sizing is "fixed" (fit mode works it out itself) |
| `font-weight` | number | `700` | font weight of the letters |
| `line-height` | number | `1` | line height as a multiple of the font size |
| `density` | number | `22` | dots per letter height |
| `dot-size` | number | `55` | %, size of each dot inside its grid cell |
| `radius` | number | `150` | px size of the area around the cursor that pushes dots |
| `hole` | number | `70` | %, how far the dots are pushed (the size of the hole) |
| `streaks` | number | `60` | %, how long the colored streaks are while dots move |
| `smoothness` | number | `50` | %, how softly the hole follows the cursor |
| `bounce` | number | `35` | %, how much the dots wobble when they spring back |
| `color-speed` | number | `1` | how fast the colors shift (0 = still) |
| `phone-scale` | number | `60` | %, effect size (and fixed font size) on screens under 810px |
| `sizing` | text | `"fit"` | fit (text fills the width) or fixed (uses font-size and wraps) |
| `align` | text | `"center"` | left, center or right |
| `font-family` | text | `"inherit"` | any font family, e.g. Anton (inherit = the page font) |
| `letter-spacing` | text | `"-0.01em"` |  |
| `dot-color` | text | `"rgba(255, 255, 255, 0.22)"` | color of the resting dots |
| `background` | text | `"transparent"` |  |
| `dot-shape` | text | `"square"` | square or round |
| `color-mode` | text | `"rainbow"` | rainbow or custom |
| `colors` | text | `"#7CFF6B, #2FD4FF, #8A5CFF, #FF4FD8"` | custom colors, comma separated |
| `touch` | text | `"auto"` | auto (glides on its own + finger), finger or off |
| `uppercase` | true / false | `true` | show the text in capitals |
| `line-breaks` | true / false | `false` | fixed mode: also break where the code has a new line |
