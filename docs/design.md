# HexLore for Obsidian: design record

The plugin's design decisions, its build record and what is still open.
It started as the two-step plan of 2026-10-08 (step 1: move the Flutter app
to campaign format 2; step 2: build this plugin). **The numbering is kept**,
because the code cites it: "§1.x" is a decision below, "item 2.x" a build
step in §3, "V1…V10" a fact in §4, "Q1…Q11" a question in §5.

"Decision N" (a number with no §) is one of the desktop (Flutter) app's
decision records, inherited in `docs/decisions/` (index in its `README.md`).

Sections marked *(history)* describe the two-app period that ended with
§1.0; they are kept because the code and the records cite them.

---

## 1. Decisions

### 1.0 The desktop app is retired (2026-12-21)

- **The plugin stands alone.** The HexLore desktop (Flutter) app is no
  longer maintained: one person cannot keep two apps in step. The plugin is
  the product from now on.
- **It owns what it used to copy.** The map format (`docs/format/`), the
  conformance fixtures (`test/fixtures/`), the art tables and the player
  page (`assets/`) and the decision records (`docs/decisions/`) moved out of
  `vendor/` into the plugin, and `npm run vendor` is gone. The format keeps
  its rules (format 2, unknown keys kept, a `format` bump for anything new
  players see); the fixtures are frozen, so a deliberate change to `core`
  behaviour edits its cases in the same commit (technical manual §6). The
  art tables' generators were Dart tools; the tables are now edited by hand.
