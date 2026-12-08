# Changelog

## 0.3.0

From a first real project (an admin shell on a UI library), where the owner had to order shared parts by hand
and the agent chose mobile scope and extra screens on its own.

- Skills: new `components`. Runs after `design-language` and before the first screen: lists every part used in
  two or more places, maps each to the UI library (use as is / wrap / build, one-line reason), writes a
  `Components` table in the design language, draws every state on the canvas, builds the gallery route and sets
  `gallery`, writes the code. Uncoded parts stay listed as `not built`.
- Skills: `design` gains a surfaces step (which tasks each surface offers and the navigation pattern; the owner
  decides, never the agent), allows screens listed under the tasks file's `## Infrastructure screens` (sign-in,
  shell, not found, no permission, session expired) without a task of their own, and writes a `## Decisions`
  table whose source is `owner`, `rule:<id>`, `reference:<id>` or `agent`. Hard-to-undo `agent` rows open the
  report. A reference pattern is cited as `reference:<id>`, never as a kit rule.
- Skills: `ux-gate` checks the Decisions table by hand; `ux-init` proposes the Infrastructure screens section
  (lines marked `(assumed)`, added only with the owner's OK) and records `uiLibrary` and `paths.components`;
  `design-language` points at `components` as the next step.
- Core and bin: `ux-doctor [skill ...]` (`ux-ui-kit/doctor`) checks before a skill runs what it needs and is
  missing: config, paths that are set but absent, rule-file headings (BLOCK) and sections still holding only
  the template's text (WARN), the tasks file's `## Infrastructure screens` and `## Surfaces`, the design
  language's Components table, and dark values in the design language and tokens (following local
  `@import`). Every skill runs it first; `ux-init` ends its report with it. In six pressure runs every agent
  found these gaps only half-way through.
- Config: `uiLibrary`, `paths.components` and `componentPrefix`.
- Skills: `components/references/ui-libraries.md` answers five questions (detect, theme, sizes and defaults,
  parts, gallery) for Nuxt UI 4, shadcn/ui, MUI 9 and Vuetify 4, checked against each library's current docs,
  plus `none`. A library not listed is read from its own docs first.
- Skills, after pressure runs on a fixture project: `components` asks its three config keys in one message
  up front, lists shell parts always, keeps unconfirmed reference patterns as `Candidates`, counts a
  composite as build, adds a theme step (missing themes are never invented), a `code` column, and gallery
  states shown through props. `design` batches every owner question into one message, writes the surface
  answer to the tasks file's `## Surfaces` so it is asked once, proposes `## Infrastructure screens` itself,
  counts sign-in once per session, gives the journey columns when no template exists, and widens `rule:` to
  design-language sections and kit steps. Both name rule-file sections that still hold only template text.
  Precedence puts the project's HIG above the skill. `ux-audit` counts sign-in once per session.
- Core: `parseTasks` skips task-id tables under `## Surfaces` and `## Infrastructure screens`; before, their
  rows were read as budget rows.
- Rule template `design.md`: shared parts come from the Components table; one line on where a screen's code lives.

## 0.2.1

- Core: `tokenDiff` resolves `var(--x)` and `var(--x, fallback)` chains across every token read before it
  compares, with a cycle guard. A chain that does not resolve is `unresolved`, with the `missing` name (and
  `cycle` when it loops), and is never counted as `different`. A resolved row keeps the written text in
  `declared`. New exports: `resolveValue`, `cssImports`, `readCssTree`. Before, a semantic token such as
  `var(--leaf-600)` was compared as a literal string, so most rows of a real project came out `different`.
- Bin: `ux-reference diff` follows local `@import` of relative CSS files (quoted or url(), each file once;
  remote and package imports are skipped) and accepts several `--tokens` files. The summary line adds
  `unresolved N`. Scope is unchanged: `:root` and `@theme` blocks, or `--block`.

## 0.2.0

- Core: `ux-ui-kit/reference` normalises a reference product's design values (designlang output, the site's own
  custom properties, community notes, official docs) into one `Reference`. Each value has an evidence tag
  (`measured`, `official-doc`, `community`, `inferred`). A site variable beats designlang, then official docs, then
  community, then inferred, and the values that lose stay in `conflicts`. Odd values become `flags` and are never fixed. designlang's generated ramps
  are `inferred`, and its generated names never become ids. `tokenDiff` compares mapped project tokens (any colour
  notation, px/rem, ms/s), `driftDiff` compares two runs.
