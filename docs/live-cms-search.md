# Live CMS Search

A search bar and category filter for any list of cards on your page: a blog, portfolio, resource library, job board or directory. Visitors type and the list filters instantly, with the matching words highlighted. Category pills are built from the cards themselves, so new items and new categories show up on their own. It shows a result count, a friendly "no results" message, and keeps the search in the page address (?q= and ?tag=) so a filtered list can be shared. Mark each card with data-search-item (or name a CSS class in "items") and its category text with data-search-category. It works with CMS lists from Webflow, WordPress, Shopify, Squarespace, Framer or plain HTML, and the cards stay normal page content that Google can read. No libraries needed. Keyboard: press / or Ctrl K to jump to the search, Escape to clear it. The result count is announced to screen readers as it changes.

**Live demo:** [cycloto.com/components/framer-cms-search](https://cycloto.com/components/framer-cms-search)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Live CMS Search by Cycloto · https://cycloto.com -->
<!-- 1. Put the search bar above your list of cards (a blog, portfolio, CMS collection list...). -->
<!-- 2. Add data-search-item to each card, and data-search-category to the category text inside it. -->
<!--    Webflow: add them as custom attributes. Already have a class on your cards? Use items=".your-card" instead. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  live-cms-search:not(:defined){display:block;height:112px;visibility:hidden}
  .demo-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;margin-top:32px;font-family:system-ui,sans-serif}
  .demo-card{padding:20px;border-radius:16px;background:#FFFFFF;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.06)}
  .demo-card h3{margin:0 0 6px;font-size:18px;color:#141414}
  .demo-card p{margin:0 0 14px;font-size:14px;line-height:1.5;color:#6B6862}
  .demo-card span{font-size:12px;color:#8A8780}
</style>

<live-cms-search
  placeholder="Search projects…"
  items="[data-search-item]"
  category="[data-search-category]"
  align="left" match="all" save-in-url="true">
</live-cms-search>

<div class="demo-list">
  <article class="demo-card" data-search-item>
    <h3>Concrete House</h3>
    <p>A quiet home of raw concrete, oak and big windows.</p>
    <span data-search-category>Architecture</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Linen Loft</h3>
    <p>Soft linen, warm light and a calm reading corner.</p>
    <span data-search-category>Interior</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Desert Pavilion</h3>
    <p>A shaded pavilion built from local stone.</p>
    <span data-search-category>Architecture</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Mountain Lake</h3>
    <p>Still water, pine trees and the first snow.</p>
    <span data-search-category>Nature</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Ceramic Vase</h3>
    <p>Hand-thrown stoneware with a matte white glaze.</p>
    <span data-search-category>Objects</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Oak Kitchen</h3>
    <p>Solid oak cabinets and a stone worktop.</p>
    <span data-search-category>Interior</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Glass Studio</h3>
    <p>A light-filled studio with a garden view.</p>
    <span data-search-category>Architecture</span>
  </article>
  <article class="demo-card" data-search-item>
    <h3>Brass Lamp</h3>
    <p>A small reading lamp in brushed brass.</p>
    <span data-search-category>Objects</span>
  </article>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/live-cms-search.min.js"></script>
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

`npm i cycloto` then `import "cycloto/live-cms-search"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/live-cms-search.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `height` | number | `56` | px height of the search box |
| `radius` | number | `100` | px rounded corners of the search box (100 = pill) |
| `font-size` | number | `16` | px size of the search text |
| `small-font-size` | number | `14` | px size of the pills, count and messages |
| `pill-height` | number | `36` | px height of the category pills |
| `pill-padding` | number | `16` | px space left and right inside a pill |
| `pill-radius` | number | `100` | px rounded corners of the pills |
| `pill-gap` | number | `8` | px space between the pills |
| `gap` | number | `20` | px space between the search box, pills and messages |
| `max-width` | number | `640` | px width of the search box when align="center" |
| `empty-radius` | number | `20` | px rounded corners of the "no results" box |
| `items` | text | `"[data-search-item]"` | CSS selector of each card to filter, e.g. ".blog-card" |
| `category` | text | `"[data-search-category]"` | CSS selector of the category text inside a card; its words become the pills |
| `search-in` | text | `""` | optional CSS selectors inside a card to search, separated by commas (empty = all text) |
| `placeholder` | text | `"Search projects…"` |  |
| `match` | text | `"all"` | all (every word must match) or any (one word is enough) |
| `align` | text | `"left"` | left or center |
| `pill-sort` | text | `"count"` | count (most used first), az (A to Z) or order (page order) |
| `pill-overflow` | text | `"auto"` | auto (wrap on wide screens, swipe in one row on phones), wrap or scroll |
| `all-label` | text | `"All"` | first pill that shows everything |
| `group-label` | text | `"Filter by category"` | read out by screen readers |
| `result-text` | text | `"Showing {count} of {total}"` | {count} and {total} are replaced |
| `result-all-text` | text | `"{total} items"` | when nothing is filtered |
| `empty-title` | text | `"No results for “{query}”"` | {query} is replaced |
| `empty-title-no-query` | text | `"Nothing here yet"` | when a pill has no items |
| `empty-text` | text | `"Try a different word, or browse all categories."` |  |
| `empty-button` | text | `"Clear search"` | empty = no button |
| `clear-label` | text | `"Clear search"` | read out by screen readers for the × button |
| `background` | text | `"#FFFFFF"` | search box |
| `text-color` | text | `"#141414"` |  |
| `placeholder-color` | text | `"#9A968E"` |  |
| `icon-color` | text | `"#8A8780"` |  |
| `border-color` | text | `"rgba(0, 0, 0, 0.08)"` |  |
| `focus-border-color` | text | `"rgba(0, 0, 0, 0.28)"` |  |
| `focus-glow` | text | `"rgba(0, 0, 0, 0.06)"` |  |
| `clear-color` | text | `"rgba(0, 0, 0, 0.06)"` | × button |
| `clear-hover-color` | text | `"rgba(0, 0, 0, 0.12)"` |  |
| `highlight-color` | text | `"rgba(255, 196, 0, 0.35)"` | marks the matching words in the cards |
| `pill-color` | text | `"#FFFFFF"` |  |
| `pill-hover-color` | text | `"#ECEAE4"` |  |
| `pill-border-color` | text | `"rgba(0, 0, 0, 0.06)"` |  |
| `pill-text-color` | text | `"#3A3833"` |  |
| `active-pill-color` | text | `"#141414"` |  |
| `active-pill-text-color` | text | `"#FFFFFF"` |  |
| `muted-color` | text | `"#8A8780"` | result count and message text |
| `empty-background` | text | `"rgba(255, 255, 255, 0.5)"` |  |
| `empty-border-color` | text | `"rgba(0, 0, 0, 0.12)"` |  |
| `font-family` | text | `"inherit"` |  |
| `shortcut` | true / false | `true` | press / or Ctrl K to search |
| `save-in-url` | true / false | `true` | keep ?q= and ?tag= in the address so searches can be shared |
| `highlight` | true / false | `true` | mark the matching words in the cards |
| `pills` | true / false | `true` | show the category pills |
| `show-counts` | true / false | `false` | show how many items each pill has |
| `result-count` | true / false | `true` | show "Showing 4 of 12" |
| `no-results` | true / false | `true` | show a message when nothing matches |
| `shadow` | true / false | `true` | soft shadow under the search box |
| `animate` | true / false | `true` | cards fade in as they come back, the active pill slides |