- **The export to the desktop app stays, as legacy** ("Export for the
  HexLore desktop app (legacy)…", item 2.7): a GM with an existing install
  can still move a campaign there. It keeps its tests and gets no new work.
  Rejected: removing it (the GM's choice: it costs nothing to keep, and
  it is the only way back to the app).
- **Nothing reads the desktop app's own folders.** There is no import of a
  Flutter-format campaign into the vault (that was the app's own "Export to
  Obsidian vault…"), and a format-1 map, which only the app could migrate,
  stays read-only with a message that says so.
- **What changes in the record:** §1.5, §1.9 and §2 are *(history)*; the
  "both apps" and "Flutter first" rules in §1.11 and §1.12 lapse; V5, V7
  and V10 are moot; Q1, Q2, Q6, Q8 and Q10 are closed (§5).

### 1.1 Scope and strategy

- **Personal plugin first.** It's installed by hand (or with BRAT) and published
  to the community directory only once it's close to final. The GM is the audience
  and already keeps their notes in Obsidian, so the plugin is a **map builder +
  viewer + player server**. Obsidian handles the notes.
- ~~**Both apps stay.**~~ Superseded by §1.0 (2026-12-21): the desktop app
  is retired. The plugin lives in a **separate repository**.
- **Everything is ported except the regional view** (decision 21, judged
  structurally flawed): the map editor, every tool, fog, sketch + hexify, the
  importer, the player server, Clean and Illustrated.
- **Not ported because Obsidian replaces it:** the notes machinery (decision 3:
  `_pageCache`, page naming, `_syncPageNames`, reserve-on-open,
  wikilink strip/rename), `document_view.dart`, the git-host backup (`lib/sync/`;
  the vault is synced by git), write-behind (decision 26), and the GDK stylus hook
  (decision 18; the browser delivers pressure).
- **Desktop only (2026-11-14).** The manifest declares `isDesktopOnly: true`:
  the community directory's *Submission requirements* say a plugin using
  Node.js APIs "**must**" (V9), and the player server and the legacy
  export do. Rejected: keeping it installable on mobile with the Node parts
  behind `desktop.ts` (the map read well on a tablet), since the rule admits
  no exception. Node modules still load lazily, only through `desktop.ts`
  (esbuild must not keep a bare `import('http')`), so mobile can come back if
  the Node features ever move to a desktop-only companion plugin.
- **Rule for the port:** Obsidian and the platform decide **how** data is stored
  and drawn. They do not decide **what** the data is. The model (axial ids, anchors,
  layers, the player filter) stays identical, because it was the contract between
  the two apps; it is now the format (`docs/format/format-2.md`), which
  existing maps depend on.

### 1.2 File format (format 2)

- **One JSON file per layer** (rivers, routes, regions, threads, fog, sketch, meta),
  **plus the paint layer split into 16×16-hex chunks.** Chunks are cut on the lattice
  (`q` and `unstaggeredRow`), not on the grid window, so a resize never re-splits
  them. On `purezza` that's ~6 chunk files instead of 915 hex files; the whole
  campaign compacted is ~70 KB.
- **Compact JSON, one record per line**, sorted by id or coordinates, so git diffs
  and merges work line by line.
- **The same paths as today** for the layer files that already exist
  (`rivers/rivers.json`, …). Nothing is renamed without a reason.
- **`format: 2`.** It goes up only for **breaking** changes; adding a field
  does not bump it. Whoever opens an older format migrates it. Whoever finds a
  newer one opens it **read-only**.
- **Unknown keys are preserved** in every record, and so are **unknown values**:
  an unknown terrain, feature, variant id, route kind… is drawn with a fallback,
  and the raw value is written back unchanged.
- **Unknown values fail closed for players.** The GM sees the fallback. The
  player filter drops an unknown feature (as if hidden) and an unknown-kind
  route, and never serves an unknown key.
- **A change to what players see always bumps `format`**, even if it is only a
  new key (e.g. a GM-only flag). Otherwise an older app would keep the key,
  ignore it, and serve the secret.
- **Variants are saved by id, not by index** (`"forest/dense"`), and the switch
  happens during the chunk migration. Every manifest entry gets a stable `id`,
  separate from its label, which can still be reworded freely. This retires
  decision 16's "order is persistence". Today
  `json['terrain_variant'] as int?` would **throw** on a string, which is why the
  tolerance matters. **Ids replace indices everywhere one is persisted**: the
  paint chunks, `sketch/hexified.json` (cells are `[terrain, variant]`) and
  the importer's `import_libraries.json`. A stored index past the end of its
  list (the tables changed shape once already) becomes an unknown value,
  `"<terrain>/#<index>"`, and is kept.
- **Sketch coordinates are rounded** to 0.1 scene px and pressure to 2 decimals,
  when an item is **committed** rather than when it is saved, so memory and disk
  never disagree.
  Nothing downstream changes: hexify samples 19 points per cell, and thinning
  already drops points closer than 1.5 px. That makes the file about 3× smaller.
- **Exactly one Markdown file per campaign, the `.hexmap.md` index (plugin
  side).** It holds only links, as **plain Markdown lines, never inside a code
  block**, because Obsidian does not track links inside code blocks. Obsidian keeps
  these links up to date when notes are renamed or moved. The paint chunks stay
  plain JSON. The player server never reads Markdown.
- **On-disk placement (plugin side):** `Purezza.hexmap.md` (the index, and the
  file the map is opened from) with a sibling folder `Purezza.hexlore/` holding
  the JSON layers (`campaign.json`, `paint/`, `rivers/`, …).
- **The underlay and the sketch trace image are links** to images already in the
  vault. There is no copy, and a broken link is harmless. Flutter keeps its own
  copy in `import/`, and the converter translates between the two.
- **Per-device state** (camera, overlay toggles, active tool…) lives in the
  plugin's per-vault `localStorage`. It never goes into synced files, nor into
  plugin `data.json`, which could be synced and would bounce the camera between
  devices.
- **Gone from the plugin's format:** `sync/`, `entries.json`, `pages/`
  (notes live in the vault). NPCs, quests and adventures become notes (§1.5).

### 1.3 Hexes and notes

- **Every hex has three separate things:**
  - **one feature**, the icon: map data, at most one;
  - **one label**, the player-facing name: map data. It stays under the JSON key
    `name`, which now *means* label, so nothing is renamed;
  - **an ordered list of notes, 0..N**, GM content.
- **The label is never derived from a note's title.** The player server never
  reads Markdown, so a note title like "Base Culto bad" can never reach players.
  When a note is created from a hex, the title is **prefilled** with the label;
  after that the two are independent.
- **Link direction B: the map points to the notes.** The `.hexmap.md` index holds
  lines like `- q5_r-2 :: [[Main note]] · [[Other note]]`. Notes carry no plugin
  fields; linking an existing note writes only to the plugin's own file.
- **First in the list = the principal note**, shown on hover and opened on click.
  **Everything in the list = the "main notes"**, shown when the hex is tapped.
  Notes linked from inside those are **secondary**: the map does not store them,
  and the hex panel can list them on request from Obsidian's outgoing links.
- **Notes are created only on request** ("new note here" / "link an existing
  note" / dragging a note onto a hex), never automatically from a feature.
  `purezza` has 44 features but only 15 written notes.
- **No hex-key-document mode.**
- **One note may be linked to several hexes.** It's expected to stay small (a
  dozen at most), so no automatic "make it a region" prompt.
- **NPCs and quests point to PLACE NOTES** (`location: [[Base Culto]]`), not to
  coordinates, so moving hexes never touches NPC notes. An NPC whose place note
  is on several hexes **highlights all of them**. An NPC can also be placed by
  being **in a hex's list itself** (the hermit in an unnamed hex).
- **Cut / copy / paste (decision 29):** the note list is one more field.
  - **Cut** moves the list with the hex.
  - **Copy** duplicates the list: the same notes become linked to the new hex,
    and no note text is duplicated.
  - **The "Fort - 2" naming rule** applies to the label only.
  - **One undo step** covers both files (the paint chunk and the index).
- **A deleted note leaves a dimmed broken link** in the hex panel, with
  "remove" / "relink". Unlinking a note never deletes it.

### 1.4 Sections

- **A section is a named list in the plugin's sidebar, backed by a folder.**
  - **Creating one:** link an existing folder, or create a new one (the plugin
    makes the folder).
  - **Contents:** the notes in that folder, subfolders included.
- **A note is in at most one section, because a file is in one folder.** Copies
  are never needed.
- **Sections and hex links are orthogonal.** A note can sit in "GM notes" **and**
  be linked to a hex.
- **A section is for browsing and for where "new note" lands.** It never changes
  what a hex links to.
- **The default sections mirror Flutter's categories**, so the converter maps them
  one-to-one:

  | Section | Flutter |
  |---|---|
  | Places | `pages/hexes/` |
  | Regions | `pages/regions/` |
  | NPCs | NPC tab |
  | GM notes | `pages/prep/` (Notes ▾) |
  | Adventures | `adventures/` |
  | Unsorted | Unsorted tab |
  | your own sections | custom tabs (`entries.json`) |

- **Nested section folders are not allowed** (see Q11).
- **Sections are set per CAMPAIGN**, stored in the `.hexmap.md` frontmatter. Two
  campaigns may still point at the same folder (e.g. a shared NPC folder).
- **A new map gets a folder of its own** (2026-10-12): `<Name>/` holds the
  index, the data folder and one numbered folder per section (`10 Places`,
  `20 Regions`, `30 NPCs`, `40 Factions`, `50 Quests`, `60 Adventures`,
  `70 GM notes`, `90 Miscellanea`), written as the map's `sections`.
  - **Why:** the defaults are folders at the vault root, so a second map
    mixed its notes with the first's. The Flutter app has one campaign at a
    time; a vault holds many.
  - **The names stay the converter's** (Places, NPCs, GM notes, Unsorted…;
    the exporter recognises sections by name), only the folders change;
    Factions is a custom section (a custom tab in Flutter). No contract
    change.
  - **The plugin suggests a structure, it does not own it:** the setting
    "A folder for each new map" turns it off, and sections can point
    anywhere afterwards. Existing maps are never moved.
  - **Rejected for now:** a shared "setting" file whose sections several
    campaigns inherit (a converter contract change for a rare need; two
    maps can already point at the same folders), and moving notes into
    their section automatically (moves a file while it is being written;
    a note outside every map folder has no single right place).

### 1.5 Import / export and the round trip *(history)*

Since §1.0 only the plugin → desktop app direction exists, as the legacy
export; the rest describes the two-app period.

- **Map data is shared natively.** Flutter's map files are format 2, and the
  converter copies them **without transforming them**. The converter handles
  only the **notes world**: pages, NPCs, quests, adventures, tabs, underlay
  and trace image.
- **Two converters, one in each app, each writing the OTHER app's format:**
  - **Flutter** has "Export to Obsidian vault…" (Flutter → plugin), in Dart, in
    the Flutter repository;
  - **the plugin** has "Export as a campaign folder…" (plugin → Flutter), in
    TypeScript, in this repository.

  Each app reads only its own format, and knows the other's only well enough to
  write it.
- **One converter document governs both**: `docs/converter.md` in the Flutter
  repository (copied to `vendor/docs/converter.md`). It holds:
  - every mapping in both directions;
  - the round-trip manifest;
  - a **converter contract version**, written into every export, so either side
    can tell when the other was built against an older contract.

  Any design change that touches a mapped field updates the document **first**,
  then both converters. Shared fixture pairs keep the two in step.
- **Flutter → plugin:**

  | Flutter | Plugin |
  |---|---|
  | hex `page_file` + `pages/hexes/*.md` | note moved into the vault + note #1 in the index |
  | page reservations with no file (61 of 76 on `purezza`) | dropped; they were empty |
  | `pages/regions/*.md` | region note + `region_id :: [[note]]` line in the index. The `## Encounters` table keeps working (read from the note). |
  | `pages/prep/*.md` | notes in the GM notes section |
  | `npcs/*.json` | NPC note: frontmatter `role`, `attitude`, `location`, `tags`, …; body = `description` |
  | `quests/*.json` | quest note: frontmatter `hook`, `objectives`, `reward`, `status`, `linked hexes`, …; body = `gm_notes` |
  | `adventures/` | notes with `order` in frontmatter |
  | `entries.json` tabs | sections |
  | `import/underlay.png` | copied into the vault **once**, then linked |
  | `sync/`, `hosts.json` | dropped |
  | `import_libraries.json` | plugin data, same format |

  **An NPC whose hex has no note:** the converter creates a **location note**
  named `<Campaign> <hex code>` (e.g. `Purezza F3`; `displayIdFor(q, r)`, which
  depends on coordinates only), puts a link to the NPC inside it, and makes it #1
  of that hex.
- **Plugin → Flutter.** The **section decides where the file goes; the hex keeps
  only a link.**

  | Note in the plugin | Where it goes in Flutter | What the hex shows |
  |---|---|---|
  | GM notes section, linked to a hex (even as #1) | `pages/prep/` | "also links to" |
  | Places section, #1 of one hex | that hex's page | its page |
  | Places section, #1 of **several** hexes | **copied** as the page of every one of those hexes | — |
  | Linked as #2…N | wherever its section says | "also links to" |
  | In no section / linked to no hex | Unsorted | "also links to" |

  **NPCs:**
  - an NPC whose place spans several hexes → **one copy per hex**;
  - an NPC with no place → Unsorted.

  **Section subfolders are flattened** into the section's root folder (filename
  collisions get `_2`).
- **Flutter shows extra notes as a read-only line** in the hex panel: "also links
  to a.md, b.md". Each entry opens in Flutter's own editor. Information the
  plugin has and Flutter doesn't show rides in fields Flutter preserves (unknown
  keys), so the round trip loses nothing.