- Bin: `ux-reference normalize | diff | drift` prints a short summary and writes full detail to `--out`.
- Config: `reference` gains `url`, `dir` and `designlang` (pinned version).
- Skills: `design-language` (reference to the project's design language, tokens, research, patterns, shots) and
  `ux-init` (lite: config and rule files). `ui-audit` reads a reference diff; `design` cites reference research
  and pattern ids.

## 0.1.4

- ux-audit walkthrough: two method lines. Trace every write of a button or chip on a surface judged from code, and
  show the same facts (amount, dose, time, who) for the same item on every surface.

## 0.1.3

- Core: `checkSync` names a task listed under Over budget today that has no `walkOver`. Before, such a line passed
  as the task's one place, so nothing failed once the task came within budget.
- Core: `unreadWalks(files, { idPattern })` names each `walk(` / `walkOver(` call whose id or budget is not a
  literal, which `findWalks` cannot read and so used to skip without a word. A literal id outside `idPattern`
  (a counter self-test such as `walk('self', 99, …)`) is not a task and is left alone.
- Core: `measurePage` reads two optional knobs for comparing with a project's earlier probe:
  `window.__UX_UI_KIT_TARGETS__` replaces the control selector and `window.__UX_UI_KIT_LABELS__ = false` turns
  off measuring a hidden form control by its label. Unset, nothing changes.

## 0.1.2

- Core: `measurePage` now measures menu items and other ARIA controls (`[role=menuitem]`, `menuitemcheckbox`,
  `menuitemradio`, `option`, `checkbox`, `radio`) and `textarea`. Before, a screen with an open menu whose items are
  `div role=menuitem` had no target at all and `summarize` marked it a load error (found on the first project's cycle menu).
- Core: a form control that is visually hidden (a box of 1 px or less, as in a styled switch or checkbox) is
  measured by its largest visible `<label>`, and the target carries `via: 'label'`. Before, such a switch dropped
  out of the touch-target check (the first project's settings and employee switches).

## 0.1.1

- Skills: one severity rule in `ux-audit`, `ui-audit` and `design`. A kit P1 (a wrong write, a person left
  believing something false, and for `ui-audit` unreadable or untappable) is a floor that a rule file never
  grades lower; otherwise the rule file may raise a level and name its tasks and personas. Rule templates say
  the same, and a test checks each skill states it.
- Skills: `ux-audit` walkthrough gives every form an unreadable-value mistake and a where-does-it-apply check
  (fix after the first parity run); `design` gains the copy and glossary step, entering-values and
  keyboard rules; `ui-audit` reads the spec and audits a canvas board before code and takes `commands.contrast`;
  `ux-init` remedies say it ships in round 3.
- `ux-gate`: `--persona-prefix` and `--task-prefix` check that the personas field holds an id of each kind;
  the exit codes (0, 1, 2) are documented.
- Core: `checkPairs` reports an unknown `kind` instead of passing; `findWalks` keeps the `idPattern` flags;
  `parseTasks` returns `duplicates` and `checkSync` reports them; `compareBaselineDetailed` returns a `kind`
  (`over`, `new`, `stale`) per problem, with `compareBaseline` unchanged; `summarize` marks a run that did not
  load (`status`, `loadError` or no controls) and counts `loadErrors`; `ux-budgets` exits 2 on an unreadable
  file; `walk` patches a subclass of an already patched prototype.
- Package: the root export re-exports every module except `walk`; `./package.json` is exported; `walk` types no
  longer import `playwright-core`; `config.d.ts` types the fields the skills read.
- Docs: the adapter READMEs say what the first Electron project actually uses (walk, sync, tasks, ratchet, contrast) and mark the
  measure piece unverified; the budgets command and tasks path examples are corrected; the README lists what is
  inside and notes that the private repo needs GitHub access for both install routes.
- Parity notes (kept in a private notes repo) state that the measure rows compare the first project's own script, and that clean run 2 followed
  a fix written from the same screens.

## 0.1.0

- Repo skeleton, plugin manifests and the dependency-free core: `tasks`, `sync`, `walk`, `ratchet`
  (Tailwind packs), `contrast`, `config` and `measure`, plus the `ux-budgets` bin.
- Skills `ux-audit`, `ui-audit`, `design` and `ux-gate`, with rule-file templates and the PR-body checker.
- Electron and web Playwright adapter notes.
- Parity run on the first Electron project: deterministic checks equal, golden 4/4 on the second clean run, seeded 3/3.
