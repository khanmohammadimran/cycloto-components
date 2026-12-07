# Image Mouse Trail

A purely decorative effect: photo cards pop in along the cursor's path, then blur and fade away. On phones and tablets (no hover) it plays by itself and follows the finger, or it can be turned off. It never blocks clicks or scrolling: put it over a hero section and everything underneath still works. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Accessibility: the whole effect is hidden from screen readers (aria-hidden, empty alt text) and carries no content. It switches off when the visitor has "Reduce motion" turned on, and reacts if they change it while the page is open. Set follow-pointer="false" to stop listening to page-wide mouse and touch movement; the trail then plays by itself.

**Live demo:** [cycloto.com/components/photo-trail](https://cycloto.com/components/photo-trail)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Image Mouse Trail by Cycloto · https://cycloto.com -->
<!-- Images: replace the src="..." links. Add or remove <img> lines freely. -->
<!-- Tip: to put it over a section, give the section position:relative and the trail style="position:absolute;inset:0" height="100%". Clicks still reach the content underneath. -->
<!-- All settings are optional — delete any line to use its default. -->
<image-mouse-trail
  height="600px"
  image-width="110"
  image-height="130"
  spacing="90"
  max-images="12"
  stay="650"
  blur="12"
  radius="2"
  touch-mode="auto"
  follow-pointer="true"
>
  <img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&h=600&fit=crop&q=80&auto=format" alt="">
  <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=500&h=600&fit=crop&q=80&auto=format" alt="">
  <img src="https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&h=600&fit=crop&q=80&auto=format" alt="">
  <img src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=500&h=600&fit=crop&q=80&auto=format" alt="">
  <img src="https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=500&h=600&fit=crop&q=80&auto=format" alt="">
  <img src="https://images.unsplash.com/photo-1534787238916-9ba6764efd4f?w=500&h=600&fit=crop&q=80&auto=format" alt="">
</image-mouse-trail>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/image-mouse-trail.min.js"></script>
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

`npm i cycloto` then `import "cycloto/image-mouse-trail"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/image-mouse-trail.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `image-width` | number | `110` | px card width |
| `image-height` | number | `130` | px card height |
| `size-mix` | number | `12` | %, random size difference between cards |
| `spacing` | number | `90` | px the cursor travels before the next card appears |
| `max-images` | number | `12` | most cards on screen at once |
| `stay` | number | `650` | ms a card stays before it fades |
| `pop-in` | number | `450` | ms pop-in animation |
| `fade-out` | number | `700` | ms fade-out animation |
| `blur` | number | `12` | px blur while fading out |
| `exit-scale` | number | `0.85` | size a card shrinks to while fading out |
| `radius` | number | `2` | px rounded corners |
| `auto-speed` | number | `260` | px per second for auto-play on touch screens |
| `small-screens` | number | `70` | %, card size when the trail is narrower than 810px |
| `touch-mode` | text | `"auto"` | phones and tablets: "auto" (auto-play + finger), "finger" or "off" |
| `height` | text | `"500px"` | any CSS height, e.g. "100%" when placed over a section |
| `follow-pointer` | true / false | `true` | false = no page-wide mouse/touch tracking; the trail plays by itself instead |
