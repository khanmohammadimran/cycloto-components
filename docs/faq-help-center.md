# FAQ Help Center

An FAQ that helps people find the answer. Questions sit together as one smooth block; the one you open separates into its own floating card. Visitors can search in their own words (small typos are fine), the best answer opens and the words they typed are highlighted. Every answer has its own link: send it and the page opens with that question already open. Categories are built from your questions, and when nothing matches visitors see your contact button instead of a dead end. Write the questions as normal HTML, or point "source" at a CMS list from Webflow, WordPress, Shopify, Squarespace or Framer. The questions stay normal page content that Google can read. No libraries needed. Keyboard: Tab, Enter, Space, arrow keys, Home, End. Escape clears the search. Events: "faq-open" (detail: question, id) and "faq-search" (detail: query, count).

**Live demo:** [cycloto.com/components/framer-faq-accordion](https://cycloto.com/components/framer-faq-accordion)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- FAQ Help Center by Cycloto · https://cycloto.com -->
<!-- 1. Write each question as <details>: the question goes in <summary>, the answer below it. -->
<!-- 2. data-category makes the category buttons. data-keywords adds extra words people may search for. -->
<!-- 3. An id gives the answer a short link of its own: yoursite.com/help#refunds -->
<!--    Questions in a CMS list? Add source=".faq-item" and mark the texts inside with data-question, data-answer and data-category. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  faq-help-center{display:block;max-width:760px;margin:0 auto}
  faq-help-center:not(:defined) details{padding:20px 24px;background:#F5F5F7}
  .faq-demo{padding:80px 24px;background:#FFFFFF;font-family:system-ui,sans-serif;color:#1D1D1F}
  .faq-demo h2{max-width:760px;margin:0 auto 32px;font-size:clamp(32px,5vw,48px);font-weight:600;letter-spacing:-0.03em;line-height:1.1}
</style>

<div class="faq-demo">
  <h2>How can we help?</h2>
  <faq-help-center
    open="1"
    contact-link="mailto:hello@example.com?subject={query}"
    theme="light">

    <details id="refunds" data-category="Billing" data-keywords="money back return">
      <summary>Can I get a refund?</summary>
      <p>Yes. If it’s not right for you, ask within 30 days of your purchase and we’ll refund the full amount.</p>
      <p>The money goes back to the card you paid with, usually within five working days.</p>
    </details>
    <details id="cancel" data-category="Billing" data-keywords="stop subscription">
      <summary>How do I cancel my plan?</summary>
      <p>Open <strong>Settings → Plan</strong> and choose <strong>Cancel plan</strong>. You keep access until the end of the month you paid for.</p>
    </details>
    <details id="invoice" data-category="Billing" data-keywords="receipt tax vat">
      <summary>Where can I find my invoices?</summary>
      <p>Every invoice is in <strong>Settings → Billing</strong>, ready to download as a PDF. We also email one after each payment.</p>
    </details>
    <details id="delivery-time" data-category="Shipping" data-keywords="arrive package parcel">
      <summary>How long does delivery take?</summary>
      <p>Orders leave our studio within one working day. After that:</p>
      <ul><li>Europe: 2 to 4 days</li><li>North America: 4 to 6 days</li><li>Everywhere else: 6 to 10 days</li></ul>
    </details>
    <details id="track-order" data-category="Shipping" data-keywords="where is my package">
      <summary>How do I track my order?</summary>
      <p>We email a tracking link as soon as your order ships. You can also find it under <strong>Orders</strong> in your account.</p>
    </details>
    <details id="change-address" data-category="Shipping">
      <summary>Can I change the delivery address?</summary>
      <p>Yes, until the order ships. Send us your order number and the new address, and we’ll update it.</p>
    </details>
    <details id="reset-password" data-category="Account" data-keywords="login forgot sign in">
      <summary>I forgot my password. What now?</summary>
      <p>Choose <strong>Forgot password</strong> on the sign-in page and we’ll email you a link to set a new one. It works for one hour.</p>
    </details>
    <details id="team" data-category="Account" data-keywords="users members invite">
      <summary>Can I share my account with my team?</summary>
      <p>Yes. Invite up to five people from <strong>Settings → Team</strong>. Everyone gets their own sign-in, and you choose what they can change.</p>
    </details>
  </faq-help-center>
</div>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/faq-help-center.min.js"></script>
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

`npm i cycloto` then `import "cycloto/faq-help-center"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/faq-help-center.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `open` | number | `1` | question that starts open (0 = none) |
| `padding` | number | `24` | px space inside each row |
| `radius` | number | `20` | px rounded corners |
| `gap` | number | `12` | px space around the open card |
| `question-size` | number | `17` | px size of the questions |
| `answer-size` | number | `16` | px size of the answers |
| `speed` | number | `0.5` | seconds the card takes to separate |
| `scroll-offset` | number | `100` | px kept free above an answer opened from a link (height of a sticky navbar) |
| `heading-level` | number | `3` | heading level of the questions for screen readers |
| `source` | text | `""` | empty = the questions inside the tag. Or a CSS selector of each item in a CMS list elsewhere on the page, e.g. ".faq-item". That list is then hidden |
| `source-question` | text | `"[data-question]"` | where the question is inside each CMS item |
| `source-answer` | text | `"[data-answer]"` | where the answer is |
| `source-category` | text | `"[data-category]"` | where the category is (optional) |
| `placeholder` | text | `"Search for an answer"` |  |
| `all-label` | text | `"All"` | first category |
| `count-text` | text | `"{count} answers"` | shown while searching |
| `count-one-text` | text | `"1 answer"` |  |
| `copy-text` | text | `"Copy link"` | under every open answer. Empty = no button |
| `copied-text` | text | `"Link copied"` |  |
| `contact-title` | text | `"Still need help?"` |  |
| `contact-text` | text | `"Send us a message and we’ll get back to you."` |  |
| `contact-button` | text | `"Contact us"` | empty = no button |
| `contact-link` | text | `"/contact"` | a page, or mailto:you@site.com. {query} is replaced with what the visitor searched for |
| `empty-title` | text | `"No answer for “{query}”"` | when nothing matches |
| `clear-text` | text | `"Clear search"` |  |
| `theme` | text | `"light"` | light, dark or auto (follows the visitor's device) |
| `row-color` | text | `""` | colours are optional: empty = the theme's own colour |
| `open-color` | text | `""` | the open card |
| `question-color` | text | `""` |  |
| `answer-color` | text | `""` |  |
| `line-color` | text | `""` | thin lines between the rows |
| `button-color` | text | `""` | contact button and selected category |
| `button-text-color` | text | `""` |  |
| `highlight-color` | text | `""` | behind the words that match the search |
| `font-family` | text | `"inherit"` |  |
| `search` | true / false | `true` | show the search field |
| `categories` | true / false | `true` | show the category buttons |
| `multiple` | true / false | `false` | several answers can be open at once |
| `open-best` | true / false | `true` | open the best answer while searching |
| `contact` | true / false | `true` | show the contact row under the questions (it always shows when nothing matches) |
| `shadow` | true / false | `true` | soft shadow under the open card |
| `animate` | true / false | `true` |  |
