# The desktop

This chapter is the desktop counterpart of [The phone](20-phone.md). It records what was decided for the desktop, and what was tried and rejected. Live in Storybook: *Desktop / The desktop*.

**Where it runs:** on **KDE Plasma 6.6 or newer** (Etesian for KDE Plasma: installs for one user, no root, and one command puts everything back) and **in the browser** at etesian-design.com/desktop, built from `@etesian-design/shell`. The **Overview** is the main menu (Super); everything else on the desktop builds around it. The phone chapter's rules still apply: squircle n = 2.8, top-lit buttons, type that follows the OS, and the Events order.

## Windows

- **Overlapping windows, plus snapping.**
  - Dragging a window shows numbered snap zones.
  - Dragging to the top edge, or pressing Super+Z, opens the layout picker.
  - Super+Left/Right snaps the focused window, Super+Up maximises it, and Super+Down floats it again.
- **App actions live in the window decorations.** The app's toolbar *is* the title bar. From left to right:
  - Back (or the app squircle when there is no navigation);
  - the title, which opens a view menu when the app has views;
  - the app's actions and menu;
  - a divider;
  - minimise, maximise and close.
- There is no second app bar inside the window.
- Inactive windows fade their header to 50%.

## Global menu bar

- The left side shows the focused app's name and its menus. Alt opens them.
- The right side holds the Events count, the status icons, and **the clock at the far right**.

## Dock

- **Default: a light floating strip** on the left edge.
  - It is centred vertically and only as long as its icons (Unity's position, the macOS dock's shape).
  - Order: **Overview button | separator | pinned and running apps | separator | recycle bin**. The recycle bin is always last.
  - Running apps get a small dot on the screen-edge side.
- **Options** (Edit dock → settings):
  - a full-height Plasma-style panel;
  - a clock widget;
  - window previews on hover — items stay squircle icons, and the preview keeps the window's exact aspect ratio;
  - icon size, auto-hide, and position (any edge).
- Plain icons are the default.

## Super+Tab: quick switcher and task viewer

- **Super+Tab** opens the **carousel**: one large card for the current selection, with its neighbours peeking in at the sides.
- **While Super is held:**
  - Tab moves to the next window, and Shift+Tab goes back.
  - **Releasing Super switches** to the selected window and closes the view.
  - A hint reads "Release Super to switch · Scroll to keep open".
- **Locking:** while Super is held, the **wheel** (or a pinch on the touchpad) zooms out — carousel → 2 → 3 → 4 per row, like pinch in the phone's Open apps — and **locks** the view.
  - A locked view stays open after Super is released, until you pick a window or press Esc.
  - Zooming in at the carousel also locks it, with no visual change.
- The view shows **only open windows**. Each card keeps its window's aspect ratio and the card radius; only the app badge is a squircle.
## Overview (Super) and Search (Super+Space)

- **Tapping Super alone** (pressed and released with no other key), or the dock's first button, opens the **Overview**, the main menu: full screen under the menu bar, in the N9 home order — **Events** on the left, the **open windows** as live thumbnails in the middle (two per row, close on hover), the **apps** on the right with type-to-search.
  - Just start typing to search; Tab moves between the columns; Enter opens; Ctrl+W closes a window; Esc or Super closes it.
- **Super+Space** opens **Search**, a compact search field plus the app grid over the windows; typing finds apps, people, mail and files. It does not replace the Overview.

## Events panel and status menu

- **Super+N**, or the count in the bar, opens Events from the right. It is exactly the phone's Events view:
  - day and date, time, weather;
  - then Notifications, Calendar (today) and Feeds.
- Tapping the date expands a month calendar, with one-line entries for the selected day.
- Connectivity toggles, Silent, Focus, volume and brightness live in a **separate status menu**, opened from the status icons in the bar.

## Desktop widgets

- Belle widgets sit on the wallpaper under the windows, as on the phone's home: by default a flip clock, the agenda, unread Mail, the latest Chats, an RSS feed and an analog clock.
- **Edit desktop** (right-click the desktop): the windows step aside, a grid shows, each widget gets the phone's edit chrome (outline, red ✕ squircle to remove) and moves by dragging; the **Add widgets** sheet adds more. **Done** brings the windows back.

