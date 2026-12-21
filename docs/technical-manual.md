# HexLore for Obsidian: technical manual

How the plugin is built and how its parts fit together. The user-facing
side is `docs/user-guide.md`; the design decisions and what is still open
are in `docs/design.md`; the detailed rules for changing each part are in
`CLAUDE.md`.

## 1. What it is

An Obsidian plugin (TypeScript, bundled with esbuild) that is a **map
builder, viewer and player server** for a hex-crawl campaign. A map is
campaign format 2 (`docs/format/format-2.md`) in a folder of the vault, plus
a `.hexmap.md` index note; notes stay ordinary vault notes, and the map
points at them.

It began as the Obsidian port of the HexLore desktop (Flutter) app, and much
of `src/core/`, the importer and the player page are ports of that app's
code; file headers say what each one ports. The desktop app is retired
(design §1.0), so this repository now owns the format, the fixtures, the
art tables and the player page (§6).

The plugin is declared desktop-only (`isDesktopOnly: true`, design §1.1:
the community directory requires it of a plugin using Node.js APIs). The
parts that use Node (the player server, the legacy export) still load its
modules lazily, only through `src/desktop.ts`.

## 2. Repository layout

```
manifest.json, versions.json   Obsidian's plugin manifest and version map
package.json                   scripts and dependencies
esbuild.config.mjs             bundles src/main.ts → main.js (+ dev-vault copy)
eslint.config.mts              includes eslint-plugin-obsidianmd
vitest.config.ts               tests; `obsidian` aliased to test/mocks/
styles.css                     all the plugin's CSS
src/                           the plugin (§4)
test/                          Vitest tests, helpers, the Obsidian stand-in
test/fixtures/                 conformance cases, the legacy export's pair (§6)
assets/player/                 the player page and the art tables (§6)
assets/variant_ids.lock        every variant id ever issued
scripts/                       scoped.mjs (build helper); launchObsidian.ps1,
                               cdp.mjs, cdpClient.mjs (QA in real Obsidian)
docs/                          user guide, this manual, design, performance,
                               workflow; format/ (the map format) and
                               decisions/ (records inherited, §6)
.github/workflows/             CI and the tag-triggered release
```

## 3. Build, test, develop

Node 24 (`.node-version`; with fnm, `eval "$(fnm env)"` in a fresh shell).

| Command | What it does |
|---|---|
| `npm install` | dependencies |
| `npm test` | Vitest: every test, including the conformance fixtures |
| `npm run lint` | ESLint (with Obsidian's plugin rules) |
| `npm run build` | type-check, then a production bundle |
| `npm run dev` | rebuild on change |
| `npm version <x.y.z>` | bump `manifest.json` and `versions.json` |

Every build also **copies** `main.js`, `manifest.json` and `styles.css` into
a dev vault's `.obsidian/plugins/hexlore/` (plus a `.hotreload` marker for
the Hot Reload plugin). The vault is `$HEXLORE_VAULT`, else
`../obsidian-test-vault`; `HEXLORE_VAULT=none` skips the copy (CI does).

## 4. Architecture

```
core  ←  storage  ←  view / render / server / importer / sketch / convert
```