- **A round-trip manifest.** On plugin → Flutter, the converter writes a manifest
  into the Flutter campaign: for each copy and each flattened file, its original
  vault path and a fingerprint of its text. On the way back:
  - unchanged copies merge back into the original, in its original subfolder;
  - if exactly one copy changed, its text wins;
  - if several copies changed differently, the original stays, the others become
    separate notes (`Base Culto (F3)`), and the converter reports it.
- **Flutter-format campaigns live outside the vault**, or in a dot-folder that
  Obsidian ignores. Otherwise `pages/*.md` would show up as duplicate notes.
- **The converter rewrites links in note text** that point at renamed files
  (`_2`, flattening). Flutter resolves `[[Name]]` by its own precedence (hex >
  region > npc > quest > entry), Obsidian by note name.
- **`gmNotesMd` (per-hex GM-notes sidecar) is removed from Flutter.** It has no
  editor anywhere in the UI. Only prep notes remain. Quest `gm_notes` is a
  different field and stays.

### 1.6 Sketch

- **A native port in stages.** **Excalidraw was rejected** as the sketch layer:
  we would rebuild colours-with-meaning, bucket fill, lattice alignment and hexify
  on top of another application, inside a map view we have to build anyway.
- **Same features as Flutter**, including hexify adding pieces to an existing
  map. Input: pen on a tablet or drawing tablet, or a mouse.
