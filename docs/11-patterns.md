# Patterns

## Drill-down navigation without breadcrumbs (N9 -> web)

The N9 never showed breadcrumbs. Hierarchy is expressed by **one level per screen**, a page title,
a slide-in from the right, and a single **Back** at bottom-left.

Web adaptation (EXT):
- Each level is a real URL; browser Back must do the same as the in-app Back.
- Compact: Back is the toolbar's left button. Medium+: Back may appear at the left of the page header.
- The page title always names the current level; the parent's name may appear as the Back label on desktop ("< Settings").
- Max ~4 levels. Deeper structures need search instead.
- Use `HdPageStack` or your router with the `hd-stack-push`/`hd-stack-pop` transitions.

## Bottom bar (N9)

- **Tabs only**: equal full-height cells, the selected one lit (`HdToolBar` with `HdTabButton`s alone).
- **Back or any action in the bar**: every item is a button. First and last at the edges (centres 44 n9px in), the rest
  evenly between; no selected cell; a button's box shows only on hover and press. Back is the one boxed button.
- **A lone button** sits at its side: Back and + left, ≡ right.

Third-party patterns, seen in N9 store apps. Built-in apps avoid them unless there is no better way to present the data:
- **Tabbed bar with Back and ≡** (Warehouse; `tabbed`): Back and ≡ take equal cells beside the tabs. At the top level
  Back is visible but disabled (`back-disabled`); a page opened from a tab drops the tabs and enables Back; ≡ is enabled
  only on pages with options (`menu-disabled`). It passed on the N9's narrow screen; on wider screens the cells stretch
  and Back leaves its place, so built-in apps never use it.
- **Labelled tabs** (AccuWeather; `show-label`): one short word under each icon, light, one line. If a label doesn't fit
  under its icon, the tab is icon-only.

## Settings (N9)

Section headers, list items with a trailing Switch or a value + drill-down, no Save button:
changes apply immediately. See *Examples / OS Settings page*.

## Creating content (N9)

New items open in a **Sheet** with Cancel/Done. Done is the accent button and is disabled until
the form is valid.

## Confirmation (N9)

Destructive actions ask with a **QueryDialog** (title = question, message = consequence,
accept = verb, e.g. "Delete"). Undoable actions use a Toast with "Undo" instead (EXT).

## Feedback (N9 + EXT)

- Transient info: InfoBanner (OS) / Toast (web).
- Incoming events: an Events view item, and over an app a floating card identical to the lock-screen card,
  just under the status bar (Etesian phones; the N9 dropped a NotificationBanner from the top).
- Busy: BusyIndicator in place of the content or on the tapped icon (squircle ring). Never block the whole UI for under 1s.

## Lock screen (canon)

Large light clock at the top right, date below, notification cards at the bottom, swipe sideways to unlock.
Etesian's default shows the newest cards in full with the rest as a stacked carousel (`HdLockScreenStack`); the
N9 "More" label is the alternative. The lock screen as a whole will be revisited.

## Home (canon)

Phone: three horizontal views (Events, Applications, Open applications), `HdPageIndicator` dots, no dock.
Desktop: the Overview (Super) gathers the same three side by side; see [The desktop](21-desktop.md).

## Additions and settings (EXT)

Everything the N9 did not have is optional: a normal setting in its own group (Status menu, Events, …), never
a page of "extras", off by default. A settings page that has such settings starts with a live preview that redraws
as they change. An addition never takes over an N9 gesture (long-press, swipes) and never invents a menu.

## Forms on the web (EXT)

- Single column; labels above fields (never placeholder-only).
- Mark optional fields rather than required ones when most are required.
- Validate on blur and submit; errors in warning red with an icon, linked via aria-describedby.
- Primary action bottom (mobile: full-width accent button, or Sheet Done in OS contexts).

## Data tables (EXT)

No zebra stripes; hairline separators; numbers right-aligned with tabular figures; sortable headers
are buttons with `aria-sort`. On phones each row becomes a list item.

## Marketing pages (EXT)

Hero (one accent action) -> feature cards (3 up on desktop, 1 up on phones) -> a quiet list -> footer.
Imagery is full-bleed photography; small images and avatars are squircles.
