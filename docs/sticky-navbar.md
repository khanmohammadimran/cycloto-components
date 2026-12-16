# Sticky Navbar

A sticky navigation bar that changes style on scroll. At the top of the page it is a see-through, full-width bar; after a short scroll it turns into a floating, blurred bar ("on-scroll": float) or a solid full-width bar with a thin line under it ("on-scroll": bar). It can also hide while you scroll down and come back when you scroll up ("hide-on-scroll"). On phones and tablets the links fold into a menu button that opens a full-screen menu (closes on a tap, the close button or Escape). The links are plain <a> tags inside the element, so Google can read them. Works on any website: Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML. No libraries needed. Accessibility: a real <nav> with a labelled menu button; the open menu locks the page and takes keyboard focus. With "Reduce motion" turned on, the changes happen without animation.

**Live demo:** [cycloto.com/components/sticky-navbar](https://cycloto.com/components/sticky-navbar)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Sticky Navbar by Cycloto · https://cycloto.com -->
<!-- Put it at the top of your page. Change the logo, the links (the <a> lines) and the button. -->
<!-- on-scroll: float (floating rounded bar) or bar (full width). All settings are optional: delete any line to use its default. -->
<style>
  sticky-navbar:not(:defined){display:block;height:72px;visibility:hidden}
</style>
<sticky-navbar
  logo-text="Studio" logo-link="/"
  button-text="Get started" button-link="#contact"
  on-scroll="float" hide-on-scroll="false"
  scrolled-background="rgba(17, 17, 19, 0.72)" menu-below="810">
  <a href="#work">Work</a>
  <a href="#services">Services</a>
  <a href="#about">About</a>
  <a href="#journal">Journal</a>
</sticky-navbar>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/sticky-navbar.min.js"></script>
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

`npm i cycloto` then `import "cycloto/sticky-navbar"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/sticky-navbar.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `logo-size` | number | `20` | px height of the logo image, or size of the logo text |
| `link-gap` | number | `32` | px space between the links |
| `height` | number | `72` | px height at the top of the page |
| `scrolled-height` | number | `56` | px height after scrolling |
| `max-width` | number | `1200` | px width of the content at the top of the page |
| `float-width` | number | `760` | px width of the floating bar |
| `top-gap` | number | `12` | px space above the floating bar |
| `padding` | number | `24` | px space left and right inside the bar |
| `radius` | number | `999` | px rounded corners of the floating bar (999 = pill) |
| `blur` | number | `16` | px background blur after scrolling (0 = none) |
| `scroll-start` | number | `40` | px scrolled before the style changes |
| `menu-below` | number | `810` | px below this width the links fold into the menu button |
| `duration` | number | `450` | ms speed of the change |
| `logo-text` | text | `"Studio"` | logo as text (also the image's alt text) |
| `logo-image` | text | `""` | logo image address; empty = use the logo text |
| `logo-link` | text | `"/"` | where the logo links to |
| `button-text` | text | `"Get started"` | empty = no button |
| `button-link` | text | `"#"` |  |
| `on-scroll` | text | `"float"` | float (floating rounded bar) or bar (full width) |
| `position` | text | `"fixed"` | fixed (stays at the top) or static (stays where you put it) |
| `text-color` | text | `"#FFFFFF"` |  |
| `background` | text | `"rgba(0, 0, 0, 0)"` | at the top of the page |
| `scrolled-text-color` | text | `"#FFFFFF"` |  |
| `scrolled-background` | text | `"rgba(17, 17, 19, 0.72)"` |  |
| `border-color` | text | `"rgba(255, 255, 255, 0.12)"` | outline after scrolling, lines in the menu |
| `button-color` | text | `"#FFFFFF"` |  |
| `button-text-color` | text | `"#000000"` |  |
| `menu-background` | text | `"#000000"` | full-screen phone menu |
| `menu-text-color` | text | `"#FFFFFF"` |  |
| `font-family` | text | `"inherit"` |  |
| `hide-on-scroll` | true / false | `false` | hide while scrolling down, show when scrolling up |
| `shadow` | true / false | `true` | soft shadow under the floating bar |
