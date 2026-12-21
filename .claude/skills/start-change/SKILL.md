---
name: start-change
description: Start any change to HexLore (a feature, a bug fix, an optimization, a refactor) the way docs/workflow.md prescribes. Use at the beginning of every piece of work that will edit code or docs in this repository, before the first edit, even when the user just says "add X" or "fix Y".
---

# Start a change

The workflow is `docs/workflow.md` (§4 the loop, §5 the kinds of change).
Follow it; when the user asks to skip a step, say which one and why it
exists, then do as they decide.

1. **Understand the request.** If it is unclear what "done" means, ask one
   short question; otherwise go on.
2. **Classify it** (workflow.md §5) and say so in one line: a **feature**, a
   **bug fix** (the failing test comes first) or an **optimization**
   (measure before, with the renderer benchmark). Say too whether it touches
   the map format, the `.hexmap.md` index or what players see: then
   `docs/format/` changes first.
3. **Check the state** with git: current branch, uncommitted changes, and
   whether `main` is behind its remote. Uncommitted work that is not part
   of this change: ask before touching it.
4. **Branch** from an up-to-date `main`: `feat/`, `fix/`, `perf/`,
   `docs/` or `chore/` plus a short name. Never edit on `main`. If the
   user already made a branch for it, stay on it.
5. **Issue.** Ask for the GitHub issue number if there is one (for the commit
   message); do not insist on one for a small change.
6. **Plan out loud, briefly:** the files you expect to change, the test you
   will write, and the docs from workflow.md §6 that will need a line. Read
   the decision record for the area (`docs/design.md` §1,
   `docs/decisions/`) before changing it.

Then do the work. Finish with `/finish-change`.
