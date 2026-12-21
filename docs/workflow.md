# HexLore workflow

How every change to HexLore for Obsidian is made. It is the minimum process
that keeps `main` working, the docs true and a release reproducible. Claude
Code sessions follow it too (`CLAUDE.md` loads it).

Until 2026-12-21 this file described two apps kept in step (the HexLore
desktop app and this plugin). The desktop app is retired; the plugin owns
everything it used to share with it: the map format (`docs/format/`), the
conformance fixtures (`test/fixtures/`), the art tables and the player page
(`assets/`), and the decision records (`docs/decisions/`).

## 1. The repositories

| Repository | Holds | Visibility |
|---|---|---|
| `aleMode/hexlore-obsidian-plugin` (this one) | the plugin, its docs, its fixtures | public |
| `aleMode/obsidian-test-vault` | the dev vault with a real campaign; every build copies the plugin into it | private, ALWAYS |

They sit side by side (`hexlore-obsidian/`, `obsidian-test-vault/`); this
repository's `test-vault` is a git-ignored link to the other.

## 2. The rules

1. **`main` always works.** Every change happens on a branch and is merged
   only when `npm run check` passes.
2. **Every bug fix comes with a test** that failed before the fix.
3. **Docs and changelog change in the same commit as the code** (§6).
4. **Never work on the real campaign.** Test on a copy; the dev vault's
   campaign is live data.
5. **The map files are a format, not an implementation detail.** A change to
   what is written into them starts in `docs/format/format-2.md`, and a
   change to what players may see bumps `format` (decision 31).

## 3. Every session

| When | Do |
|---|---|
| Start | `git pull` here (and in the vault, if you will build the plugin). |
| Stop | Commit or stash, then `git push` where you committed. The other machine starts from what you pushed. |

## 4. The loop (every change)

1. **Issue.** Open a GitHub issue (templates: *Feature* or *Bug*). One or two
   sentences are enough; it is the to-do list.
2. **Branch** from an up-to-date `main`:
   `git switch main && git pull && git switch -c <type>/<short-name>`.
   Types: `feat/`, `fix/`, `perf/`, `docs/`, `chore/`.
3. **Change, test, document.**
   - logic in the pure layer (`src/core/`, `src/notes/`, `src/party/`…), UI
     as thin wiring;
   - a test for the new behaviour, or the failing test for the bug;
   - the docs from §6, and a line in `CHANGELOG.md` under *Unreleased* for
     anything a user would notice.
4. **Check:** `npm run check` (lint + test + build).
5. **Commit** with a message that says what and why:
   `Map panel: reorder a hex's notes by drag`. Add `Fixes #12` to close the
   issue.
6. **Merge and push:**
   `git switch main && git merge --no-ff <branch> && git push && git branch -d <branch>`.
   Open a pull request instead when you want CI to check it before it lands
   (the PR template carries the checklist).

## 5. Kinds of change

- **A feature.** The loop above. If it writes something new into the map
  files, update `docs/format/format-2.md` first; unknown keys must keep
  round-tripping (`CLAUDE.md`, *Rules that bite*).
- **A bug fix.** Reproduce it on a copy of a campaign, write the test that
  fails because of it, then fix until it passes.
- **An optimization.** Measure BEFORE with *Benchmark the renderer* (map
  menu → HexLore; `docs/performance.md`), change one thing at a time, measure
  AFTER on the same machine, and keep the change only if the numbers improve.
  Record the numbers in `docs/performance.md`; a choice between approaches
  becomes a decision in `docs/design.md`.

**Core behaviour and the conformance fixtures.** `src/core/` was ported from
the desktop app and `test/fixtures/conformance/` holds the cases its Dart code
produced. They are frozen: a DELIBERATE behaviour change edits the cases it
changes in the same commit and says so in the message; any other failing case
is a bug (`docs/technical-manual.md` §6).

## 6. Where each kind of information goes

| You changed… | Update, in the same commit |
|---|---|
| something the user sees (tool, menu, shortcut, dialog) | `docs/user-guide.md`, and `CHANGELOG.md` |
| structure (a layer, a module, the build, a file on disk) | `docs/technical-manual.md` |
| a design choice with a "why" or a rejected alternative | a decision in `docs/design.md` §1 |
| the map format or the `.hexmap.md` index grammar | `docs/format/format-2.md` / `docs/format/converter.md` §3, FIRST |
| progress (an item built, something new open) | `docs/design.md` §3 |
| a rule a coding session must not break | `CLAUDE.md`: one short line pointing at the record |
| an idea, a bug, a "not built yet" | a GitHub issue, not a doc |

## 7. Commits, branches, versions

- One logical change per commit. "fix vari" tells nobody anything, least of
  all you in six months.
- Branches live hours or days, not weeks. Delete them once merged.
- Semantic versions: patch = a fix, minor = a feature, major = a breaking
  format change (with a `format` bump).

## 8. Releases

1. Move *Unreleased* in `CHANGELOG.md` under the new version and date;
   commit.
2. `npm version X.Y.Z` (updates `manifest.json`, `package.json` and
   `versions.json`, tags without a `v`), then `git push --follow-tags`.
3. The release workflow checks, builds and attests the plugin and makes a
   DRAFT release with `main.js`, `manifest.json` and `styles.css`. Run
   `docs/qa.md` (`scripts/launchObsidian.ps1`), install the three files into
   a fresh vault, try it, then publish the release.
4. The community directory (community.obsidian.md) reviews every new release
   automatically; check the plugin's page there for its result.

## 9. Command sheet

| Task | Command |
|---|---|
| All checks | `npm run check` |
| Tests only | `npm test` |
| Run | `npm run dev`, then reload Obsidian |
| Rewrite the legacy export's expected output | `HEXLORE_WRITE_CONVERTER=1 npm test -- convert` (review the diff) |
| Build without touching the dev vault | `HEXLORE_VAULT=none npm run build` |

## 10. With Claude Code

- **`/start-change`** at the beginning: it classifies the change, makes the
  branch and lists what will need updating.
- **`/finish-change`** at the end: it runs the checks, updates docs and
  changelog, and proposes the commit message.
- Claude does not commit to `main`, push, or tag unless you ask.

## 11. One-time setup (tick when done)

- [ ] GitHub: `main` is the default branch.
- [ ] Node 24 (`.node-version`; fnm picks it up).
- [ ] The `test-vault` link: `mklink /D test-vault ..\obsidian-test-vault`
      (cmd, inside `hexlore-obsidian`).
