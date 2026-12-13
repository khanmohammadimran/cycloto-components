# Image Burst Gallery

A neat stack of photo cards that flips open and bursts into a deep 3D collage. Hover (or click) the stack: it swings fast to almost edge-on while the cards pop out behind the top card, then turns back towards you as the cards rush forward and spread out. Click again, press Esc or tap outside to fold it back into a single card. On desktop the whole collage glides after the mouse (front cards move more than back cards) and hovered cards lift a little. On phones and tablets a tap opens and closes it; press and hold a card to lift it. Fully responsive: the card size is worked out from the box size, and tall (portrait) boxes get a taller, narrower collage. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Accessibility: the gallery is one button (Tab to focus, Enter or Space to open and close, Esc to close) and every photo keeps its alt text. With "Reduce motion" turned on it opens and closes instantly, and it reacts if that setting changes while the page is open.

**Live demo:** [cycloto.com/components/image-burst-gallery](https://cycloto.com/components/image-burst-gallery)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Image Burst Gallery by Cycloto · https://cycloto.com -->
<!-- A stack of photo cards that flips open into a deep 3D collage on hover or click. Click again, press Esc or tap outside to close. -->
<!-- Images: replace the src="..." links and the alt text. Add or remove <img> lines freely (up to 24). -->
<!-- All settings are optional — delete any line to use its default. -->
<style>image-burst-gallery:not(:defined){display:block;height:100vh;min-height:200px;background:#000}image-burst-gallery:not(:defined) *{display:none}</style>
<image-burst-gallery
  height="100vh"
  background="#000000"
  open-on="hover"
  tap-outside="true"
  card-size="26"
  card-ratio="1.4"
  radius="14"
  spread="100"
  depth="100"
  open-time="1"
  close-time="1"
  hover-lift="14"
  follow="50"
  tilt="0"
  shadow="true"
>
  <img src="https://framerusercontent.com/images/qPxFRT0vlhA9INVX5Q71qayo2LU.jpg?scale-down-to=1024" alt="Misty blue forest with a pink sun">
  <img src="https://framerusercontent.com/images/vVpRC5vMabd1kyk2oJKt4tms.jpg?scale-down-to=1024" alt="Figure in a suit against an orange sunset">
  <img src="https://framerusercontent.com/images/3dEm7ijLvvJgfJu3UltTwlFk4.jpg?scale-down-to=1024" alt="Red 3D shapes balanced on a stage">
  <img src="https://framerusercontent.com/images/tnhhSZFTZJJS9ozDNSjSwKHwJI.png?scale-down-to=1024" alt="Glowing metallic figure in blue light">
  <img src="https://framerusercontent.com/images/EqGyob9RLzLbdzlMOMzTcUCQ8.jpg?scale-down-to=1024" alt="Corduroy cap and yellow glasses on old books">
  <img src="https://framerusercontent.com/images/m8nuA78Jy1qwSjlEmuMbPwXh3A.jpg?scale-down-to=1024" alt="Silhouette with open arms on a grassy hill">
  <img src="https://framerusercontent.com/images/9ml8npIXwB41Ep2YfYvMaCIdAT4.png?scale-down-to=1024" alt="Daisies in a sunny meadow">
  <img src="https://framerusercontent.com/images/rMa6QNt6ZtAJvZ7EnXypmRLMg0.jpg?scale-down-to=1024" alt="Empty road curving through a dark forest">
  <img src="https://framerusercontent.com/images/vSx0VbbJ24LxDAbmt4GvmE0T4.png?scale-down-to=1024" alt="Dropper bottle against a cloudy sky">
  <img src="https://framerusercontent.com/images/i3c0zjA3mltUEhHUQVnAk9jPiOE.png?scale-down-to=1024" alt="Silhouette among glowing blue light panels">
  <img src="https://framerusercontent.com/images/MFnj3zPNsg32R3O4sQy0n8guuJI.jpg?scale-down-to=1024" alt="Red, blue and pink abstract gradient">
</image-burst-gallery>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/image-burst-gallery.min.js"></script>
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

`npm i cycloto` then `import "cycloto/image-burst-gallery"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/image-burst-gallery.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-size` | number | `26` | %, card width as a share of the gallery width (the collage also shrinks to fit) |
| `card-ratio` | number | `1.4` | card height = width x ratio |
| `radius` | number | `14` | px rounded corners |
| `spread` | number | `100` | %, how far the cards spread out |
| `depth` | number | `100` | %, how deep the 3D collage is |
| `open-time` | number | `1` | s, speed of the opening flip |
| `close-time` | number | `1` | s, speed of the closing flip |
| `hover-lift` | number | `14` | px a hovered card rises (for a 260px card; scales with the card size) |
| `follow` | number | `50` | %, how much the collage glides after the mouse (0 = off) |
| `tilt` | number | `0` | deg, extra 3D tilt towards the mouse while open (0 = off) |
| `tap-outside` | true / false | `true` | a click or tap outside the gallery closes it |
| `shadow` | true / false | `true` | soft shadow under every card |
| `height` | text | `"100vh"` | any CSS height, or a number in px |
| `open-on` | text | `"hover"` | hover (hover or click) \| click (click only) |
| `background` | text | `"#000000"` | any CSS colour, or "transparent" |
