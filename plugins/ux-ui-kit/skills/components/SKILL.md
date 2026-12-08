---
name: components
description: "Use when a design language exists but its shared parts are not planned, drawn or coded yet, before the first screen; when screens keep needing parts the design language does not list; when deciding whether to use a UI library part directly or wrap it; or when the project has no gallery. Triggers: วาด components, ทำ component, ชิ้นส่วนร่วม, shared parts, component inventory, gallery, ทำ gallery, หุ้ม component, wrap library component."
---

# components

Plans and builds the shared parts screens are made from, once, before `ux-ui-kit:design` draws the first
screen. `ux-ui-kit:design-language` says what the parts look like; this skill decides which parts exist, how
each maps to the UI library, and puts every one on the canvas and in the gallery in every state.

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
   Then run `ux-doctor components` (`npx --no-install ux-doctor components`, or
   `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor components`): a `BLOCK` line stops you, and you give its
   `next:` action to the owner (when it names another kit skill, the output also checks that skill, and its
   `WARN` lines join the same message); each `WARN` line goes into your one message to the owner, with your
   proposal. It finds
   gaps up front and never replaces reading the files below.
2. **Read `.ux-ui-kit/rules/design.md` and check its headings yourself** (`## Who walks`, `## How to run`,
   `## Judgement rules`, `## Severity`, `## Output contract`, `## Checklist`). Missing file or heading: stop,
   name it, and point at `templates/rules/design.md` or run ux-init. A section that still holds only the
   template's text is empty: name it in the first lines of your report, since it gives no project rules.
   `node -e "import('ux-ui-kit/config').then(m=>m.requireRules('.', 'design'))"` is a convenience and never
   replaces reading the file.
3. **Read the design language** (`paths.designLanguage`). None yet: stop and run `ux-ui-kit:design-language`
   first.