- **perfect-freehand in both apps** (MIT; it has a Dart port, whose quality must be
  checked first). The same stroke looks the same in both apps.
- **`sketch.json` is shared with Flutter** (rounded, one item per line). The trace
  image becomes a vault link through the converter.

### 1.7 Art and assets (preparing for packs only)

A full asset-pack system is **deferred**. Three things are done now, because each
costs almost nothing now and a lot later:

1. **Variant ids instead of indices**, during the chunk migration (§1.2).
2. **Unknown values get a fallback and are preserved** (§1.2).
3. **In the plugin: an ART REGISTRY.** The renderer asks it for the glyph or texture
   of (feature | biome, variant). The procedural biomes are registered in it too.
   The brush menu, the credits and the texture cache keys all derive from it.
   `player.js` is meant to receive the art as data from the server instead of
   fixed `.js` script files (not done yet: §3, `/api/art`).

Everything else (pack folders, a compiler, layering, tone classes, PNG stamps,
palette themes, zip trading, licences in the UI) is additive and can come later.

### 1.8 Sync, devices, players

- **The vault is synced with git.** Stay compatible with Obsidian Sync too
  (see §4).
- **The player server is in the same plugin**: opt-in, off by default,
  desktop-only, loaded lazily. Same port window (5174–5180), same LAN toggle, same
  votes. Obsidian must be open for it to run.