| Folder | What it holds |
|---|---|
| `src/core/` | Pure TypeScript (no `obsidian`, no DOM, no Node): ports of the desktop app's `lib/core/`, file for file where possible. Geometry and anchors, hex and line models, regions, threads, remap, line of sight, hex clipboard, map scale, overlay filter, **player filter**, river edit and snap, sketch model, variant ids, paint chunks, `json.ts` (the campaign JSON encoding), and `map.ts` (the plugin's model: the desktop app's Campaign minus what notes replace). |
| `src/storage/` | The map on the vault. `map_codec.ts` (format-2 files ↔ model, byte-identical to the format's reference output, the `format2_files` fixture), `map_store.ts` (the loaded map: dirty files, 500 ms debounced flush, external changes, read-only rules), `store_registry.ts` (one store per data folder, shared by views), `vault_fs.ts`, `hexmap_index.ts` / `index_file.ts` (the `.hexmap.md` index), `data_link.ts` (keeps `data:` right across renames). |
| `src/render/` | The renderer. `scene.ts` (render model + caches), `painter.ts` (paints a scene rect), `tiles.ts` + `map_canvas.ts` (tiled pan, stretched zoom), `textures.ts` (atlas pages for sprites and texture slices), `art.ts` (the art registry), `art_tables.ts` (loads the JS spec and tables from `assets/player/`), `image_export.ts`, `players_scene.ts`. |
| `src/edit/` | Editing without Obsidian: `editor.ts` (every map change), `undo.ts`, `editors.ts` (one editor per store). |
| `src/view/` | Obsidian views and UI: `map_view.ts` (the map), `top_bar.ts`, `toolbar.ts`, `display_panel.ts`, `inspector_view.ts` (the Map panel), `open_note.ts` (a note opened from the map: Page preview's window via `hover-link`, or a pane), `sections_view.ts`, `sketch_mode.ts`, `import_wizard.ts`, modals. |
| `src/notes/` | Note conventions (`note_meta.ts`: kinds, `location`, templates, which hexes a note stands for), encounter tables (`encounter_table.ts`), the session log's text (`session_log.ts`), renames for kept links (`link_renames.ts`), NPC page sections. |
| `src/party/` | The party and travel time (design §1.12): `travel.ts` (pure: entry cost by terrain and road, scaled by hex size; days and hours), `party.ts` (pure: the per-map book in `data.json`), `party_control.ts` (Obsidian side: move, place, time, `PARTY_EVENT`). |
| `src/server/` | The player server (`player_server.ts`, Node `http` passed in), its Obsidian side (`control.ts`), the player page assets. |
| `src/convert/` | LEGACY "Export for the HexLore desktop app…": `flutter_export.ts` (pure planner), `write.ts` (Node `fs`), `export_command.ts`. |
| `src/importer/` | Port of the desktop app's importer on plain RGBA rasters. |
| `src/sketch/` | Bucket fill and hexify. |
| `src/dev/` | The synthetic 100 × 100 map and the renderer benchmark. |
| `src/main.ts` | The plugin: views, the three commands kept for hotkeys, the index → map view switch (`WorkspaceLeaf.prototype.setViewState` wrapped through `patch.ts` `around`: on unload it becomes a pass-through if another plugin wrapped it after us, so their wrapper survives; plus a `file-open` fallback), rename following. |
| `src/plugin_menus.ts` | The ribbon icon's menu and the file-menu entries (right-click a map file or a note); everything else is in the Map menu. |

### Data flow

1. Opening a `.hexmap.md` note switches its leaf to the map view (the
   Excalidraw pattern; "Open as Markdown" escapes it).
2. The view asks the **store registry** for the store of the index's data
   folder. The store reads every layer file and chunk through `map_codec`.
3. The view builds a **scene** from the model and the index's note links,
   and the **map canvas** paints it in tiles.
4. A tool gesture calls the **editor**. The editor changes the model, records
   undo, marks files dirty, writes note-link changes to the index
   (`vault.process`, as per-hex deltas), and reports the changed cells.
5. The scene records the edit's **damage** (a scene rect); only the tiles it
   touches are redrawn.
6. The store flushes dirty files after 500 ms, and on quit. It recognises its
   own writes; a change made elsewhere (git pull, another device) reloads
   that file only, and undo entries that touched it are dropped with a
   notice. Before writing a file, a flush reads it: if it changed since the
   store last read or wrote it (a sync whose event still waits in the
   registry's 250 ms batch), the flush reloads it instead of writing over it.

## 5. The files

- **The map data folder** `<Name>.hexlore/` is campaign format 2
  (`docs/format/format-2.md`): `campaign.json`,
  `paint/` chunks, one file per layer, `player/revealed.json`, `sketch/`,
  `import/underlay.json`.
- **The index** `<Name>.hexmap.md` is the plugin's only Markdown file:
  frontmatter (`hexlore-plugin: map`, `hexlore-index: 1`, `data`,
  `underlay`, `trace-image`, `sections`) and two link sections, `## Hexes`
  and `## Regions`. The grammar is in `docs/format/converter.md` §3.
  Everything else in the file is left byte for byte.
- **Per-device state** (camera, style, blend, panel state) is in
  `app.saveLocalStorage`, never in synced files. **Vault settings** are in the
  plugin's `data.json` (the templates folder, the LAN switch, "A folder
  for each new map", the "Show maps together" layout).
- **A new map** (`createMap`, `view/map_menus.ts`) goes in a folder of its
  own: `<Name>/<Name>.hexmap.md`, `<Name>/<Name>.hexlore/` and the numbered
  section folders of `MAP_FOLDER_SECTIONS` (`storage/hexmap_index.ts`),
  written into the index as its `sections`. The section NAMES stay the
  legacy export's (it places notes by them); only the folders are numbered. With the setting off, the
  index and data folder go straight into the chosen folder and the index
  has no `sections` (the defaults at the vault root apply).
- **Read-only cases:** a newer format, a format-1 folder (only the retired
  desktop app could migrate those), or a file that cannot be parsed (never
  written back).

## 6. The format, the fixtures and the art (inherited)

Until 2026-12-21 these files were COPIED from the desktop app's repository
(`vendor/`, `npm run vendor`). The desktop app is retired (design §1.0), so
they now live here and are changed here, under these rules:

| Where | What | How it changes |
|---|---|---|
| `docs/format/format-2.md` | the map files: layout, encoding, versioning | FIRST, before code that writes something new. A change to what players may see bumps `format` (decision 31); a newer `format` opens read-only in older versions. |
| `docs/format/converter.md` | §3: the `.hexmap.md` index grammar (binding); §4–§6: the legacy export's contract (history) | §3 first, then `hexmap_index.ts`. |
| `docs/decisions/` | the desktop app's decision records ("decision N"), `importer.md` for 12–12l | not extended: new decisions go in `docs/design.md` §1. |
| `test/fixtures/conformance/` | cases the desktop app's Dart `core` produced; `test/conformance.test.ts` runs them against `src/core/` (floats to 1e-9 relative, `hash2` exact; `README.md` there) | FROZEN. A deliberate behaviour change edits the cases it changes, in the same commit, and the message says so. Any other failing case is a bug. `format2_files.json` also pins the byte-exact file encoding (`test/map_codec.test.ts`). |
| `test/fixtures/converter/` | the legacy export's fixture pair; `flutter_to_plugin/expected` is also the vault of `test/smoke_views.test.ts` | `HEXLORE_WRITE_CONVERTER=1 npm test -- convert` rewrites `plugin_to_flutter/expected` from the export; review the diff. |
| `assets/player/` | the player page (`index.html`, `player.js`, `player.css`), `render_spec.js`, `texture_spec.js`, glyph and texture tables | The renderer USES these (wrapped at build time by `scripts/scoped.mjs`, `src/render/art_tables.ts`); the player page loads the same files, so the two views cannot disagree. The tables were generated once by Dart tools that are not in this repository: edit them by hand, keeping their ORDER (an index is a stored variant), and run `test/art.test.ts` and `test/party_page.test.ts`. |
| `assets/variant_ids.lock` | every variant id ever issued | append only; never remove or reuse an id (`test/art.test.ts`). |

JSON details: a field the format types as `double` is written through
`dbl()` so it prints as `6.0`; files are read with `parseJson`, which keeps
`x.0` numbers so unknown keys round-trip byte for byte. Unknown keys and
values are kept (`extra` / `raw`) and written back.

## 7. Rendering

- **Two styles**: Clean (fills, stamps, outlines, coastlines) and Illustrated
  (ground textures, features as objects in a clearing, optional blended
  edges), from the spec in `assets/player/`, so the map matches the
  player page.
- **Levels of detail** by on-screen hex radius: under 6 px coarse, under
  14 px fills and borders, above that stamps, textures and labels.
- **Tiles**: panning draws 256 px tiles; zooming stretches what is held and
  settles into a new set progressively.
- **Damage**: an edit redraws only the tiles and overview bands its damage
  rect touches. `test/tile_damage.test.ts` traces every tile before and after
  each kind of edit; change what the painter draws beyond a hex and it tells
  you whether the reach constants must grow.
- **Rasters**: sprites and texture slices live in 2048² atlas pages, drawn on
  a CPU canvas and copied in. A frame makes at most 8 new rasters; tiles that
  had to use a stand-in are redone while idle. Idle work runs one piece per
  `requestIdleCallback`.
- Measured record and the benchmark: `docs/performance.md`.

- **Show maps together** (`view/atlas_view.ts`, the maths in the pure
  `view/atlas_layout.ts`): a read-only GM view of several maps in one WORLD
  frame measured in miles (km converted). A map is placed by its centre and
  a fit factor (1 = the size its `hex_distance` gives); its own MapCanvas
  gets a camera derived from the world camera (`mapCamera`, set with
  `MapCanvas.setCamera`, which bypasses the map view's zoom limits), is
  TRANSPARENT (`new MapCanvas(…, { transparent: true })`: base, tiles and
  overview cleared instead of filled; the map view stays opaque, cheaper to
  composite) and paints only hexes with terrain (`MapScene.paintedOnly`: no
  empty cells, no hex holding only a name or notes), sits in a layer
  clipped to its grid (`clip-path`), and takes an opacity from its
  on-screen hex size (`atlasOpacity`: in from 2 px, full 10–120 px, a ghost
  by 240 px, gone at the renderer's own zoom limit). A map at opacity 0 or
  off screen is hidden and not rendered. Coarsest at the bottom. The
  canvases are sized to the stage at every paint (and a `ResizeObserver`
  asks for one): Obsidian's `onResize` misses a view laid out after it
  opened, and a canvas left at its old size is stretched. A hidden map's
  layer measures 0, so its canvas is sized when it is shown again, never
  while hidden (sized to 0, it stayed blank for good). Scenes are
  rebuilt on the store's `saved` / `reloaded` events (stores shared with
  the map views through the registry). The layout is `atlas` in
  `data.json`; renames follow (`renamePaths`); the camera is per device.
  Not in the shared contract: nothing is written to a map.

## 8. Notes and sections

- A hex's notes are the links on its `## Hexes` line; the first is the
  principal note. The editor writes changes through a link writer
  (`vault.process`) applied to the file as it is at that moment. A failed
  write calls `linkWriteFailed`: the view says so and reads the index again.
- Undo snapshots keep link TEXT. `editor.fixLink` brings a kept text up to
  date when it is written back: a link that no longer resolves follows this
  session's renames (`notes/link_renames.ts`, fed by `main.ts` from the
  vault's rename events; `noteRenames` in `vault_notes.ts`), keeping its
  heading and alias.
- `note_meta.ts` holds the conventions: `type: npc | quest | place`,
  `location` (links to place notes, never coordinates), templates
  (`{{title}}`, `{{hex}}`, `{{map}}`, `{{date}}`, `{{time}}`). A note stands
  for the hexes that list it plus the hexes that list its places.
- Sections are `{name, folder, template?}` in the index frontmatter, one per
  folder tree, no nesting. Their folders and templates are vault paths,
  which Obsidian does not update: `main.ts` rewrites them on a rename
  (`sectionsAfterRename`, one rename at a time, worked out from the
  frontmatter as it is when written, since a folder rename fires an event
  per file inside it).
- Encounters: `notes/encounter_table.ts` (pure) reads a region note's tables
  and rolls them; `view/encounter_roller.ts` rolls from the panel and the hex
  menu, keeps the session's rolls per map (memory only) and appends to the
  session note (the newest note in GM notes). The desktop app's simpler
  reader is ported unchanged as `core/region_encounters.ts` for the
  conformance fixtures and is not used by the views.

## 8b. The party, the session log, the preview

- `party/party_control.ts` keeps the party per map in `settings.party`
  (saved with the plugin data, followed on rename). The map view draws it
  (`render/overlay.ts` `drawParty`, hollow on an unrevealed hex), the hex
  menu places or moves it, `view/travel_modal.ts` is the trip (time from
  `party/travel.ts` `entryCost`, editable; the reveal inside
  `editor.quietFog` so it is logged once, with the trip), and the map
  panel shows the time.
- `view/session_note.ts` finds the session note and appends to its log
  (`notes/session_log.ts`), one write at a time per note; `logEvent` obeys
  the "Session log" setting. The editor reports each fog step through
  `fogDone` (never undo / redo).
- Preview as players: `map_view.ts` `setPreviewPlayers` builds the scene
  from `filterCampaignForPlayer` → `playersSceneData`; while it is on,
  editor events schedule a rebuild instead of patching the scene.

## 9. Player server

`src/server/player_server.ts` serves the player page (`assets/player/`),
`/api/map` (the ported player filter's output, with an ETag), `/api/votes`
and `POST /api/vote` (travel votes, in memory). Ports 5174–5180, localhost
unless "Serve on the local network" is on. `control.ts` serves one map at a
time from its **live** store model, refuses a newer format (503) and reports
a failed start to the GM. Start and stop run one at a time (a queue in
`control.ts`), so two quick starts cannot orphan a server. The server
answers only a `Host` that is an IP address, `localhost` or this computer's
name (DNS rebinding: 421 otherwise), takes a vote only from its own
`Origin` (403), lets one remote address hold at most
`MAX_VOTERS_PER_ADDRESS` (8) voters, and counts the addresses that polled
`/api/map` in the last 10 s (`connectedCount`, the status bar). The started
dialog draws a QR code of a LAN link (`qr.ts`, qrcode-generator, as an SVG
built with the DOM). The served page gets the plugin's party script
(`party_script.ts`, added by `assets.ts` after the page's own scripts; it
wraps the page's `drawVoteMarkers` and polls `/api/party`, which names the
party's hex only while it is revealed). `test/party_page.test.ts` runs the real
page in jsdom against a live server, so a change to `player.js` that breaks
the wrap fails there. The Players image export refuses a newer format
the same way, in `render/players_scene.ts`. The filter is the ONLY path to players, and it is
map-only: notes are never read.

## 10. Exports, sketch, importer

- **Image export** (`render/image_export.ts`): the painter offscreen, tile by
  tile; PNG with a scale bar and credits strip; PDF through pdf-lib, split
  across pages. The Players version is built from the filter's payload,
  never from the model.
- **Legacy export for the desktop app** (`src/convert/`, design §1.0):
  follows `docs/format/converter.md` §5. Notes are placed by section, NPC
  and quest notes become records, links are rewritten to the app's names,
  and a round-trip manifest with FNV-1a fingerprints lets that app's export
  back to Obsidian collapse copies. Kept working and tested; nothing new is
  built on it.
- **Sketch** (`view/sketch_mode.ts`): a mode of the map view with its own
  canvas and its own undo history. Strokes are perfect-freehand outlines with
  the desktop app's parameters. Hexify goes through `core/import_plan.ts` and
  `editor.applyImport` as one undo step.
- **Importer** (`src/importer/`, `view/import_wizard.ts`): the desktop
  app's pipeline file for file (read `docs/decisions/importer.md` first).
  Libraries are stored in the plugin folder in that app's format. Not ported: the Ollama
  classifier and the multi-isolate fan-out (chunks yield to the UI instead).
  The wizard reads the picture's pixels from a canvas, so it loads the file's
  bytes (`vault.readBinary`) under a `blob:` URL: a picture loaded from
  `getResourcePath` (`app://…`, another origin) taints the canvas and
  `getImageData` throws. The underlay and the trace image are only drawn, so
  they use the resource URL.

## 11. Tests

- `npm test` runs everything under `test/`. The `obsidian` module is replaced
  by `test/mocks/obsidian.ts`; `test/smoke_views.test.ts` runs every view
  against it.
- Many tests are ports of the desktop app's. The conformance and converter
  tests run on `test/fixtures/` (§6).
- `test/publish_rules.test.ts` holds the community directory's rules
  (manifest, description, licence, README sections, command ids) so a
  release cannot break them.
- `test/renderer.test.ts` also renders the dev vault's real campaign when
  `test-vault/` (a git-ignored link to the dev vault) exists, and skips it
  otherwise.
- `HEXLORE_WRITE_CONVERTER=1 npm test -- convert` rewrites the legacy
  export's expected output (§6).
- **In real Obsidian:** `scripts/launchObsidian.ps1` copies the dev vault to
  `.dev/qa-vault` (git-ignored; the real campaign is never opened), builds
  the plugin into the copy and starts Obsidian on it with its own profile and
  remote debugging on port 9223. `scripts/qa-smoke.mjs` runs the scripted
  checks of `docs/qa.md`; `scripts/cdp.mjs` evaluates in the app and
  takes screenshots (`scripts/cdpClient.mjs`: Chrome DevTools Protocol,
  real mouse and keyboard input). The checklist is `docs/qa.md`.

## 12. Releasing

1. Move *Unreleased* in `CHANGELOG.md` under the new version; commit.
2. `npm version <x.y.z>` updates `manifest.json`, `package.json` and
   `versions.json` and creates the tag (no `v` prefix, `.npmrc`).
3. Push the tag. `.github/workflows/release.yml` runs `npm run check`, builds,
   attests `main.js`, `manifest.json` and `styles.css` (build provenance) and
   creates a **draft** GitHub release with them.
4. Install the three files into a fresh vault, try the plugin, then publish
   the draft. The directory installs from the release whose tag equals the
   manifest's `version`; BRAT users get it from there too.
5. The community directory (community.obsidian.md: sign in, link GitHub,
   add the repository) reviews each new release automatically, against its
   developer policies and `eslint-plugin-obsidianmd`. A failing review is
   fixed with a new release (design V9).
