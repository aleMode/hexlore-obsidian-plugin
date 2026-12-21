# HexLore

Build hex-crawl maps from the notes in your vault, then show your players a
live map in their browser that reveals only what they have found. Obsidian
keeps the notes; HexLore keeps the map.

![A hex map in the Illustrated style inside Obsidian: forests, hills and mountains, named places, region borders, the party's marker and hatched fog on hexes the players have not found, with the Map panel showing the selected hex and its note](docs/images/gm-map.png)

HexLore is for game masters running hex crawls and West Marches campaigns.
You paint a hex map, link your place, NPC, quest and region notes to its
hexes, and run the session from it: reveal hexes as the party explores, roll
encounters from your region notes, track travel time, and let players vote
on where to go next from their phones.

## Features

- **Paint a hex map.** Biomes and feature icons in a Clean or an Illustrated
  style, with optional blended edges; rivers drawn corner to corner, with
  widths; roads, trails and borders; named hexes; regions; any grid size.
- **Your notes on the hexes.** Link existing notes to hexes, or create them
  from templates into the campaign's sections (Places, NPCs, Quests…). Drag
  notes from the file explorer onto the map, Ctrl-hover a hex to preview its
  note, and see a note's hexes light up while you read it. Links survive
  renames, and the map file is an ordinary Markdown note.
- **A player view on any device.** One click starts a small web server on
  your computer. Players open the link, or scan a QR code, and see a
  read-only map of what you have revealed, updated within seconds. Your
  notes, secret features, threads and borders never leave your computer.

![The player view in a browser: only the revealed hexes, with their names, the party's marker and a "Where next?" box for voting](docs/images/player-view.png)

- **Fog of war and line of sight.** Reveal by dragging, by hex, or with
  line of sight from terrain heights. Every reveal can be undone.
- **Travel and the party.** Place the party, move it hex by hex with travel
  times by terrain and road, and let players vote on the next hex.
- **Encounters from your notes.** Roll the tables in a region note
  (`d6`, `2d6`, `d100`, `d66`, weighted lists, nested dice) and check the
  encounter chance. Rolls, trips and reveals go into the session note's log.
- **Sketch, then hexify.** Draw over the map with pen pressure, and turn
  the drawing into hex terrain in one step. Or import a picture of a hex map
  and have its terrain recognised.
- **Export.** PNG or print-ready PDF pages, for the GM or for players.
- **Maps at several scales.** Lay a continent, a region and a valley over
  one another at their real sizes.

Everything works offline. HexLore needs Obsidian 1.13 or later on a
computer (Windows, macOS, Linux).

## Getting started

1. In Obsidian, open **Settings → Community plugins → Browse**, search for
   **HexLore**, then select **Install** and **Enable**.
2. Select the **HexLore** icon in the left ribbon, then **New map…**. Give
   the map a name and a size. It gets a folder of its own with a section
   folder for each kind of note.
3. Pick **Paint** (key `2`) and paint some terrain. Pick **Select** (key `1`),
   select a hex, and use **New note…** or **Link a note…** in the Map panel.
4. Select the **players** button in the map's top bar to start the player
   view, and reveal hexes with the **Fog** tool (key `7`).

The [user guide](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/user-guide.md)
covers every tool, menu and setting.

To install by hand, download `main.js`, `manifest.json` and `styles.css` from
the [latest release](https://github.com/aleMode/hexlore-obsidian-plugin/releases/latest)
into `<your vault>/.obsidian/plugins/hexlore/`, then enable **HexLore** under
**Settings → Community plugins**.

## Requirements and limitations

- **Desktop only.** The player view needs a local web server, which the
  mobile apps cannot run. Players use their phones through the player view.
- Obsidian 1.13 or later.
- The Illustrated style with blended edges is the heaviest to draw; on a
  slower computer, panning a large map is smoother in the Clean style.
- Maps are stored in format 2. A format-1 map from an old version of the
  HexLore desktop app opens read-only.

## Network use and files outside the vault

HexLore contacts no remote service, sends no telemetry and makes no
outgoing requests. Two features reach beyond the vault, and both only when
you start them:

- **The player view** runs a small web server on your computer, so your
  players can open the map in a browser. It listens on this computer only
  (`127.0.0.1`, ports 5174–5180) unless you turn on **Serve on the local
  network** in the players menu; then devices on your network can reach it.
  It serves only the map, filtered to what players may see, and takes
  travel votes. It stops when you stop it or close Obsidian.
- **Export for the HexLore desktop app (legacy)…** writes a copy of the
  campaign into a folder you choose, outside the vault. It exists for moving
  a campaign into the HexLore desktop app, which is no longer developed.

## Your data

A map is a `.hexmap.md` note plus a folder of small JSON files beside it,
all in your vault, so it syncs and versions like the rest of your notes.
The format is documented in
[`docs/format/format-2.md`](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/format/format-2.md);
HexLore keeps any keys it does not recognise when it saves, and never
writes to a map it cannot fully read.

## Documentation

| Document | For |
|---|---|
| [User guide](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/user-guide.md) | using the plugin |
| [Changelog](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/CHANGELOG.md) | what changed, version by version |
| [Technical manual](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/technical-manual.md) | how it is built |
| [Design record](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/design.md) | the design decisions, what is built and what is left |
| [Map format](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/format/format-2.md) | the files a map is made of |
| [Performance](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/performance.md) | the renderer benchmark and its results |
| [QA](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/qa.md) | the checks run in real Obsidian before a release |
| [Workflow](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/docs/workflow.md) | how every change is made |

## Develop

```sh
npm install
npm run check              # lint + test + build: what every change must pass
npm test                   # Vitest
npm run dev                # rebuild main.js on change, copied into the dev vault
npm run build              # type-check + production bundle
```

Node 24 (`.node-version`). Each build is copied into a dev vault:
`$HEXLORE_VAULT`, else `../obsidian-test-vault`; `HEXLORE_VAULT=none` skips
it. Bug reports and ideas are welcome as
[GitHub issues](https://github.com/aleMode/hexlore-obsidian-plugin/issues).

HexLore began as the companion of the HexLore desktop app, whose map format,
core logic and player page it ported. The desktop app is retired; this
plugin now carries the project on its own.

## Credits

Feature and biome icons from [game-icons.net](https://game-icons.net) by
[Lorc](http://lorcblog.blogspot.com), [Delapouite](https://delapouite.com)
and [Faithtoken](http://fungustoken.deviantart.com), under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (also listed in
the map menu, *About and credits…*). Illustrated terrain symbols from
[Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator)
(MIT). Strokes by
[perfect-freehand](https://github.com/steveruizok/perfect-freehand) (MIT);
PDFs by [pdf-lib](https://pdf-lib.js.org) and
[@pdf-lib/upng](https://github.com/Hopding/upng) (MIT); the player link's QR
code by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)
(MIT).

## License

HexLore for Obsidian is free software under the
[GNU General Public License v3.0 or later](https://github.com/aleMode/hexlore-obsidian-plugin/blob/main/LICENSE).
