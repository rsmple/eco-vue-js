# Illustrations

Living plan for empty and restricted state pictures. The consumer-facing approach and rules are on the docs page (`src/components/Illustration/docs/illustration.md`); this file keeps why they are what they are, and how to change them. Decisions go in [Decisions](#decisions) with a date; update the status table as work lands.

| Part | Status |
| --- | --- |
| Inks (`w-illustration` in `tailwind-base/css/illustrations.css`) | done — shades 1–3, tone-lit/mid/deep |
| Canvas and badge (`WIllustration`, `WIllustrationBadge`) | done — `paint` gradients, badge `icon` prop and glyph slot |
| Docs examples (garden domain) | done — empty bed, private greenhouse, healthy plant |
| Consumers | not started — each app draws its own domain pictures |

## Goals

- Pictures follow light and dark mode, cards and any generated theme with no separate assets: every color is a theme role.
- Mostly shades, one accent. The accent comes from `semanticType`, so a picture changes meaning without being redrawn.
- The kit ships the means, not the pictures. Ready-made pictures would make every app look the same; the docs' garden pictures are examples of the approach only.
- A picture is a scene (where) and a badge (which state). One scene serves several states by swapping the badge's icon and tone.

Non-goals: spot art for marketing pages, animation, raster detail.

## Model

- **Shades** are `--w-text-accent` mixed into `--w-surface`, stronger in dark mode, where small steps read weaker. They follow a card that re-maps `--w-surface`.
- **Tone ramp**: `--w-tone-mid` is the tone held in a lightness band per mode (light 0.50–0.76, dark 0.46–0.58, chroma ×0.85 in dark); `lit` and `deep` are ±0.13/0.14 lightness from it. Fixed steps keep the lit/mid split visible for both pale and saturated tones.
- **Tone map** (`models/illustrationTone.ts`): `semanticType` → `tone-*` utility on the canvas root. `SECONDARY` maps to `tone-description`, a grey.
- **Gradients** are defined once per canvas with `useId()` ids and handed out through the `paint` slot prop.
- **Badge**: a 20-radius `tone-soft` halo, a 14-radius `tone-fill` disc, and a kit icon at 18 units with its stroke forced to 3 (`*:stroke-3`), or a custom glyph in the slot.
- **Geometry**: 160×120 canvas, 2:1 isometric, light from the upper left, faces in shade-1 (top), shade-2 (toward the light), shade-3 (away).

## Adding something new

Work from a drawing that needs it, never from a list of possible inks. Each change comes with the example that shows it.

1. **Try what exists**: another scene, icon or tone. Most requests are a new picture, which belongs in the app.
2. **New ink**: add the variable to `@utility w-illustration` and its `--color-*` to `@theme inline` in `illustrations.css`, derived from theme roles only. Add it to the `Inks` example and to the ink table on the docs page, and describe it in the file's doc comment.
3. **New gradient**: add the `<linearGradient>`/`<radialGradient>` to `WIllustration`, the key to `paint` and to `IllustrationPaint` with a line in its doc comment, the `Inks` example's union, and the ink table.
4. **New badge or canvas option**: a prop with JSDoc, then `npm run docs:generate` for the API tables.
5. **New pattern** (a new kind of light, a new way to build a scene): add or change a garden picture in `docs/examples/parts/` that uses it, and write the rule under the approach or the drawing rules.
6. **Check**: run the docs dev server and `node build/illustration-sheet.ts`, and look at `test-results/illustration-sheet/sheet.png`: every picture in light, dark and a card, in 10 themes, plus the hero in every `semanticType`. Look for parts that disappear in a card, a tone that glares in dark mode, and a lit/mid split that vanishes for pale tones.
7. **Gate**: `npx vue-tsc --build --force`, `npx eslint src/components/Illustration`, `npm run docs:generate`. Then add a line to [Decisions](#decisions).

## Decisions

- 2026-11-28 — The kit ships primitives and example pictures only, no picture library; apps draw from their own domain.
- 2026-11-28 — Shades are mixes of text into surface, not palette greys, so they follow cards and themes.
- 2026-11-29 — Accent as solid material (lit/mid/deep) and as light (`beam`, rings, dashed marks), not as translucent washes over everything: washes made the hero look off and muddy. `wash` and `glow` stay, for rare tinted glass.
- 2026-11-29 — Flat vector only: no blur, soft shadows, outer glows or text. Tried against a raster reference with rich detail; the detail did not survive small sizes.
- 2026-11-29 — The tone ramp is clamped per mode: unclamped, bright tones (lime, yellow) glared on dark pages and the lit side lost its split.
- 2026-11-29 — One projection for every picture, 2:1 isometric. A front view mixed with an isometric side looked rotated.
- 2026-11-30 — The badge takes a kit `icon`; every picture exposes `semanticType` and `icon` with defaults. The state is never drawn into the scene (the greenhouse's pressed-in lock became a badge).
- 2026-11-30 — Neutral scenes are material: frosted glass is `fill-surface-raised/40` over `fill-line` silhouettes, not a tinted wash.

## Open questions

- In light mode inside a card the greenhouse's glass is pale; stronger outlines may be needed for glass scenes at `w-16`.
- The kit's 1.5-stroke icons forced to 3 look heavy at card size for detailed icons like `IconLock`. A lighter badge stroke for detailed icons is an option if more appear.
