# Curved Slider

A 3D curved image slider. Cards sit on the inside of a cylinder: the middle card faces you, the side cards turn away and fade. Drag or swipe to spin it (with momentum), tap a side card to bring it to the middle, use the arrow keys, or let it auto-swipe. Works on any website: Webflow, WordPress, Shopify, Wix, Squarespace or plain HTML. No libraries needed.

![Demo](media/curved-slider.gif)

**Live demo:** [cycloto.com/components/3d-curved-carousel](https://cycloto.com/components/3d-curved-carousel)

## Install

```html
<script src="https://cdn.jsdelivr.net/npm/cycloto/dist/curved-slider.min.js"></script>
```

or with npm: `npm i cycloto` then `import "cycloto/curved-slider"`

## Example

```html
<!-- Curved Slider by Cycloto · https://cycloto.com -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely. -->
<!-- Optional: add data-link="https://..." to an image to make it clickable when it's in the middle. -->
<!-- All settings are optional — delete any line to use its default. -->
<style>curved-slider:not(:defined){display:block;min-height:540px;background:#0D0D0D}curved-slider:not(:defined) img{display:none}</style>
<curved-slider
  height="auto"
  card-width="320"
  card-height="460"
  desktop-size="100"
  tablet-size="100"
  phone-size="100"
  interval="1.5"
  pause-on-hover="true"
  background="#0D0D0D"
>
  <img src="https://framerusercontent.com/images/cfnT2IkNoBM62R5XMlWoKin0A.png?scale-down-to=1024" alt="Vintage car in sunshine">
  <img src="https://framerusercontent.com/images/67J2RpN0JsSCdlaBoSZCECqmuwI.png?scale-down-to=1024" alt="Sleek metallic object">
  <img src="https://framerusercontent.com/images/9DxzRJHL98Ru0nZ8zbZeLK6dinM.png?scale-down-to=1024" alt="Mountain biker on a forest trail">
  <img src="https://framerusercontent.com/images/iZNgQD8ZJcMb92gLMNyVcoJM.png?scale-down-to=1024" alt="Textured circular forms">
  <img src="https://framerusercontent.com/images/FIwySnT1DKCVw2kuwUIJSLSxh1k.png?scale-down-to=1024" alt="Cyclist in motion">
</curved-slider>
```

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-width` | number | `320` | px, before the automatic phone/tablet shrink |
| `card-height` | number | `460` | px |
| `desktop-size` | number | `100` | % card size when the slider is 1200px wide or more |
| `tablet-size` | number | `100` | % card size from 810px to 1199px |
| `phone-size` | number | `100` | % card size below 810px |
| `gap` | number | `36` | px between cards |
| `radius` | number | `8` | px rounded corners |
| `curve` | number | `780` | cylinder radius: lower = tighter curve, higher = flatter |
| `perspective` | number | `1100` | camera distance: lower = stronger 3D |
| `side-fade` | number | `20` | % each side card fades |
| `interval` | number | `1.5` | seconds between auto-swipes |
| `friction` | number | `0.94` | momentum after a flick (0.8 = stops fast, 0.99 = glides long) |
| `height` | text | `"auto"` | "auto" grows to fit the cards, or e.g. "600px" / "100vh" |
| `background` | text | `"#0D0D0D"` |  |
| `autoplay` | true / false | `true` |  |
| `pause-on-hover` | true / false | `true` |  |
| `shadow` | true / false | `true` |  |
| `snap` | true / false | `true` | settle on a card after dragging |
| `fit-height` | true / false | `false` | shrink cards to fit a fixed height |
| `drag` | true / false | `true` |  |
