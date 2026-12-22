# Morphing Menu

A navbar with your logo on the left and a round menu button on the right. Click the button and it stretches and grows into a large side panel, while the hamburger lines turn into a close icon and your links slide in one after another. Hover a link and its image slides up in a preview card at the bottom of the panel, while the other links dim. On phones the panel fills the screen. Closes with the close button, a click on the dimmed page, a link click or Escape. The links are ordinary links written inside the element, so Google can read them. Give a link a hover image with data-image="..." and an optional caption with data-caption="...". Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Accessibility: a labelled menu button and a real navigation list; the open menu is a dialog that takes keyboard focus, keeps Tab inside the menu and gives focus back when it closes. With "Reduce motion" turned on, it opens and closes without animation.

**Live demo:** [cycloto.com/components/morphing-menu-navbar](https://cycloto.com/components/morphing-menu-navbar)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Morphing Menu by Cycloto · https://cycloto.com -->
<!-- Put it at the top of your page. Change the logo, the links (the <a> lines) and the bottom card. -->
<!-- Hover images: data-image="photo address" on a link, with an optional data-caption. All settings are optional: delete any line to use its default. -->
<!-- position="fixed" keeps the bar at the top of the screen while you scroll. -->
<style>
  morphing-menu:not(:defined){display:block;height:92px;visibility:hidden}
</style>
<morphing-menu
  logo-text="Studio" logo-link="/"
  label-text="Menu" close-text="Close"
  button-color="#FFFFFF" close-button-color="#FF8A1F"
  panel-color="#FFFFFF" link-color="#111111"
  card-title="Contact" card-link="#contact"
  card-image="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=900&q=80&auto=format&fit=crop">
  <a href="#work" data-image="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format&fit=crop" data-caption="Selected work">Work</a>
  <a href="#about" data-image="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=80&auto=format&fit=crop">About</a>
  <a href="#services" data-image="https://images.unsplash.com/photo-1494905998402-395d579af36f?w=900&q=80&auto=format&fit=crop">Services</a>
  <a href="#journal" data-image="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80&auto=format&fit=crop">Journal</a>
</morphing-menu>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/morphing-menu.min.js"></script>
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

`npm i cycloto` then `import "cycloto/morphing-menu"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/morphing-menu.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `logo-height` | number | `28` | px height of the logo image |
| `logo-size` | number | `20` | px size of the logo text |
| `logo-gap` | number | `8` | px space between the logo image and text (with logo-with-text) |
| `padding` | number | `24` | px space around the bar |
| `padding-phone` | number | `16` | px space around the bar on phones |
| `label-size` | number | `14` | px size of the Menu / Close label, card title and captions |
| `button-size` | number | `44` | px size of the round menu button |
| `button-radius` | number | `100` | px rounded corners of the button (100 = circle) |
| `label-gap` | number | `12` | px space between the label and the button |
| `lines` | number | `3` | 2 or 3 hamburger lines |
| `line-1` | number | `100` | %, width of the first line |
| `line-2` | number | `75` | %, width of the middle line (3 lines only) |
| `line-3` | number | `50` | %, width of the last line |
| `line-length` | number | `18` | px width of the hamburger icon |
| `line-thickness` | number | `2` | px thickness of each line |
| `line-gap` | number | `4` | px space between the lines |
| `link-size` | number | `44` | px size of the links in the panel |
| `link-size-phone` | number | `36` | px size of the links on phones |
| `link-gap` | number | `2` | px space between the links |
| `dim` | number | `0.35` | 0–1, opacity of the other links while one is hovered |
| `panel-width` | number | `560` | px width of the panel (phones: full screen) |
| `panel-gap` | number | `10` | px space between the panel and the screen edges |
| `panel-radius` | number | `20` | px rounded corners of the panel |
| `panel-padding` | number | `24` | px space inside the panel |
| `card-min-height` | number | `200` | px, the card fills the space under the links and never gets shorter than this |
| `card-radius` | number | `14` | px rounded corners of the card |
| `card-padding` | number | `16` | px space inside the card |
| `backdrop-blur` | number | `4` | px blur of the page behind the open menu (0 = none) |
| `duration` | number | `0.8` | seconds, how long the panel takes to open |
| `stagger` | number | `0.05` | seconds between one link and the next |
| `image-duration` | number | `0.7` | seconds, how long a hover image takes to slide in |
| `phone-below` | number | `810` | px below this screen width the panel fills the screen |
| `z-index` | number | `1000` | stacking order of the open menu |
| `logo-text` | text | `"Studio"` | logo as text (also the image's alt text) |
| `logo-image` | text | `""` | logo image address; empty = use the logo text |
| `logo-link` | text | `"/"` | where the logo links to |
| `label-text` | text | `"Menu"` | label next to the button; empty = no label |
| `close-text` | text | `"Close"` | label next to the close button |
| `line-align` | text | `"right"` | left, center or right: how shorter lines line up |
| `position` | text | `"static"` | static (stays where you put it) or fixed (stays at the top of the screen) |
| `logo-color` | text | `"#FFFFFF"` |  |
| `label-color` | text | `"#FFFFFF"` | Menu label |
| `button-color` | text | `"#FFFFFF"` | round menu button |
| `close-button-color` | text | `"#FF8A1F"` | round close button |
| `line-color` | text | `"#111111"` | hamburger lines |
| `close-line-color` | text | `"#111111"` | close icon |
| `panel-color` | text | `"#FFFFFF"` |  |
| `close-label-color` | text | `"#111111"` | Close label inside the panel |
| `link-color` | text | `"#111111"` |  |
| `link-hover-color` | text | `"rgba(0, 0, 0, 0.05)"` | soft fill behind the hovered link |
| `preview-color` | text | `"#EAEAEA"` | card background while an image loads |
| `caption-color` | text | `"#FFFFFF"` | caption on hover images |
| `card-title` | text | `"Contact"` | bottom card title; empty = no title |
| `card-link` | text | `""` | where the bottom card links to (a hovered link's own address wins) |
| `card-image` | text | `""` | bottom card image address |
| `card-text-color` | text | `"#FFFFFF"` |  |
| `arrow-color` | text | `"#111111"` | arrow in the card corner |
| `arrow-background` | text | `"#FFFFFF"` | circle behind the arrow |
| `backdrop-color` | text | `"rgba(0, 0, 0, 0.35)"` | dims the page behind the open menu |
| `font-family` | text | `"inherit"` |  |
| `logo-with-text` | true / false | `false` | show the logo text next to the logo image |
| `hover-images` | true / false | `true` | slide a link's image into the card on hover |
| `keep-last` | true / false | `false` | keep the last hovered image after the mouse leaves |
| `show-card` | true / false | `true` | show the bottom card |
| `close-on-click` | true / false | `true` | close the menu when a link is clicked (good for one-page sites) |
