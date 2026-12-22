# CMS Dropdown Filter

Minimal dropdown menus that filter and sort any list of cards on your page: a portfolio, blog, shop, directory or resource library. Mark each card with data-filter-item and the texts inside it with data-filter="Category", data-filter="Year" and so on. Every name becomes its own dropdown, and its options are built from the cards, so new items and new categories show up on their own. Visitors can pick one or several options, see how many items each one has, sort the list and clear everything with one click. The cards glide into their new places, and the choice is kept in the page address so a filtered list can be shared. On phones the menu becomes a sheet that slides up from the bottom; swipe it down to close. It works with CMS lists from Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML, and together with Live CMS Search. The cards stay normal page content that Google can read. No libraries needed. Keyboard: arrow keys, Home, End, Enter, Space, Escape, or type the first letters of an option. The number of results is announced to screen readers.

**Live demo:** [cycloto.com/components/framer-dropdown-filter](https://cycloto.com/components/framer-dropdown-filter)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- CMS Dropdown Filter by Cycloto · https://cycloto.com -->
<!-- 1. Put the dropdowns above your list of cards (a portfolio, blog, shop, CMS collection list...). -->
<!-- 2. Add data-filter-item to each card. -->
<!-- 3. Add data-filter="Category" to the category text inside it, data-filter="Year" to the year, and so on. Each name becomes a dropdown. -->
<!--    Webflow: add them as custom attributes. Already have classes? Use items=".card" and filters="Category=.card-tag, Year=.card-year" instead. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  cms-dropdown-filter:not(:defined){display:block;height:40px;visibility:hidden}
  .filter-demo{padding:48px 24px;background:#FBFBFD;font-family:system-ui,sans-serif;color:#1D1D1F}
  .filter-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:24px}
  .filter-card{padding:24px;border-radius:20px;background:#FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,0.05)}
  .filter-card h3{margin:0 0 40px;font-size:19px;font-weight:600}
  .filter-card p{display:flex;justify-content:space-between;margin:0;font-size:14px;color:#6E6E73}
</style>

<div class="filter-demo">
  <cms-dropdown-filter
    multiple="Category, Material"
    sort="Newest=-year, Oldest=year, A to Z=title"
    theme="light"
    save-in-url="true">
  </cms-dropdown-filter>

  <div class="filter-list">
    <article class="filter-card" data-filter-item>
      <h3>Concrete House</h3>
      <p><span><span data-filter="Category">Architecture</span> · <span data-filter="Material">Concrete</span></span><span data-filter="Year">2026</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Linen Loft</h3>
      <p><span><span data-filter="Category">Interior</span> · <span data-filter="Material">Fabric</span></span><span data-filter="Year">2026</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Desert Pavilion</h3>
      <p><span><span data-filter="Category">Architecture</span> · <span data-filter="Material">Stone</span></span><span data-filter="Year">2025</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Ceramic Vase</h3>
      <p><span><span data-filter="Category">Objects</span> · <span data-filter="Material">Clay</span></span><span data-filter="Year">2026</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Oak Kitchen</h3>
      <p><span><span data-filter="Category">Interior</span> · <span data-filter="Material">Wood</span></span><span data-filter="Year">2024</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Glass Studio</h3>
      <p><span><span data-filter="Category">Architecture</span> · <span data-filter="Material">Glass</span></span><span data-filter="Year">2025</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Brass Lamp</h3>
      <p><span><span data-filter="Category">Objects</span> · <span data-filter="Material">Metal</span></span><span data-filter="Year">2024</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Walnut Chair</h3>
      <p><span><span data-filter="Category">Furniture</span> · <span data-filter="Material">Wood</span></span><span data-filter="Year">2026</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Stone Table</h3>
      <p><span><span data-filter="Category">Furniture</span> · <span data-filter="Material">Stone</span></span><span data-filter="Year">2025</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Pine Cabin</h3>
      <p><span><span data-filter="Category">Architecture</span> · <span data-filter="Material">Wood</span></span><span data-filter="Year">2024</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Clay Bowl</h3>
      <p><span><span data-filter="Category">Objects</span> · <span data-filter="Material">Clay</span></span><span data-filter="Year">2025</span></p>
    </article>
    <article class="filter-card" data-filter-item>
      <h3>Wool Sofa</h3>
      <p><span><span data-filter="Category">Furniture</span> · <span data-filter="Material">Fabric</span></span><span data-filter="Year">2024</span></p>
    </article>
  </div>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/cms-dropdown-filter.min.js"></script>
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

`npm i cycloto` then `import "cycloto/cms-dropdown-filter"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/cms-dropdown-filter.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `height` | number | `40` | px height of the dropdown buttons |
| `padding` | number | `16` | px space left and right inside a button |
| `radius` | number | `100` | px rounded corners of the buttons (100 = pill) |
| `gap` | number | `8` | px space between the buttons |
| `font-size` | number | `15` | px size of the text |
| `menu-width` | number | `220` | px smallest width of the open menu |
| `menu-height` | number | `360` | px tallest the menu gets before it scrolls |
| `menu-radius` | number | `18` | px rounded corners of the menu |
| `menu-blur` | number | `30` | px frosted glass blur behind the menu |
| `sheet-below` | number | `640` | px screen width below which the menu opens as a bottom sheet (0 = never) |
| `items` | text | `"[data-filter-item]"` | CSS selector of each card, e.g. ".blog-card" |
| `filters` | text | `""` | empty = one dropdown per data-filter name. Or choose them: "Category, Year", or with your own classes: "Category=.post-tag, Year=.post-year" |
| `multiple` | text | `"all"` | all (pick several options), none (pick one), or the names of the dropdowns that allow several: "Category, Tag" |
| `option-sort` | text | `"auto"` | auto (numbers high to low, words A to Z), az, count (most used first) or order (page order) |
| `separator` | text | `""` | set to "," when one text holds several values, like "Wood, Stone" |
| `sort` | text | `"Default, A to Z=title, Z to A=-title"` | choices of the sort menu, Name=field. A minus sign reverses it. A field is a data-filter or data-sort name, a CSS selector, or title. Empty = no sort menu |
| `sort-label` | text | `"Sort"` | read out by screen readers |
| `all-label` | text | `"All"` | first option of every menu |
| `clear-text` | text | `"Clear"` | clears every filter. Empty = no button |
| `result-text` | text | `"{count} of {total} items"` | {count} and {total} are replaced |
| `result-all-text` | text | `"{total} items"` | when nothing is filtered |
| `sheet-button` | text | `"Show {count} of {total}"` | button at the bottom of the phone sheet |
| `empty-title` | text | `"Nothing matches"` |  |
| `empty-text` | text | `"Try removing one of the filters."` |  |
| `empty-button` | text | `"Clear filters"` | empty = no button |
| `theme` | text | `"light"` | light, dark or auto (follows the visitor's device) |
| `button-color` | text | `""` | colours are optional: empty = the theme's own colour |
| `button-hover-color` | text | `""` |  |
| `text-color` | text | `""` |  |
| `muted-color` | text | `""` | counts, arrows and messages |
| `active-color` | text | `""` | button with a choice made |
| `active-text-color` | text | `""` |  |
| `menu-color` | text | `""` | use a see-through colour to keep the frosted glass |
| `menu-border-color` | text | `""` |  |
| `highlight-color` | text | `""` | glides behind the option you point at |
| `font-family` | text | `"inherit"` |  |
| `counts` | true / false | `true` | show how many items each option has |
| `result-count` | true / false | `true` | show "4 of 12 items" |
| `no-results` | true / false | `true` | show a message when nothing matches |
| `save-in-url` | true / false | `true` | keep the choice in the address so it can be shared |
| `shadow` | true / false | `true` | soft shadow under the menu |
| `animate` | true / false | `true` | menu grows from its button, cards glide into place |
