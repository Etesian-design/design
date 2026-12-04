# Iconography

## N9 style (reference)

- Toolbar/tool icons: monochrome, thin, outline-based, ~32 n9px (21 CSS px) in a 48 CSS px target,
  white on the dark toolbar. Icons only, no labels (labels appeared as text tabs instead).
- App icons: full-colour artwork on a squircle; 80 n9px.
- Sizes: xlarge 6.4mm, large 4.8mm, default 3.2mm, small 2.4mm, xsmall 1.8mm.

The original N9 icon files are Nokia's and are **not included**.

## Etesian icon set (EXT, original, AGPL-3.0-only)

`src/components/icons.ts` contains 67 original icons drawn for this project on a 24 x 24 grid with a
2px round stroke, chosen to echo the N9's light outline look. Use with `<HdIcon name="back" />`.

Rules:
- One stroke weight (2px at 24px). Scale the whole icon; don't vary stroke.
- `currentColor` only; icons inherit text colour.
- Decorative icons are `aria-hidden`; meaningful icons need `label` (or the parent control needs `aria-label`).
- App icons: put a glyph on an accent-coloured squircle (`HdAppIcon icon="phone" color="#62B700"`) or supply your own artwork.

Alternative: any outline set with a similar weight (e.g. Lucide, ISC licence; Tabler, MIT) works with
`HdIcon` if you register its paths in `icons`; credit the licence.

App icon tiles are lit (top-lit emboss) by default: see [Icon lighting](06b-icon-lighting.md).

## Example app icons

The Storybook page **OS/App icons: examples** shows twelve app icons drawn the way these rules ask. They are
examples, not the icon set and not a set to copy as it is. They come from the Reversal icon theme (GPL-3.0,
`src/icon-examples/`), and their style is closer to Samsung's than to Nokia's. The N9's own artwork, and packs
drawn in its spirit such as Meeye, remain the standard to aim for.

What the examples show:
- The object takes over the squircle instead of sitting in it like a font glyph. It can be large and run off an edge,
  as Contacts' shoulders run off the bottom.
- An object that is the tile, such as a calendar page or a note, fills the tile and keeps its own colour. It is lit from
  above without the hue shift (`--hd-icon-top` and `--hd-icon-bottom`).
- Every tile is lit from above, with the same lighting as the rest of the system.
