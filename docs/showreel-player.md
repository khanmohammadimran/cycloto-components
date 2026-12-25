# Showreel Player

A video player for showreels, product films and hero videos. A short silent clip loops on the page and a "Play reel" label follows the mouse. One click opens the full video with sound, in a lightbox or right in place, with controls in your own colors: play, skip back and forward, a progress bar and volume you can drag, and full screen. Works with video files, YouTube and Vimeo. No libraries needed. The preview only loads near the screen and pauses off screen. The full video only loads when someone clicks, so a long film does not slow down the page. YouTube and Vimeo links use their own controls. Accessibility: works with the keyboard (Space or K to play, arrows to skip, M for sound, F for full screen, Escape to close). With "Reduce motion" turned on the preview is a still picture and the label stays in the center.

**Live demo:** [cycloto.com/components/framer-video-player](https://cycloto.com/components/framer-video-player)

## Add it to your website

**1. Copy the code** with the copy button in the top-right corner of the box below.

```html
<!-- Showreel Player by Cycloto · https://cycloto.com -->
<!-- video = the short silent clip that loops on the page. Keep it small (about 2 MB). -->
<!-- full = the video that opens with sound: a .mp4 link, YouTube or Vimeo. Delete the line to play the same clip. -->
<!-- All settings are optional: delete any line to use its default. -->
<style>
  .reel{box-sizing:border-box;padding:clamp(24px,6vw,96px) clamp(16px,4vw,64px);background:#0A0A0A}
  .reel showreel-player{max-width:1200px;margin:0 auto}
</style>

<section class="reel">
  <showreel-player
    video="https://framerusercontent.com/assets/nMJO5J1qFKVqVr2eyvxq9uXTI.mp4"
    full="https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4"
    label="Play reel"
    shape="pill"
    open-in="lightbox"
    skip="5"
    accent="#FFFFFF"
    radius="20">
  </showreel-player>
</section>
<script src="https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/showreel-player.min.js"></script>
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

`npm i cycloto` then `import "cycloto/showreel-player"`, or load `https://cdn.jsdelivr.net/npm/cycloto@0.1/dist/showreel-player.min.js`. Works in React, Vue, Svelte and anything else that renders HTML.

## Settings

All settings are optional HTML attributes.

| Attribute | Type | Default | What it does |
|---|---|---|---|
| `skip` | number | `5` | seconds the back and forward buttons jump |
| `auto-hide` | number | `2.5` | seconds before the controls hide when the mouse stops |
| `radius` | number | `20` | px, rounded corners of the preview |
| `player-radius` | number | `16` | px, rounded corners of the video in the lightbox |
| `label-size` | number | `15` | px, text size of the label |
| `circle-size` | number | `112` | px, size of the label when shape is "circle" |
| `video` | text | `""` | link to the silent preview clip (.mp4 or .webm); empty = demo clip |
| `full` | text | `""` | the video that plays after the click: a file, YouTube or Vimeo link; empty = same as the preview |
| `poster` | text | `""` | image shown while the video loads |
| `ratio` | text | `"16/9"` | shape of the preview, or "auto" to use the height you give the tag |
| `fit` | text | `"cover"` | "cover" fills the frame, "contain" shows the whole picture |
| `open-in` | text | `"lightbox"` | "lightbox" opens over the page, "inline" plays in place |
| `label` | text | `"Play reel"` | text on the label; empty = only the icon |
| `label-move` | text | `"follow"` | "follow" the mouse or stay in the "center" |
| `shape` | text | `"pill"` | "pill" or "circle" |
| `label-fill` | text | `"#FFFFFF"` | label background color |
| `label-color` | text | `"#000000"` | label text and icon color |
| `accent` | text | `"#FFFFFF"` | color of the progress and volume bars |
| `controls-color` | text | `"#FFFFFF"` | color of the buttons and time |
| `backdrop` | text | `"rgba(0,0,0,.92)"` | color behind the lightbox |
| `font` | text | `"inherit"` | font family of the label |
| `show-icon` | true / false | `true` | play icon on the label |
| `hide-cursor` | true / false | `true` | hide the mouse pointer while the label follows it |
