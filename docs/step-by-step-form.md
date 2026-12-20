# Step by Step Form

A multi-step contact form that asks one question at a time, on a frosted glass card over an animated shader, image, video or plain color. A progress bar shows how far visitors are, pick-one cards move on by themselves, and a thank-you screen greets them by name. Seven question types: pick one, pick many, short answer, long answer, email, phone and contact details. Add your questions as child elements (see the example), or leave them out to get a ready-made project enquiry. Set "action" to a Formspree, Getform, Basin, Make or Zapier link to receive the answers by email or in a sheet. Every send also fires a "step-form-submit" event with the answers, for your own code. No libraries needed. Keyboard: Enter goes to the next step, arrow keys move between options, Ctrl/Cmd + Enter sends a long answer. Uses real radio buttons and checkboxes, and announces errors and the step to screen readers.

**Live demo:** [cycloto.com/components/framer-multi-step-form](https://cycloto.com/components/framer-multi-step-form)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Step by Step Form by Cycloto · https://cycloto.com -->
<!-- 1. To get the answers by email, make a free form at formspree.io (or Getform, Basin, Make, Zapier) and paste its link into action="". -->
<!-- 2. Edit the questions below. Each <div> is one step. data-type is one of: -->
<!--    single (pick one), multi (pick many), text (short answer), message (long answer), email, phone, details (name + email). -->
<!--    data-name is the field name you'll see in the email. Add data-required="false" to make a step optional. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  step-by-step-form:not(:defined){display:block;min-height:100vh;background:#04050B}
</style>

<step-by-step-form
  action=""
  background="silk"
  shader-color-1="#2440FF" shader-color-2="#7B5CFF" shader-color-3="#00B8FF"
  submit-text="Send message"
  success-title="Thanks, {name}!">
  <div data-type="single" data-name="service"
    data-question="What can we help you with?"
    data-subtitle="Pick the one that fits best."
    data-options="Website, Branding, Product design, Something else"></div>
  <div data-type="single" data-name="budget"
    data-question="What's your budget?"
    data-subtitle="A rough range is fine."
    data-options="Under $5k, $5k – $15k, $15k – $50k, $50k+"></div>
  <div data-type="message" data-name="message"
    data-question="Tell us about your project"
    data-subtitle="Goals, timeline, links: anything that helps."
    data-placeholder="We're launching a new product and need…"></div>
  <div data-type="details"
    data-question="How can we reach you?"
    data-subtitle="We'll reply within one business day."
    data-ask-phone="false" data-ask-company="true"></div>
</step-by-step-form>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/step-by-step-form.min.js"></script>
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

`npm i cycloto` then `import "cycloto/step-by-step-form"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/step-by-step-form.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `card-width` | number | `560` | px widest the glass card gets |
| `card-padding` | number | `40` | px space inside the card |
| `card-padding-phone` | number | `22` | px space inside the card on phones |
| `radius` | number | `28` | px rounded corners of the card (fields and cards use about half) |
| `blur` | number | `28` | px frosted glass blur behind the card (0 = none) |
| `shine` | number | `0.12` | 0 to 0.4, the soft light along the card's top edge |
| `title-size` | number | `28` | px size of each question |
| `font-size` | number | `15` | px size of the other text (fields never go below 16px so phones don't zoom) |
| `title-weight` | number | `600` | boldness of the questions |
| `outer-padding` | number | `48` | px space around the card |
| `outer-padding-phone` | number | `16` | px space around the card on phones |
| `shader-speed` | number | `1` | 0 to 4, how fast the shader moves |
| `shader-scale` | number | `1` | 0.3 to 3, size of the shader shapes |
| `shader-strength` | number | `1` | 0 to 1, how much color the shader shows |
| `shader-grain` | number | `0.5` | 0 to 1, film grain |
| `action` | text | `""` | where answers are sent, e.g. your Formspree link (empty = only the step-form-submit event) |
| `format` | text | `"json"` | json or form (form data), whichever your form service expects |
| `subject` | text | `"New enquiry from your website"` | email subject (sent as _subject, used by Formspree and others) |
| `background` | text | `"silk"` | silk, aurora or liquid (animated shaders), image, video, color or none |
| `shader-base` | text | `"#04050B"` | darkest shader color |
| `shader-color-1` | text | `"#2440FF"` |  |
| `shader-color-2` | text | `"#7B5CFF"` |  |
| `shader-color-3` | text | `"#00B8FF"` |  |
| `shader-quality` | text | `"medium"` | low, medium or high (lower is lighter on phones) |
| `image` | text | `""` | background image link (also the video's poster) |
| `video` | text | `""` | background video link (MP4 or WebM) |
| `bg-color` | text | `"#0B0C12"` | background when background="color" |
| `dim` | text | `"rgba(0, 0, 0, 0)"` | darkens the background so text stays readable |
| `card-tint` | text | `"rgba(16, 18, 30, 0.42)"` | glass card color |
| `card-border` | text | `"rgba(255, 255, 255, 0.14)"` | glass card edge |
| `text-color` | text | `"#FFFFFF"` |  |
| `muted-color` | text | `"rgba(255, 255, 255, 0.62)"` | subtitles, labels and the step counter |
| `button-color` | text | `"#FFFFFF"` |  |
| `button-text-color` | text | `"#08090F"` |  |
| `field-color` | text | `"rgba(255, 255, 255, 0.06)"` |  |
| `border-color` | text | `"rgba(255, 255, 255, 0.14)"` | fields, option cards and the Back button |
| `focus-color` | text | `"rgba(255, 255, 255, 0.7)"` |  |
| `option-color` | text | `"rgba(255, 255, 255, 0.05)"` | option cards |
| `option-hover-color` | text | `"rgba(255, 255, 255, 0.09)"` |  |
| `option-selected-color` | text | `"rgba(255, 255, 255, 0.16)"` |  |
| `selected-border-color` | text | `"rgba(255, 255, 255, 0.75)"` |  |
| `progress-color` | text | `"#FFFFFF"` |  |
| `error-color` | text | `"#FF8A9B"` |  |
| `font-family` | text | `"inherit"` |  |
| `step-text` | text | `"Step {n} of {total}"` | {n} and {total} are replaced |
| `back-text` | text | `"Back"` |  |
| `next-text` | text | `"Continue"` |  |
| `submit-text` | text | `"Send message"` |  |
| `sending-text` | text | `"Sending…"` |  |
| `enter-hint` | text | `"or press Enter ↵"` | empty = hidden |
| `name-label` | text | `"Your name"` |  |
| `name-placeholder` | text | `"Jane Smith"` |  |
| `email-label` | text | `"Email"` |  |
| `email-placeholder` | text | `"you@company.com"` |  |
| `phone-label` | text | `"Phone (optional)"` |  |
| `phone-placeholder` | text | `"+1 555 000 0000"` |  |
| `company-label` | text | `"Company (optional)"` |  |
| `company-placeholder` | text | `"Company name"` |  |
| `required-message` | text | `"Please fill this in."` |  |
| `choose-message` | text | `"Please choose an option."` |  |
| `email-message` | text | `"Please enter a valid email address."` |  |
| `phone-message` | text | `"Please enter a valid phone number."` |  |
| `error-message` | text | `"Something went wrong. Please try again."` |  |
| `success-title` | text | `"Thanks, {name}!"` | {name} becomes their first name |
| `success-text` | text | `"Your message is on its way. We'll get back to you within one business day."` |  |
| `success-button` | text | `"Send another"` | empty = no button |
| `auto-next` | true / false | `true` | pick-one cards go to the next step on click |
| `full-screen` | true / false | `true` | at least as tall as the screen |
| `shadow` | true / false | `true` | soft shadow under the card |
| `animate` | true / false | `true` | step slides, the growing card and the moving shader |
