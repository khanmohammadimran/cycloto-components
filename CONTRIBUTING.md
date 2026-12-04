# Contributing

Thanks for helping. Small fixes and big ideas are both welcome.

## Setup

```bash
npm install
npm run demo   # http://localhost:4173/demo/
```

Edit a file in `src/`, run `npm run build`, and refresh the demo.

## How a component is built

Every component is one self-contained file in `src/` that defines a custom element. Keep these rules so they stay drop-in:

- **No dependencies.** Plain JavaScript only, wrapped in `;(function () { … })()`.
- **Settings at the top** in `NUM`, `STR` / `TEXT` and `BOOL` objects, one per line with a `// comment`. The docs in `docs/` are generated from these, so the comment *is* the documentation.
- **Shadow DOM** for styles, and `<img>` children for content.
- **Guard** with `if (customElements.get("tag-name")) return` so loading twice is safe.
- Respect `prefers-reduced-motion` and stop work when the element is off screen.
- Clean up listeners, observers and animation frames in `disconnectedCallback`.

## Adding a new component

1. Add `src/your-component.js` and `examples/your-component.html`.
2. Run `npm run build`. This updates `src/index.js`, `dist/`, `docs/` and the demo page.
3. Add a row to the table in `README.md`.
4. Open a pull request with a short screen recording or GIF.

## Reporting a bug

Open an issue with the browser, the component, your settings and, if you can, a link or CodePen showing the problem.
