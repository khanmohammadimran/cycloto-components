# Rolling Pricing Table

A pricing section with a monthly/yearly switch. Switch it and every digit rolls to the new price like a counter, while the saving pops in next to it. The saving and the yearly total are worked out from your prices. The plan you recommend stands out with a soft light that follows the mouse, and comes first on phones. Any currency, a button link for monthly and one for yearly. It takes no payments itself: the buttons go to your own checkout links. Every card can have its own color: data-fill="solid" or "gradient" (a glow that follows the mouse) on the plan, with data-color, data-glow-color and data-text-color. Without a text color, a readable one is picked for you. Write the plans as normal HTML. No libraries needed. Keyboard: Tab to the switch, arrow keys to change it. Event: "pricing-change" (detail: period).

**Live demo:** [cycloto.com/components/framer-pricing-toggle](https://cycloto.com/components/framer-pricing-toggle)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Rolling Pricing Table by Cycloto · https://cycloto.com -->
<!-- 1. Each <article> is one plan (2 to 4). Put its prices in data-monthly and data-yearly, with your own currency sign. -->
<!-- 2. data-yearly is the price per month when someone pays for a year. Is yours the total for the year? Add yearly-price="year" to the tag. -->
<!-- 3. href is the checkout link for monthly, data-yearly-href the one for yearly. Any checkout link works. -->
<!-- 4. data-featured makes a plan stand out; its text is the badge. data-off marks a feature that is not included. -->
<!-- 5. Want a plan in your own color? Add data-fill="solid" data-color="#DCE8FF" to its <article>, or data-fill="gradient" data-color="#1B2A6B" data-glow-color="#FF7A45" for a glow that follows the mouse. The text color is picked for you (or set data-text-color). -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  rolling-pricing-table{display:block;max-width:1120px;margin:0 auto}
  .pricing-demo{padding:80px 24px;background:#FFFFFF;font-family:system-ui,sans-serif;color:#1D1D1F}
  .pricing-demo h2{margin:0 0 32px;font-size:clamp(32px,5vw,48px);font-weight:600;letter-spacing:-0.03em;line-height:1.1;text-align:center}
</style>

<div class="pricing-demo">
  <h2>Pick your plan</h2>
  <rolling-pricing-table
    period="monthly"
    theme="light">

    <article data-monthly="$15" data-yearly="$12">
      <h3>Solo</h3>
      <p>For one person with one website.</p>
      <a href="#solo-monthly" data-yearly-href="#solo-yearly">Choose Solo</a>
      <ul>
        <li>1 website</li>
        <li>10 GB of storage</li>
        <li>Email support</li>
        <li data-off>Team members</li>
      </ul>
    </article>
    <article data-monthly="$40" data-yearly="$32" data-featured="Most popular">
      <h3>Studio</h3>
      <p>For small teams with several clients.</p>
      <a href="#studio-monthly" data-yearly-href="#studio-yearly">Choose Studio</a>
      <ul>
        <li>10 websites</li>
        <li>100 GB of storage</li>
        <li>Reply within one day</li>
        <li>5 team members</li>
      </ul>
    </article>
    <article data-monthly="$120" data-yearly="$96">
      <h3>Agency</h3>
      <p>For agencies that look after many sites.</p>
      <a href="#agency-monthly" data-yearly-href="#agency-yearly">Choose Agency</a>
      <ul>
        <li>Unlimited websites</li>
        <li>1 TB of storage</li>
        <li>Reply within one hour</li>
        <li>Unlimited team members</li>
      </ul>
    </article>
  </rolling-pricing-table>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/rolling-pricing-table.min.js"></script>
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

`npm i cycloto` then `import "cycloto/rolling-pricing-table"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/rolling-pricing-table.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `padding` | number | `28` | px space inside each card |
| `radius` | number | `24` | px rounded corners |
| `gap` | number | `16` | px space between the cards |
| `price-size` | number | `56` | px size of the prices |
| `name-size` | number | `20` | px size of the plan names |
| `text-size` | number | `16` | px size of all other text |
| `speed` | number | `0.8` | seconds the digits roll |
| `heading-level` | number | `3` | heading level of the plan names for screen readers |
| `period` | text | `"monthly"` | what shows first: monthly or yearly |
| `yearly-price` | text | `"month"` | what your yearly prices mean: month = per month when paid yearly, year = the total for a year |
| `monthly-label` | text | `"Monthly"` | switch |
| `yearly-label` | text | `"Yearly"` |  |
| `save-text` | text | `"Save {percent}%"` | on the switch. Empty = hidden |
| `save-up-to-text` | text | `"Save up to {percent}%"` | on the switch, when the plans save different amounts |
| `month-text` | text | `"/month"` | after the price |
| `year-text` | text | `"/year"` |  |
| `monthly-note` | text | `"Billed monthly"` | under the price |
| `yearly-note` | text | `"{total} billed yearly"` | {total} is worked out from your price |
| `yearly-total-note` | text | `"About {month} a month"` | used instead when yearly-price is "year". {month} is worked out too |
| `theme` | text | `"light"` | light, dark or auto (follows the visitor's device) |
| `card-color` | text | `""` | colours are optional: empty = the theme's own colour |
| `text-color` | text | `""` |  |
| `muted-color` | text | `""` | descriptions, notes and features |
| `featured-color` | text | `""` | the recommended card |
| `featured-text-color` | text | `""` |  |
| `featured-muted-color` | text | `""` |  |
| `glow-color` | text | `""` | light on the recommended card |
| `font-family` | text | `"inherit"` |  |
| `switch` | true / false | `true` | show the monthly/yearly switch |
| `glow` | true / false | `true` | light that follows the mouse on the recommended card |
| `featured-first` | true / false | `true` | on phones, show the recommended plan first |
| `roll-in` | true / false | `true` | prices count up the first time they scroll into view |
| `animate` | true / false | `true` |  |
