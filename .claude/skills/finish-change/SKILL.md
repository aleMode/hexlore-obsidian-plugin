---
name: finish-change
description: Finish a change to HexLore the way docs/workflow.md prescribes - run the checks, update docs and changelog, propose the commit. Use when the work of a change is done, before saying it is complete, and whenever the user asks to wrap up, commit or merge.
---

# Finish a change

The workflow is `docs/workflow.md`. Report each step's outcome plainly; a
failing check is reported with its output, never hidden.

1. **Checks:** run `npm run check`. All must pass.
2. **Tests:** confirm the change has a test (for a bug: one that failed
   before the fix). If not, write it now.
3. **Docs** (workflow.md §6): update every one that applies, in this change:
   user guide, technical manual, a decision in `docs/design.md`, the format
   docs (`docs/format/`), a `CLAUDE.md` rule. Add a line to `CHANGELOG.md`
   under *Unreleased* for anything a user would notice.
4. **The format:** if the change writes anything new into the map files or
   the `.hexmap.md` index, is `docs/format/` updated, and does a change to
   what players see bump `format` (decision 31)? If a conformance case in
   `test/fixtures/conformance/` was edited, is it a deliberate behaviour
   change, and does the commit message say so?
5. **Commit message:** propose one: an imperative summary saying what and
   why, and `Fixes #N` when there is an issue.
6. **Next steps for the user**, as commands: commit, merge into `main`
   (`git switch main && git merge --no-ff <branch>`), push, delete the
   branch. Do not commit, merge, push or tag yourself unless the user asks.