### 1.9 Converters vs exporters *(history for the converters)*

- **Both apps are used as they are.** There is no map embedded in notes and no
  partial interop. The **converters** (§1.5) move a WHOLE campaign from one app to
  the other, and that is all they do.
- **Both apps get an image EXPORTER**, with the same options and rules:

  | Option | Choices |
  |---|---|
  | Format | **PNG** or **PDF** |
  | Version | **Players**: rendered from exactly the player server's filter output (`filterCampaignForPlayer`): fog, hidden features and their names, no regions, threads, borders, notes, underlay or sketch. You cannot leak a secret by mistake. **GM**: the GM map as currently displayed, following the Display & overlays switches. |
  | Style | **Clean** or **Illustrated** (blend edges follows the current display preference) |
  | Area | the whole grid window, or the current view |
  | PNG size | pixels per hex (or DPI + map scale). Large maps are rendered in tiles and stitched, so they never hit a GPU texture limit. |
  | PDF layout | **the map only, split across several pages** for large prints: paper size (A4 / A3 / Letter), orientation, scale (hex width in mm, or "fit to N pages"), an assembly overlap (~10 mm), and a small row/column label on each page |

- **Always on the image:**
  - the **scale bar**;
  - a short **credits line** (game-icons is CC BY 3.0 and Azgaar is MIT, so a shared
    image must carry the attribution): in the PDF footer, and in a thin bottom
    strip on the PNG;
  - never anything interactive: no selection, handles, cursor, ruler or vote
    pills.


### 1.10 Maps at several scales (2026-10-13)

Flutter issue #6 asked for a continent, regions and local maps with a way
to move between them. Settled with the GM, for now:

- **Separate maps, laid over one another**, not one lattice at several
  scales: hexes nest exactly only in groups of 3, 7, 19… and turn ~19°
  against the small grid, so no hex-to-hex correspondence is attempted.
- **Placed in real distance**: a map's centre in miles and its size from
  its own scale, with a fit factor for sources drawn off scale (a mismatch
  is shown, never hidden). No parent/child link: any set of maps can be
  shown, and each keeps its place.
- **A command, not a mode of the map view**: the map view draws one map as
  before; "Show maps together" is a view of its own, locked by default,
  opacity following each map's on-screen hex size.
- **GM only, read-only, no notes.** Players keep being served one map.
- **Plugin only (kind A)**: the layout is in the plugin's `data.json`, not
  in a map's files or the index, so nothing joins the shared contract.
  Rejected: storing placements in `campaign.json` or the index (contract,
  Flutter first, for a view Flutter does not have).
- Open: notes across maps; a pinch on touch screens (wheel and trackpad
  pinch work); following Display & overlays changes while open.

### 1.11 Running a session (2026-11-14)

