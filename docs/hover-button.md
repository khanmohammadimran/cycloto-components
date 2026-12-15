# Hover Button

A button pack with 6 hover effects in one component. Pick one with the "effect" setting: roll the label rolls up and the same text rolls in from below fill a colour fills the button outward from where the mouse enters magnetic the button gently follows the mouse arrow an arrow slides out and a new one slides in spotlight a light on the edge follows the mouse wave the letters jump up one after another The arrow can slide, or tilt between 0° and -45° ("arrow-motion"). Works with mouse, touch (a tap plays the effect) and keyboard focus. Fits small screens: give it a width (e.g. width:100%) to stretch it; text that doesn't fit ends in "…". Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Accessibility: screen readers hear the label once. With "Reduce motion" turned on, effects only change colour (no movement).

**Live demo:** [cycloto.com/components/button-hover-effects](https://cycloto.com/components/button-hover-effects)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Hover Button by Cycloto · https://cycloto.com -->
<!-- Pick an effect: roll, fill, magnetic, arrow, spotlight or wave. -->
<!-- Set link to a web address (empty = a plain button). All settings are optional: delete any line to use its default. -->
<style>
  hover-button:not(:defined){display:inline-block;height:48px}
  .hover-button-demo{display:flex;flex-wrap:wrap;justify-content:center;gap:24px;padding:64px 24px;background:#000}
</style>
<div class="hover-button-demo">
  <hover-button effect="roll" text="Get the template" link="#"></hover-button>

  <hover-button effect="fill" text="Start a project" link="#"
    background="#111113" text-color="#FFFFFF"
    hover-background="#FFFFFF" hover-text-color="#000000"
    border-width="1" border-color="rgba(255, 255, 255, 0.12)"></hover-button>

  <hover-button effect="magnetic" text="Book a call" link="#" strength="0.3"></hover-button>

  <hover-button effect="arrow" text="Explore work" link="#" accent-color="#000000"></hover-button>

  <hover-button effect="spotlight" text="Contact us" link="#"
    background="#111113" text-color="#FFFFFF"
    accent-color="#FFFFFF" border-color="rgba(255, 255, 255, 0.12)"></hover-button>

  <hover-button effect="wave" text="Download free" link="#"></hover-button>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/hover-button.min.js"></script>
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

`npm i cycloto` then `import "cycloto/hover-button"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/hover-button.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `font-size` | number | `15` | px |
| `font-weight` | number | `500` |  |
| `height` | number | `48` | px |
| `padding` | number | `26` | px space left and right of the label |
| `radius` | number | `999` | px rounded corners (999 = pill) |
| `border-width` | number | `0` | px outline (0 = none; spotlight always shows one) |
| `duration` | number | `450` | ms speed of the effect |
| `strength` | number | `0.3` | magnetic: how far it follows the mouse (0 – 1) |
| `effect` | text | `"roll"` | roll, fill, magnetic, arrow, spotlight or wave |
| `text` | text | `"Get started"` | the button label |
| `link` | text | `""` | web address; empty = a plain button |
| `background` | text | `"#FFFFFF"` |  |
| `text-color` | text | `"#000000"` |  |
| `hover-background` | text | `""` | empty = same as background (fill: the fill colour, default = text colour) |
| `hover-text-color` | text | `""` | empty = same as text colour (fill: default = background) |
| `accent-color` | text | `""` | arrow circle and spotlight light; empty = text colour |
| `border-color` | text | `"rgba(0, 0, 0, 0.12)"` |  |
| `font-family` | text | `"inherit"` |  |
| `arrow-motion` | text | `"slide"` | slide, tilt (0° → -45° on hover) or straighten (-45° → 0° on hover) |
| `show-arrow` | true / false | `false` | small arrow icon after the label (always on for the arrow effect) |
| `new-tab` | true / false | `false` | open the link in a new tab |
