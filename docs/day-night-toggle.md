# Day & Night Toggle

A dark mode toggle for your whole site. Drag the sun and the night spreads over the real page, or just click. Five looks: a sky with sun and moon, a switch, an icon button, Light / Dark / Auto, or your own design. It remembers the visitor's choice. Works on any website. No libraries needed. How the colors change: Auto Dark reads the color variables your site keeps in :root, html or body (such as --background: #fff) and makes a dark version of each one. Greys and soft tints swap, strong brand colors stay. Webflow and WordPress block themes already use color variables. Prefer your own dark colors? Put them in html[data-theme="dark"] { … } or in a prefers-color-scheme: dark rule, and the toggle uses those. Colors typed straight into a style, without a variable, do not change. To avoid a flash of the light page, load the script in the head of your page and place the toggle near the top, for example in the navigation bar. For look="own", put two designs inside the tag, one with slot="light" and one with slot="dark". For images there is a second tag in the same file: day-night-image. Put two img tags inside it, the light one first. With only one image, add no-dark="invert" (turns a black logo white) or no-dark="dim". For developers: the page gets data-theme="light" or "dark" on the html tag, and the toggle sends a "day-night-change" event with { theme, pref }. Accessibility: a real switch button that works with the keyboard. With "Reduce motion" turned on, and in browsers without View Transitions, the theme simply switches without the effect.

**Live demo:** [cycloto.com/components/framer-dark-mode-toggle](https://cycloto.com/components/framer-dark-mode-toggle)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Day & Night Toggle by Cycloto · https://cycloto.com -->
<!-- Already have a website? Paste only <day-night-toggle></day-night-toggle> in your navigation bar, plus the script. -->
<!-- It switches the color variables of your site (:root { --page: #fff }) and makes the dark colors for you. -->
<!-- Want your own dark colors? Add them in your CSS: html[data-theme="dark"] { --page: #101014 } -->
<!-- Change look to "sky", "switch", "icon" or "segmented". All settings are optional: delete any line to use its default. -->
<style>
  :root{--cafe-page:#F6F6F4;--cafe-card:#FFFFFF;--cafe-text:#17171A;--cafe-soft:#62626B;--cafe-line:#E2E2DE;--cafe-accent:#E4572E}
  .cafe{box-sizing:border-box;min-height:min(100vh,860px);padding:24px clamp(20px,5vw,72px) 72px;background:var(--cafe-page);color:var(--cafe-text);font-family:Inter,system-ui,sans-serif}
  .cafe-nav{display:flex;align-items:center;justify-content:space-between;gap:24px;font-size:18px;font-weight:600}
  .cafe h2{max-width:13ch;margin:clamp(56px,10vh,112px) 0 20px;font-size:clamp(40px,7vw,84px);font-weight:600;letter-spacing:-0.04em;line-height:1.02}
  .cafe-intro{max-width:46ch;margin:0 0 48px;color:var(--cafe-soft);font-size:18px;line-height:1.5}
  .cafe-hours{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
  .cafe-hours div{padding:24px;border:1px solid var(--cafe-line);border-radius:16px;background:var(--cafe-card)}
  .cafe-hours b{display:block;margin-bottom:8px;color:var(--cafe-accent);font-weight:600}
  .cafe-hours span{color:var(--cafe-soft);line-height:1.5}
</style>

<section class="cafe">
  <div class="cafe-nav">
    <span>Late Bird</span>
    <day-night-toggle
      look="sky"
      size="44"
      click-effect="circle"
      drag="true"
      start="system"
      remember="true">
    </day-night-toggle>
  </div>
  <h2>Coffee by day, records by night</h2>
  <p class="cafe-intro">Drag the sun across the page to see the evening menu light up, or tap it to switch.</p>
  <div class="cafe-hours">
    <div><b>Morning</b><span>Filter coffee, warm bread and the window seats.</span></div>
    <div><b>Afternoon</b><span>Iced espresso and a quiet room for work.</span></div>
    <div><b>Evening</b><span>Low lights, vinyl and small plates until midnight.</span></div>
  </div>
</section>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/day-night-toggle.min.js"></script>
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

`npm i cycloto` then `import "cycloto/day-night-toggle"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/day-night-toggle.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `size` | number | `40` | px, height of the toggle |
| `speed` | number | `0.7` | seconds the click effect takes |
| `dark-from` | number | `19` | start="time": the hour it gets dark (0–23) |
| `dark-until` | number | `7` | start="time": the hour it gets light again (0–23) |
| `look` | text | `"sky"` | "sky", "switch", "icon", "segmented" (Light / Dark / Auto) or "own" (your design) |
| `click-effect` | text | `"circle"` | "circle", "wipe", "fade" or "none" |
| `auto-dark` | text | `"smart"` | "smart" = make dark colors only if your site has none · "always" = also fill the missing ones · "off" |
| `start` | text | `"system"` | first visit: "system" (the visitor's device), "time" (time of day), "light" or "dark" |
| `dark-class` | text | `""` | also put this class on the html tag while dark, such as "dark" for Tailwind |
| `day-color` | text | `"#4AA3FF"` | sky: background by day |
| `night-color` | text | `"#0B1033"` | sky: background by night |
| `sun-color` | text | `"#FFC53D"` | color of the sun, also while you drag it |
| `moon-color` | text | `"#E8EBF7"` | color of the moon, also while you drag it |
| `back-light` | text | `"#E9EAEE"` | other looks: background in light |
| `back-dark` | text | `"#26262C"` | other looks: background in dark |
| `knob-light` | text | `"#FFFFFF"` | other looks: knob in light |
| `knob-dark` | text | `"#111113"` | other looks: knob in dark |
| `icon-light` | text | `"#111113"` | other looks: icon and text in light |
| `icon-dark` | text | `"#FFFFFF"` | other looks: icon and text in dark |
| `text-light` | text | `"Light"` | segmented: name of the light button |
| `text-dark` | text | `"Dark"` | segmented: name of the dark button |
| `text-auto` | text | `"Auto"` | segmented: name of the auto button |
| `label` | text | `"Dark mode"` | what screen readers call the toggle |
| `drag` | true / false | `true` | true = drag the toggle and the other theme spreads over the page |
| `remember` | true / false | `true` | true = keep the visitor's choice for the next visit |
| `show-auto` | true / false | `true` | segmented: show the Auto button |
| `show-text` | true / false | `false` | segmented: show the names next to the icons |