- **Fog of war is undoable** in the plugin, unlike Flutter's decision 9: a
  fog-brush drag, reveal / hide, reveal + line of sight, reveal all and hide
  all are one undo step each. A slip reaches the players within one poll,
  and "Hide all" destroyed weeks of exploration with no way back. Undo is
  not in the files, so this is no contract change. Rejected: a fog
  checkpoint at session start (a second undo with its own rules).
- **Reveal all / Hide all ask first**, and the running players button opens
  its menu rather than stopping on one click.
- **Encounters are read by a plugin-side reader**
  (`notes/encounter_table.ts`): die from the table header, sub-tables,
  inline dice, the `encounter-chance` check from the note's frontmatter.
  The desktop app's `parseEncounters` stays ported for the conformance
  fixtures only. A roll's lasting record is the session note; the panel's
  list is memory only.
- **Travel here** settles a travel vote from the map panel
  (`view/travel_modal.ts`): the GM confirms and picks the reveal (the hex,
  or the hex and what is in sight; the last choice is the default, per
  device), the votes are cleared and the trip is appended to the session
  note. No party marker yet: it waits for the format change below.
- **Keyboard and platform** (for the community directory): every control
  of the plugin's own is a `role="button"` with a tabindex, pressed with
  Enter or Space (`view/a11y.ts`); shortcuts are written `MOD` (Cmd on
  macOS). One undo / redo pair, in the top bar. The player view's entries
  are hidden on phones rather than refusing when used.
- **Party position is shown to players**: built in §1.12, by the plugin
  alone and outside the map files (no `format` bump). The plan recorded
  here, a key in the map files and the filter, made in Flutter first, was
  dropped.

### 1.12 The party, travel time, the session log (2026-11-14)

- **The party is kept in `data.json`** (`party`, by index path, following
  renames like the atlas layout), never in the map files or the index: the
  map format does not change. One position and one travel time per map.
- **Players see the party, served by the plugin alone.** At the GM's
  request this skipped the two-app rule of the time (a change to what
  players see starts in Flutter, with a `format` bump, decision 31), whose
  point was that both apps' players see the same thing. The marker is
  served outside the filter (`/api/party`, only when its hex is REVEALED,
  so it never tells players about unexplored ground) and drawn by a script
  of the plugin's own (`server/party_script.ts`) added to the served page,
  never written into `assets/player/`. Since §1.0 there is no second app to
  keep in step; the party stays outside the map files all the same.
- **Travel time** is the cost to ENTER a hex, by terrain or by a road or
  trail through it, in hours for hexes of a reference size (3 miles) and
  scaled linearly to each map's hex size; shown in travel days (8 hours).
  The defaults are the GM's own table: 8 h mountain, desert, swamp (and
  volcano); 4 h forest, jungle, tundra (badlands too, not a terrain here);
  2 h plains, hills (steppe), blank; 1 h road; sea and lake impassable. A
  move of several hexes charges only the hex it arrives in (the GM's
  choice: they move the party hex by hex, or edit the time). Rejected for
  now: pace × multiplier, cheapest-path cost.
- **Terrain heights for line of sight are a setting**, passed to the
  editor (`terrainHeight`); the ported `core/line_of_sight.ts` keeps
  decision 5b's table as the default and is unchanged.
- **The session log** is a `## Session log` section of the session note,
  created on first use; rolls, checks, trips, the party placed and each fog
  step the GM takes (a drag, a menu reveal, reveal all; never an undo) are
  appended with the time. A trip's reveal is part of its own line.
- **Preview as players** swaps the map view's scene for the one built from
  the player filter's payload (`render/players_scene.ts`, as the Players
  image export), rebuilt after each edit; not saved, so a map always opens
  as the GM's.

---

## 2. Step 1: the Flutter side (done) *(history)*

Built in the Flutter repository, items 1.1–1.14. What the plugin relied on,
and where it lives now (§1.0):

- **Format 2** (decision 31): paint chunks, variants by id, compact JSON one
  record per line, unknown keys and values kept, the format guard.
  Specified in `docs/format/format-2.md`.
- **Conformance fixtures** (`test/fixtures/conformance/`): the Dart `core`
  run on recorded inputs; the TypeScript `core` must reproduce every output.