4. **Urgency never waives steps 1 to 3.** ด่วน, "skip steps" or "just do it" still stop there.
5. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md`, then the rule file, then the project's HIG, then
   this skill.

## Config this skill reads and writes

| Key | Meaning | When missing |
|---|---|---|
| `uiLibrary` | the UI library and major version, e.g. `"@nuxt/ui@4"`, `"shadcn/ui"`, `"@mui/material@6"`, or `"none"` | ask (step 0), proposing it from the project's dependencies |
| `paths.components` | the folder shared parts live in | ask (step 0), proposing the stack's usual folder |
| `componentPrefix` | the prefix wrap and build parts carry, e.g. `App` | ask (step 0), proposing one |
| `gallery` | the gallery route | step 6 builds it and sets the key |
| `canvas` | where boards are drawn, or `null` | `null`: each part gets a text sketch in the design language |
| `themes`, `textScales` | every theme and the largest text scale to draw | `["light"]`, `[1]` |

## Method, in this order

Before steps 2, 4, 6 and 7, read the `uiLibrary` entry in
[`references/ui-libraries.md`](references/ui-libraries.md): where that library keeps its theme, sizes, parts
and gallery. A library it does not list: read the library's current theming docs first and answer the same
five questions in the report.

0. **Ask once.** When any of `uiLibrary`, `paths.components` or `componentPrefix` is missing, or the design
   language names no breakpoint between two surfaces, ask for all of them in one message, each with your
   proposal, and wait. Write the answers to the config before step 1.
1. **Inventory.** Scope is the tasks the owner names, else every task in `paths.tasks`. For each task, take its
   screens from their canvas boards or text sketches; when a task has none yet, list the screens it needs from
   the design language's page patterns and write that list at the top of the inventory. List each part that
   appears in **two or more** places; library atoms (button, input, select) count, usually as use as is. A
   part of the shell or layout (sidebar, top bar, bottom bar, page
   header) appears on every screen, so it is always listed. A part used on one screen stays inside it. A
   reference pattern still marked "to be confirmed" is not a part yet: list it under `Candidates` and wait
   for `ux-ui-kit:design` (owner decision) before adding a row. A shell left without a part on some surface
   (no mobile navigation yet) is named in the report as an open owner question.
2. **Map to the UI library.** For each part choose exactly one, with a one-line reason:
   - **use as is**: the library part, themed through the library's theme config, no wrapper;
   - **wrap**: one library part inside a project part that adds behaviour or words (a confirm dialog that
     names the object and repeats the verb);
   - **build**: the library has no such part, or the part combines several library parts; the reason names
     the library parts it uses.
   Prefer use as is, then wrap, then build. With `uiLibrary` `"none"` every part is build. Wrap and build
   parts carry `componentPrefix`.
3. **Design language table.** Write a `Components` section in `paths.designLanguage`, one row per part:
   `name | job | library (use as is / wrap / build) | reason | states | board | code`. States are those of
   hover, focus, active, disabled, loading, error, empty, long text, narrow the part reaches; the rest are
   listed as `n/a: <why>` in the same cell (a badge that takes no input: `n/a: not interactive` for hover,
   focus, active, disabled). `board` and `code` hold the board name and file, or `not built`.
4. **Theme.** Map the design language's tokens into the library's theme config (create it when missing), so
   use as is parts carry the project's colours, radius and sizes. A theme in `themes` the design language
   has no values for, or a state the design language gives no colour (a status, a border, a focus ring), is
   not invented: list it as missing and send it to `ux-ui-kit:design-language`. Until it is filled, the
   library's own default stays for that role, and the report names each role left on a library default.
5. **Canvas.** Draw each part on the canvas in every state of its row, every theme, the largest text scale
   and each surface's touch floor (a control is at least that tall on that surface),
   from the design language's tokens. With `canvas` `null`, write one text sketch per part instead: its
   anatomy top to bottom, the token per element, and one line per state; themes differ only by token, so
   name the tokens rather than repeat the sketch.
6. **Gallery.** When `gallery` is `null`, build one route in the project's stack that renders every shared
   part in every state on fictional data, and set `gallery`. Show each state at rest through the part's props
   (`loading`, `disabled`, `error`, an `open` dialog), so one screenshot shows it; hover and focus are reached
   by the audit's pointer and keyboard. Use as is parts appear too, so the theme is checked. When the app
   cannot start (no app entry, no library setup), still write the route and set `gallery`, and say in the
   report's first lines that it has never rendered; setting the app up is not this skill's job.
7. **Code.** Write wrap and build parts in `paths.components`, sized to each surface's touch floor, from tokens only: no hand-written colour, size
   or spacing (the lint ratchet, `commands.lint`, must not go up when the project has one). A surface's touch
   floor is a config value, not a hand-written size. Each surface applies from the breakpoint the design
   language names for it; when it names none, take the width between the surfaces' viewports in the config
   and ask the owner in step 0. Fill each row's
   `code` cell. A part not coded yet stays in the table as `not built`; it is never removed to look done.
8. **Check.** Run `ux-ui-kit:ui-audit` on the gallery route: touch floor per surface, contrast in every
   theme, every state present. A check it cannot run is marked UNVERIFIED there. Fix or list each finding.

## Later changes

A screen that needs a part the table lacks comes back here: add the row, map it, draw it, add it to the
gallery, then use it. A change to a part's size, radius or spacing is made on its board and in its code in
the same change.

## Report

In the config's `language`. First line: how many parts the project now has (use as is / wrap / build) and
the one next action (usually `ux-ui-kit:design` on the first screen). Then: empty rule-file sections; each
wrap and build with its reason; parts still `not built`; candidates waiting; missing themes; config keys
written; whether the gallery ran.

## Checklist

- [ ] Config, `.ux-ui-kit/rules/design.md` and the design language read; empty sections named
- [ ] `uiLibrary`, `paths.components` and `componentPrefix` asked in one message and written to the config
- [ ] Every part used in two or more places, and every shell part, is in the `Components` table
- [ ] Each part mapped to use as is, wrap or build, with a one-line reason
- [ ] Library theme config carries the design language's tokens; missing themes listed, not invented
- [ ] Each part has a board (or text sketch) in every state of its row, every theme, largest text
- [ ] `gallery` set; each coded part shows every state there; uncoded parts marked `not built`
- [ ] `ux-ui-kit:ui-audit` run on the gallery; findings fixed or listed
