# Framer code components

Native Framer versions with property controls (colours, sizes, speeds and images in the right-hand panel).

| File | Component |
|---|---|
| `BlurScrollText.tsx` | Blur Scroll Text |
| `CoverflowSlider.tsx` | 3D Coverflow Slider |
| `CurvedLensMarquee.tsx` | Curved Lens Marquee (CMS-ready) |
| `EdgeBlurCarousel.tsx` | Edge Blur Carousel |
| `ImageBurstGallery.tsx` | Image Burst Gallery |
| `HoverButton.tsx` | Hover Button (6 hover effects: Text Roll, Cursor Fill, Magnetic, Arrow Slide, Spotlight, Letter Wave) |
| `CardHover.tsx` | Card Hover Effects (3D tilt, spotlight border, lift and reveal, flip, layer parallax, gradient border; built-in card or your own; same behavior as `src/card-hover.js`, written separately, so change both together) |
| `ImageMouseTrail.tsx` | Image Mouse Trail |
| `LiquidGlassLens.tsx` | Liquid Glass Lens (liquid glass cursor: real refraction in Chrome/Edge, frosted glass in Safari/Firefox) |
| `SpotlightOverlay.tsx` | Spotlight Overlay (a layer for any section: shade with a soft light that follows the cursor, blur in the dark, custom cursors, moves by itself on phones; web version in `src/spotlight-overlay.js`) |
| `ScrollExpandGallery.tsx` | Scroll Expand Gallery (photos and videos grow from a small card to full screen; scroll or auto play) |
| `ScrollRevealGallery.tsx` | Scroll Reveal Gallery (scroll or auto play, images and videos) |
| `StackSpreadGallery.tsx` | Stack Spread Gallery |
| `StickyNavbar.tsx` | Sticky Navbar (floating or full-width on scroll, hide on scroll, full-screen mobile menu) |
| `ParticleHero.tsx` | Particle Hero (your image drawn with thousands of glowing dots: assembles on load, the mouse pushes them aside, click shock wave, breaks into dust on scroll; add your own text layers on top) |
| `AnimatedBackground.tsx` | Animated Background (five moving backgrounds: silk, aurora, liquid, grid and dots; mouse glow, faded edges, grain; same shaders as `src/animated-background.js`, so change both together) |
| `ExpandingBentoGrid.tsx` | Expanding Bento Grid (tiles grow to fill the grid and show more; four tile sizes that always fit without gaps; images, videos or colors; same engine as `src/expanding-bento-grid.js`, so change both together) |
| `CardToss.tsx` | Card Toss (a fanned pile of cards that are tossed aside one by one as you scroll; images, videos and links; same motion as `src/card-toss.js`, written separately, so change both together) |
| `CurtainFooter.tsx` | Curtain Footer (the page lifts like a curtain and uncovers the footer while a huge name rises letter by letter; ready-made footer or your own; same engine as `src/curtain-footer.js`, so change both together) |
| `DayNightToggle.tsx` | Day & Night Toggle (dark mode for the whole site: drag the sun and night spreads over the page, 4 click effects, 5 looks; Auto Dark makes dark versions of your color styles; same styles and color math as `src/day-night-toggle.js`, so change both together) |
| `DayNightImage.tsx` | Day & Night Image (one image for light, one for dark; follows the Day & Night Toggle) |
| `MorphingMenu.tsx` | Morphing Menu (hamburger button morphs into a side panel, hover images in a preview card) |
| `LiveCMSSearch.tsx` | Live CMS Search (search bar and category pills that filter a CMS Collection List; name the card layer "Search Item") |
| `CMSDropdownFilter.tsx` | CMS Dropdown Filter (dropdown menus that filter and sort a CMS Collection List; name the card layer "Filter Item"; bottom sheet on phones; same engine as `src/cms-dropdown-filter.js`, so change both together) |
| `FAQHelpCenter.tsx` | FAQ Help Center (searchable FAQ accordion: the open question separates into its own card, a link to every answer, categories; typed questions or a CMS Collection List with the card layer named "FAQ Item"; same engine as `src/faq-help-center.js`, so change both together) |
| `RollingPricingTable.tsx` | Rolling Pricing Table (monthly/yearly switch, digits roll to the new price, savings and yearly total worked out, light on the recommended plan, a solid or glow fill per card; same engine as `src/rolling-pricing-table.js`, so change both together) |
| `GlowPathTimeline.tsx` | Glow Path Timeline (a line of light follows the scroll, dates roll, cards slide in, one or two sides, solid or glow cards; same engine as `src/glow-path-timeline.js`, so change both together) |
| `DotMatrixRippleText.tsx` | Dot Matrix Ripple Text (headline drawn in dots that ripple away from the mouse in rainbow streaks; any font, fit width or fixed size, touch auto-play) |
| `ZoomLightbox.tsx` | Zoom Lightbox (images grow from their spot to full screen; pinch, scroll and double-tap zoom; swipe to move or close; videos, captions, thumbnails, blurred backdrop; Page mode opens a CMS Collection List) |
| `ShowreelPlayer.tsx` | Showreel Player (silent preview loop, a label that follows the mouse, the full video opens in a lightbox or in place; skip buttons, volume slider, full screen; upload, YouTube or Vimeo; same behavior as `src/showreel-player.js`, written separately, so change both together) |
| `StepByStepForm.tsx` | Step by Step Form (multi-step contact form on a glass card; answers go to the On Submit event) |
| `StickyParallaxSlider.tsx` | Sticky Parallax Slider |

## How to add one to your Framer project

1. In Framer, open **Assets → Code → New code file** and name it after the component.
2. Replace everything in the file with the contents of the `.tsx` file from this folder.
3. Save, then drag the component onto the canvas and adjust it in the right-hand panel.

Every other component works in Framer through an **Embed** element: paste the example from its page in [`docs/`](../docs).

Video walkthroughs: [cycloto.com/tutorials](https://cycloto.com/tutorials)
