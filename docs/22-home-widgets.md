# Home widgets (Belle style)

Etesian's widgets, in the style of the Belle widgets: glossy panels with lit squircles, the same on the phone's home screen and on the desktop. Sizes are dp, which map 1:1 to CSS px at this scale. Every widget is live in Storybook under *OS / Belle widgets*. The screenshots of real Belle phones (`screenshots/review/belle-*`) decide how a classic widget looks; where this page and a screenshot disagree, the screenshot is right.

## Grid

- 4 columns; cell = screen width / 4 (90px on a 360px screen). 6px gap round every widget, so a widget is `n × 90 − 12` px (1×1 = 78, 2×1 = 168 × 78, 4×2 = 348 × 168, 4×3 = 348 × 258).
- Each widget declares a default size (targetCell), a minimum and a resize mode, copied from the launcher's provider xml
  (`src/shell/widgets/belleSizes.ts`: `SIZE`, `MIN`, `RESIZE`; cells = ceil(dp / 90), minResize before min). Sizes
  outside them are clamped; resizing snaps to whole cells, up to 4 × 8.
- **Content follows the size.** The widget is a size container clipped to its box: type, dials and art scale with it
  (cqw / cqh with clamp()), and the smallest sizes drop secondary lines (the LCD date and long dates below 300px, shortcut
  labels, the 1 × 1 Wi-Fi switch's side). Nothing may spill out: `npm run belle-overflow` checks every kind at every
  allowed size in the built Storybook.

| Widget | Cells | Body |
| --- | --- | --- |
| Switch (Wi-Fi, Bluetooth, data, Silent, Flight, VPN, 3G) | 1×1 | 72×82 metal squircle cap in a well: up over a blue glow with a blue glyph when on, down with a light grey glyph when off (belle-ref7, ref9) |
| Wi-Fi / FM radio switch | 2×1 | the same metal cap with a power glyph, green when on, standing out of a dark pill; Wi-Fi: a round green count on its corner (belle-ref2) |
| Switches row | 4×1 | four metal caps, labels 13px |
| Data usage | 1×1 | dark squircle in a solid blue ring, the amount thin, "MB USED" (belle-ref9) |
| Today / Agenda | 4×1 / 4×3 | white paper, two binder rings over the top edge, a black backing above and below; Agenda: cyan bar the full height of a row, "Create new event" at the end of the list (belle-ref1, ref7) |
| Notes | 4×2 | yellow paper a little wider at its foot, a paler heading band, sheet edges, a black bar with ▲ ▼ + delete (belle-ref9) |
| Analog / big / gear clock | 2×2 / 4×3 / 4×3 | near black faces; the big one with a light top rim, the day, and a blue second hand (belle-ref2, ref10, ref11) |
| Flip / LCD / word clock | 4×2 | two black tiles drawn in at the hinge / dark frame, green digits in recessed boxes / text only (belle-ref1, ref10, ref11) |
| Web / contact shortcut | 2×2 | picture as is, name on a dark strip |
| Weather | 4×2 | smoky glass from 34px down, the icon breaking out above, the place on a tab at the bottom edge (belle-ref6) |
| RSS (one site) | 4×3 | 52px amber to red header with the time, white rows with orange squircles (belle-ref8) |
| Music (small) | 4×2 (status menu block 4×1.5) | black panel with a curved lip, framed square art on the left rising above its top edge, title, round previous / play / next (belle-ref7). Also the status-menu music block |
| Music (large, `music-large`) | 4×3 | framed square art standing up out of the same panel over the round buttons (belle-music-widget-large); empty state "Go to Music library" |
| Modern set (clock, calendar, feeds, music, weather, shortcuts) | 4×1 – 4×2 | one translucent black panel; the two clocks stand straight on the wallpaper |

## Materials

Every colour below is a token: `--hd-belle-*` (tokens.json `belle`: glass, pill, paper, panel, state, accent, placeholder).

- Everything is **lit from the top**: each body is a top → bottom gradient, light at the top, with a darker 1–1.5px rim and often a short white sheen over the top 30–40px.
- Weather glass: `#5A5B56 → #454641 → #3F403B` at 94%, a light line along the top. Music panel: `#404042 → #1F1F1F → #0E0E0E`.
- Dark pill: `#4A4A4A → #2B2B2B`, a hard step to `#1A1A1A → #0C0C0C` in the middle, 1px `#0A0A0A` rim.
- Paper: `#FFFFFF → #E6E6E8`, 1px `#BDBDC0` rim, a dark backing showing below; text `#1A1A1A`, secondary `#6E6E73`, rules `#DADADD`.
- Modern panel: `#000` at 70%, 12px corners, 1px white at 15%, a faint top light; secondary text `#8C8C8C`.
- Accents: event bar cyan `#19D3E6`, switch on glow `#2FA7DD → #355CA6`, power on glow `#B2D21F → #5E8F2A`, data ring `#27AAE0`, LCD green `#1CAC55 → #08A23F`, word-clock minutes pink `#E0287A`, RSS `#E9A02A → #EC6722 → #EB4923`.

## Shape

- Switch faces, clock faces and the data ring are squircles.
- What Belle drew round is round: music buttons and the Wi-Fi count. Other bodies, tiles and dots are squircles: rimmed bodies `.hd-sqf`, rimless ones masked with squircle corners.
- Album art, web thumbnails and photos are **shown as is**: square (photo frames 6px corners). Only placeholders (no art) sit on a squircle tile.

## Type

- Regular weight for content (13–18px), semi-bold only for the flip digits; headings are regular too. Big numerals in the modern set use Light (clock 56px, temperature 44px).
- Labels on pictures sit on a dark strip (`#000` at 65%) or a glass tab, never straight on the image.

## States

- On: the cap up over a blue (switches) or green (power) glow; off: down in its well. Text goes white when active (FM frequency), grey `#8E8F94` when idle.
- Disabled arrows dim to `#6A6B70`.
- Empty states are a single centred grey line ("No events", "No posts yet", "Nothing playing").

## Edit mode

- Long-press: every widget gets a 2px accent outline (14px squircle corners), a **red ✕ squircle, 30px, centred on the top right corner** (`#F78673 → #EF2C10`, white cross 13% stroke; 44px to touch) that removes it, and, if it resizes, handles on the other three corners (as WidgetsPage.kt: 22px dot, 44px to touch) that snap to whole cells within its minimum and the grid, re-laying the widget out at each step.
- While editing, the content takes no touches.
- Every control in a widget is at least 44px to touch, whatever it draws (agenda arrows, music transport, refresh, mail arrows, notes bar).
- The bottom gets the black edit bar (1px `#2A2A2A` top rule) with **Done** and **Add widget**: dark lit buttons, 180×41 n9px (120×27.5px), centred, 8 n9px apart.
- With no widgets, Add widget is a single button on the empty page.
