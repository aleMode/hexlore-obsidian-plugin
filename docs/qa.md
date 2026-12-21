# Manual QA in real Obsidian

`npm run check` runs every view against a stand-in for Obsidian
(`test/smoke_views.test.ts`). This list is what only the real app shows:
layout, input, the vault's events, the player page in a browser, files on
disk. Run it before a release (`docs/workflow.md` §8), and after a change to
the area it covers.

**How:** `scripts/launchObsidian.ps1` copies the dev vault to `.dev/qa-vault`
(never the real one), builds the plugin into the copy and starts Obsidian on
it with remote debugging on port 9223 and its own profile.
`node scripts/qa-smoke.mjs` runs the scriptable checks below with real
keyboard and mouse input and the player server over HTTP (one line per
check; `QA_MAP=<index path>` picks the map, default `purezza.hexmap.md`).
`node scripts/cdp.mjs '<expression>'` evaluates in the app and
`node scripts/cdp.mjs --shot out.png` saves a screenshot. Start Obsidian
from a normal terminal: a tool that ends its child processes when a command
returns closes it too. Tick a box with the
date and what you saw; a failure becomes a GitHub issue, or a fix with a
failing test first.

Marked **(by hand)**: needs a person or hardware a script cannot drive
(a pen, a trackpad, a phone, a printer, eyes on colours).

## Opening and saving

- [ ] The ribbon icon's menu: **New map…** makes `<Name>/` with the index,
      the data folder and the numbered section folders; the map opens.
- [ ] Opening `purezza.hexmap.md` from the file explorer, a link and the
      quick switcher shows the map; **Open as Markdown** shows the index;
      **Open as map** goes back.
- [ ] Paint a hex: the status says saving, then saved; only the touched
      chunk file under `purezza.hexlore/paint/` changes on disk.
- [ ] Edit a layer file on disk while the map is open (append a space): the
      map reloads that file; an unsaved edit to it is reported, not lost
      silently.
- [ ] Rename the index and move the map folder: the map still opens, its
      sections follow (index frontmatter).

## The map view

- [ ] Every tool 1–8 by key and by the strip; Esc back to Select.
- [ ] Paint palette: Biomes, Icons, Erase tabs; previews draw; variants
      under the grid.
- [ ] River: click corners, Enter saves, Backspace removes a point; width
      from its right-click menu. Route: a road and a border.
- [ ] Select a river point and drag it: one undo step.
- [ ] Region tool paints and Ctrl+drag removes.
- [ ] Fog: reveal by drag; Ctrl+Z takes it back; reveal + line of sight.
- [ ] Ruler with the map scale set.
- [ ] Cut, copy, paste hexes with their notes; delete unlinks, never
      deletes notes.
- [ ] Undo and redo from the top bar and with Ctrl+Z / Ctrl+Shift+Z; two
      views of the same map share one history.
- [ ] Quick jump (Ctrl+K) to a hex by name and by coordinates.
- [ ] Reset view (Ctrl+0); fullscreen in and out (button, Esc).
- [ ] Display & overlays: Clean and Illustrated, blend, each overlay;
      **Preview as players** and its banner.
- [ ] Keyboard only: Tab reaches every top-bar control; Enter and Space
      press them.
- [ ] Trackpad: two-finger scroll pans, pinch zooms. **(by hand)**
- [ ] Mouse wheel zooms around the pointer; middle-drag and Space+drag pan.

## Hexes and notes

- [ ] Map panel follows the active map; select a hex: name, notes,
      "People and quests here".
- [ ] **New note…** from a template into a section; the note lands in the
      section's folder and is linked first.
- [ ] **Link a note…**; drag a note from the file explorer onto a hex.
- [ ] Reorder and unlink in the panel; delete a linked note: dimmed broken
      link with *Relink* and *Remove*.
- [ ] Double-click a hex: the principal note opens in Page preview's window;
      with Page preview off, beside the map (setting **Open notes from the
      map**).
- [ ] Ctrl-hover a hex previews its note.
- [ ] Sections sidebar: hovering a note lights its hexes; **Show on the
      map** (note's file menu) centres on them in gold.
- [ ] Rename a linked note: the index line follows.

## Regions, encounters, party, session log

- [ ] Create a region, name it, link its note; roll its table from the
      panel and from the hex menu; **Check** rolls the chance.
- [ ] A roll lands under `## Session log` in the newest GM note.
- [ ] **Place the party here**, then **Move the party here…**: time from
      the Travel settings, reveal choice, travelled time in the panel.
- [ ] Reveal and hide steps are logged once each.

## The player view

- [ ] The players button starts it; the started dialog shows the link and,
      with **Serve on the local network**, a QR code.
- [ ] Open the link in a browser: only revealed hexes; a hidden feature
      shows neither its icon, its name nor its own colour (design Q7).
- [ ] Reveal a hex on the GM map: the browser shows it within a poll.
- [ ] Vote on a hex in the browser: the badge on the GM map and the vote in
      the panel; **Travel** moves the party and clears the votes.
- [ ] The party marker shows in the browser only on a revealed hex.
- [ ] Status bar link and device count; stop from the players menu.
- [ ] A phone on the same network opens the LAN link (allow Obsidian
      through the firewall on Windows). **(by hand)**

## Sketch, import, export

- [ ] Sketch mode: pen, eraser, fill, line, rectangle, ellipse, label, pan;
      `[` and `]`; its own undo; back to Hex keeps the sketch.
- [ ] A pen draws with pressure; its eraser end erases. **(by hand)**
- [ ] Trace image from the vault; **Hexify** in one undo step.
- [ ] **Import map image…**: pick an image, two clicks, review, rivers,
      place, apply; one Ctrl+Z undoes it; keep it as the underlay.
- [ ] **Export image (PNG / PDF)…**: GM and Players versions open beside the
      map; the Players PDF shows only revealed hexes.
- [ ] Printed PDF page at 100 %: the scale bar measures right. **(by hand)**
- [ ] **Export for the HexLore desktop app (legacy)…**: the dialog says the
      app is no longer developed; the folder is written outside the vault.

## Several maps

- [ ] **Show maps together…**: tick two maps; zoom fades one into the
      other; Arranging moves and resizes; Locked double-click opens a map.

## Settings and platform

- [ ] The settings tab lists Templates folder, map folders, travel, session
      log, note opening; Obsidian's settings search finds them.
- [ ] Light and dark themes: top bar, panel and dialogs readable.
      **(by hand, eyes)**
- [ ] macOS shows Cmd in shortcut texts. **(by hand, on a Mac)**
- [ ] Disable and re-enable the plugin: no error in the console, the map
      view comes back, the player server stops on disable.

## Results

| Date | Build | Who | Result |
|---|---|---|---|
| 2026-12-21 | `main` + QA branch, production build, Obsidian 1.14.4 then 1.15.1 | Claude (CDP) | `qa-smoke.mjs` 25/25 on `purezza.hexmap.md` and on the full export (`purezza from HexLore/`; once 22/25 on a first run, the tool keys and a paint click not reaching the map, then 25/25). Found and fixed: a second Map panel after each re-enable; a non-integer column froze Obsidian through `columnLabel`. Open: everything marked **(by hand)**, and the boxes above not covered by the script. |