- **The converter contract** (`docs/format/converter.md`) and its fixture
  pairs (`test/fixtures/converter/`), with Flutter's "Export to Obsidian
  vault…" and its "also links to" line.
- **The image exporter** (decision 32), which item 2.10 follows.

## 3. Step 2: the plugin, item by item

Status on 2026-12-21. Every built item has tests (the desktop app's are
ported where they exist), and `test/smoke_views.test.ts` runs every view
against a stand-in for Obsidian.

| Item | What | Status |
|---|---|---|
| 2.0 | Foundations, performance go/no-go, pen check | Built. The renderer benchmark lives on in `src/dev/` (map menu → HexLore → "Benchmark the renderer"); results in `docs/performance.md`. |
| 2.1 | `core` in TypeScript | Built: every conformance case passes. |
| 2.2 | Storage on the vault: format-2 codec, the `.hexmap.md` index, external changes, per-device state | Built. |
| 2.3 | Renderer, art registry, read-only view | Built: Clean, Illustrated, blend; tiles, atlas, damage-based redraws. |
| 2.4 | Editor: tools 1–8, paint picker, undo, cut/copy/paste, point editing, map operations, regions, Display & overlays | Built. |
| 2.5 | Hexes ↔ notes, sections, NPC and quest notes | Built. |
| 2.6 | Player server: filter, votes, ETag, LAN toggle | Built, except `/api/art` (see below). |
| 2.7 | Plugin → Flutter exporter, now "Export for the HexLore desktop app (legacy)…" | Built; the round trip is tested on the fixture pairs. Legacy since §1.0. |
| 2.8 | Sketch: pen, eraser, fill, shapes, labels, trace image, hexify, swatch editor | Built. |
| 2.9 | Importer | Built, except the optional Ollama classifier. |
| 2.10 | Image exporter (PNG, PDF) | Built. |
| 2.11 | Polish: Illustrated performance, mobile, publishing | In progress: standalone (§1.0) done; real-Obsidian QA, screenshots and the submission left. |
| 2.12 | Show maps together (plugin #2) | Built: GM-only, read-only view of several maps in real distance (§1.10). |

### What is left

- **Checking inside the real Obsidian.** The scripted part is done and
  repeatable (`docs/qa.md`, `scripts/qa-smoke.mjs`, 2026-12-21); the hand
  checks there (pen, trackpad, a phone on the LAN, a printed page) are not.
- **The facts in §4**, none of which has been recorded as checked except V9.
- **Illustrated performance** (`docs/performance.md`): one benchmark
  scenario is still over budget, Illustrated + Blend panning at zoom 1.0
  (frame p95 24.7 ms, 5 % dropped). Left to try: label sprites, rendering in
  a worker (only if still needed).
- **`/api/art`** (item 2.6, §1.7 point 3): the player page still loads the
  art tables as fixed scripts. Serving them as data needs `player.js` to take
  its tables from the server (`assets/player/`, now ours to change).
- **The Ollama classifier** (item 2.9): optional, desktop only.
- **Mobile:** out while the plugin is desktop only (§1.1). Two-finger pinch
  and pan stay, for touch screens on desktop.
- **Publishing** (item 2.11): done in the repository: GPL-3.0-or-later
  `LICENSE`, credits in the README, the manifest description and
  `isDesktopOnly` to the directory's rules (V9); history rewritten to the
  GitHub noreply address; repository public and 1.0.0 tagged (2026-11-14);
  the README and user guide rewritten for a standalone plugin (§1.0,
  2026-12-21); a scripted QA pass in real Obsidian (`docs/qa.md`,
  `scripts/qa-smoke.mjs`: two bugs found and fixed) and the README and
  listing screenshots (`docs/images/`). Left: the hand checks in
  `docs/qa.md` (pen, trackpad, a phone, a printer), the 1.1.0 release, then
  the submission at community.obsidian.md and its automated review.

### Deferred, outside both steps

- The full asset-pack system (§1.7 lists what is already prepared).
- The regional view (decision 21; not ported, and gone with the app).

---

## 4. Facts to check (unverified)

| # | Claim | Why it matters | When |
|---|---|---|---|
| V1 | Obsidian Sync syncs non-Markdown files only when "other file types" is on | `.json` map files wouldn't sync | 2.0 |
| V2 | Obsidian Sync takes the last-modified version of non-Markdown files on conflict | merge behaviour of the layer files | 2.0 |
| V3 | Obsidian Sync per-file size limit (recalled: 5 MB Standard) | the underlay was 6.1 MB | 2.0 |
| V4 | Renaming a note updates wikilinks in the index list **and** in frontmatter properties | the index and underlay links depend on it | 2.0 |
| V5 | Obsidian ignores dot-folders | where a Flutter-format campaign may live. Moot since §1.0 | 2.0 |
| V6 | `Vault.append` exists | an append-only sketch file, as an optimisation only | 2.8 |
| V7 | The Dart perfect-freehand port: licence, maintenance, quality | item 1.8. Moot since §1.0 (the plugin uses the JS library) | 1.8 |
| V8 | Pen pressure reaches Obsidian on Windows with Windows Ink | the sketch | 2.0 |
| V9 | Community review policy for plugins with a LAN server. **Checked 2026-11-14** (obsidian-developer-docs, *Community directory*): no rule against a local server; "network use" and "accessing files outside of Obsidian vaults" are allowed "if clearly indicated in your README" (done: README, *Network use*). But *Submission requirements* says a plugin using Node.js APIs (`fs`, `os`…) "**must** set `isDesktopOnly` to `true`", so the plugin now does (§1.1, 2026-11-14). Also from *Submission requirements*: description ≤ 250 characters, starting with a verb, ending with a period; no plugin id in command ids; a `LICENSE` file (*Developer policies*). All met | publishing only | 2.11 |
| V10 | Licence and quality of Flutter's `pdf` package, and of pdf-lib / jsPDF | the PDF export. The plugin's half: pdf-lib, MIT, in use since 2.10; Flutter's half moot since §1.0 | 1.14 / 2.10 |

---

## 5. Questions

### Resolved (2026-10-08)

| # | Question | Answer |
|---|---|---|
| Q1 | Where does the converter run? | **Both apps, each writing the other's format** (1.12 in Flutter, 2.7 in the plugin), governed by `docs/format/converter.md` (1.11). Since §1.0 only the plugin's legacy export is left. |
| Q3 | Sections per vault or per campaign? | **Per campaign**, in the `.hexmap.md` frontmatter. |
| Q4 | Where does the data folder sit? | `<Name>.hexmap.md` + a sibling `<Name>.hexlore/`; for a new map, both inside its own `<Name>/` folder (§1.4). |
| Q5 | Variant ids: strings everywhere or mixed? | **Strings everywhere** in format 2. |
| Q9 | Undo when a file changes underneath | Drop the undo entries touching the reloaded files, with a notice. Keep the rest. |
| Q6 | Exports | Both apps are used as they are: **no map embedded in notes**. The converters move WHOLE campaigns only. **An image exporter (PNG + PDF) in BOTH apps**, with the same options (§1.9): Players/GM, Clean/Illustrated, and a PDF that is the map only, split across pages. (The plugin's exporter stands; the rest is history, §1.0.) |

### Still open (each default stands until changed)

| # | Question | Default |
|---|---|---|
| Q11 | Nested section folders | **Refused** (one section per folder tree). |

### Closed by §1.0 (2026-12-21)

| # | Question | Outcome |
|---|---|---|
| Q7 | Close the known secrecy leaks (a `#dungeon` tag, a legacy `colorOverride`)? | **Both closed in the plugin.** Tags are never served. A hex whose feature is withheld (hidden, or unknown to this build) is now served its BIOME colour, not its `color_override`: a hex migrated from the old terrain-as-structure files keeps the structure's fill as an override, and "dungeon" grey gave the hidden feature away (`test/player_filter_keys.test.ts`, 2026-12-21). Players learn less than before, so no `format` bump (decision 31 is about new things players see); no conformance case changed. |
| Q2 | Flutter → plugin: a link in note text to a hex **name** with no note | Moot: that direction was the desktop app's. |
| Q8 | Does the regional view stay in Flutter? | Moot: the app is retired. |
| Q10 | Plugin repository name and location; minimum Obsidian version | `aleMode/hexlore-obsidian-plugin`, standalone; `minAppVersion` 1.13.0 (`manifest.json`). |