## Edit dock and right-click menus

- **Edit dock** (right-click the dock): a dashed outline, a ✕ on each item, a handle that drags the dock to any screen edge, and the settings gear (style, position, icon size, visibility, which items show).
- Right-click is the desktop's long-press: the desktop, a window's title bar, a dock icon and the dock each have their own short menu. Right-click inside a window belongs to the app.

## Touchpad gestures (core)

| Gesture | Result |
|---|---|
| Three fingers sideways | The N9 side swipe: minimise to the desktop; keep swiping to switch windows. |
| Three fingers down | The N9 swipe-down close, with no confirmation. **Only through a setting (Touchpad → Swipe down to close), OFF by default** so nobody is surprised. |
| Pinch | Zooms the Windows view (carousel, 2, 3, 4 per row), the same as Super + wheel. |

The two core gestures (sideways and pinch) appear in the key hints alongside the keyboard shortcuts. The swipe-down setting is shown, switched off, in the touchpad hint.

## Workspaces and full screen


- **Full screen** (F11 or Super+F) is not Maximise. A maximised window keeps its title bar, the dock and the menu bar; a full-screen window covers the whole monitor, and the dock and the menu bar step away.
  - Pushing the pointer to the top edge slides the menu bar back over the window. Its first menu, **Window**, holds Minimise, Maximise, Exit full screen and Close. Leaving the edge slides it away again. F11 or Esc also leave full screen.
- **Workspaces**: each monitor can have several desktops. A full-screen app becomes a workspace of its own.
  - In the Overview a row of workspace cards runs along the top of the windows pane: the current one is lit, a full-screen app shows as its icon and name, and **+** adds an empty one. Drag a window onto a card to move it there.
  - **Super+Ctrl+Left/Right** switches workspace; **Super+Ctrl+Shift+Left/Right** takes the focused window along. On the touchpad, **four fingers sideways** switches.
- **AI workspace**: one special workspace, there only when it is switched on and there is at least one agent.
  - Drag things onto its card from the Overview's panes: events, windows, apps. Ctrl+click picks several. What is dropped is added; nothing is replaced.
  - An app with a **smart feature** asks: open it there, or add the feature. The one of Messages is its agents. An app without one just opens there.
  - Selected, it shows its windows, everything else in it with a ✕ each, and a text field that writes to its agents. A line says what they can read and where they run.
  - The newest answer stands above the text field; the conversation is in Messages. What an agent prepared is a button, and the user does the last step.

## Apps on KDE

- **Messages and Glance are windows of their own**, with the same rules as every other: the app's toolbar is the title bar, and there is no second bar inside. Drawn in Storybook, *Ideas / KDE apps*.
- **They start with a Cloud Companion.** The first app asks for its address and a pairing code; the other apps of that user then use the same connection. It belongs to one KDE user: other accounts on the computer neither see it nor use it.
- **Messages** has people and agents in one list, the conversation beside it, and says in the text field's row what a message goes out as. Below 700 px it is one pane, and its actions move to the bottom, as on the phone.
- **Glance** has the cards, then the news by category, with the search in the title bar and its results under it. A story opens beside its list; the panes after it wait behind a tab at the edge.

## Rejected, and why

| Idea | Why it was rejected |
|---|---|
| **A Windows-style full-height left panel as the default dock** | Too heavy. It is kept only as an option. |
| **Full-screen three views on a horizontal track** (Events / Windows / Applications as pages you slide between) | Wastes space. The Super+Tab carousel and viewer cover window switching. This is not the three-column Overview, which stays the main menu (Super). |
| **Connectivity toggles and volume inside Events** | Events must match the phone exactly. These moved to the status menu. |
| **Dragging the title bar down to close** | Accidental closes, and it conflicts with snapping to the bottom. The optional three-finger swipe down (off by default) covers the N9 close instead. |
| **Squircle window thumbnails in the dock** | Windows and thumbnails are not squircles. Thumbnails became optional hover previews in the window's real aspect ratio. |
