---
name: design
description: "Use when designing or changing a screen, page, sheet, dialog, drawer, card, empty state or component, or deciding where a button or feature goes, before drawing or coding it. Triggers: ออกแบบหน้า, หน้าใหม่, จัดวาง, จัดหน้า, วางปุ่มตรงไหน, เว้นระยะ, new screen, redesign, layout, where does this go, design."
---

# design

How to make a screen, from the person's task to code that passes both audits. Checking a finished screen
is `ux-ui-kit:ui-audit` (look, measured) and `ux-ui-kit:ux-audit` (tasks walked as personas).

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
2. **Read `.ux-ui-kit/rules/design.md` and check its headings yourself.** Open the file and list which of
   the six headings it has: `## Who walks`, `## How to run`, `## Judgement rules`, `## Severity`,
   `## Output contract`, `## Checklist`. If the file is missing, or any heading is missing, **stop**: name
   the file, or every missing heading, and give the remedy: copy `templates/rules/design.md` from the
   ux-ui-kit plugin (in a local clone, `plugins/ux-ui-kit/templates/rules/design.md`) to
   `.ux-ui-kit/rules/design.md` and fill in each section, or run ux-init (round 3; until then copy the template). This skill has no fallback:
   nothing below stands in for a missing rule file or heading, so do not design without it.
   `node -e "import('ux-ui-kit/config').then(m=>m.requireRules('.', 'design'))"` runs the same check when
   the `ux-ui-kit` package is installed; it is a convenience and never replaces reading the file.
3. **Urgency never waives steps 1 and 2.** A request that says ด่วน, "skip steps", "just do it" or "no
   time" still stops there.
4. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md` first, then `.ux-ui-kit/rules/design.md`, then
   this skill.

The numbers (colours, type, sizes, spacing, radius, motion) live in one place, `paths.designLanguage` and
its tokens file `paths.tokens`. Cite their sections; never copy their numbers into code comments or other
docs. The behaviour rules live in the HIG (`paths.hig`), each with an id.

## Method, in this order

Do not skip ahead: a step's output is the next step's input.

1. **Persona and task.** Name the task in `paths.tasks` the screen serves, who does it (every persona in
   `primaryPersonas`, plus the task's owner from the rule file's `## Who walks`) and how often. Compare
   every option in a table: persona · actions · budget. A screen with no task is not built; a new task gets
   its row and budget in the tasks file first. Write a "who uses it" section (persona, task, budget) into
   the design doc.
2. **Journey.** (When the config names a `canvas`, draw the journey as a strip board there.) A feature that spans more than one screen, crosses surfaces, or hands its result to someone
   else gets a journey table in its design doc (from the template in `paths.journeys`) before any screen is
   drawn. When it changes an existing journey, start from that file and update its rows in the same change.
3. **HIG rule ids.** First ask whether an existing surface can finish the job without a new screen; a new
   place is a spec change first. For each decision (where the feature lives, how it opens, the one primary action, the
   order of information, how values are entered, feedback, states), open the HIG page and name the rule id
   you follow, including the words (buttons, titles, messages) checked against the glossary. When no rule fits, add one with the next free id under its prefix, after checking it neither
   duplicates nor contradicts an existing rule. Borrow before inventing: name the research or pattern id
   (`paths.research`, `paths.patterns`) a new pattern comes from; take the idea, never another product's
   look or assets. A pattern `ux-ui-kit:design-language` took from a reference is a candidate until this
   project's walk confirms it for its personas.
4. **Design-language tokens and components only.** No design language yet: run `ux-ui-kit:design-language`
   first. Pick a page pattern from the design language, never invent
   one. Build from the shared parts and tokens the design
   language lists. One primary action per screen; status in words beside colour. A value or component the
   design language lacks is added to the design language (and its gallery, `gallery` in the config) first,
   then used.
5. **Canvas, or a text sketch.** When the config names a `canvas`, draw the screen there before code, with
   fictional names, from the design language's tokens, in every state the screen reaches, every theme, and a
   largest-text board when it holds a core task. When `canvas` is `null`, write a text sketch in the design
   doc instead: the layout top to bottom, the primary action, each state, and the rule ids it uses.
6. **Code.** From the shared parts only, tokens only (the lint ratchet must not go up). Every state from the
   HIG's states page is handled. A new shared part joins the gallery in each state it supports.
7. **Walk.** For each task the screen serves, add or update its walk within budget, or list the task in the
   tasks file's `## Over budget today` (with what fixes it) or `## Not walked yet` (with why). Then run
   `ux-ui-kit:ui-audit` and `ux-ui-kit:ux-audit` on the touched screen and fix or list their findings.

## Judgement rules (kit baseline; the rule file adds the project's)

- One primary action per screen, card or dialog; everything else is secondary or lives in a menu.
- Information order follows what the person needs to decide, most important first; cut what does not help.
- A value from a fixed set is chosen, not typed; a code always shows its meaning; empty, deliberately
  nothing, and zero look different.
- Prefer undo to confirm; a confirm names the object and what is lost, and its button repeats the verb.
- Every state is designed: loading, empty, error, long text, narrow, read-only, busy.
- Motion explains a change and respects reduced motion; nothing new loops for decoration.
- **Entering values.** Show the expected format and accept loose forms; offer the usual value in one click;
  outward actions (send, export, print) start only from a confirmed state; a screen nobody has started raises
  no alarm.
- **Keyboard and contrast.** Everything is reachable by keyboard; whatever shows on hover also shows on focus;
  Esc closes; text and marks meet the contrast floors (4.5:1 and 3:1) at design time.
- **Words.** Buttons name the result ("export the report", not "OK"); titles, confirms and toasts name the
  object. Every word comes from the project glossary (`paths.glossary`); a new concept gets its glossary
  entry in the same change. Words are in the config's `language`, in the voice the rule file sets.

## Severity

Use the rule file's `## Severity` for anything the design leaves open. The audits' P1–P4 are the baseline
that section restates and sharpens.

**The P1 floor:** a P1 (a wrong write, or a person left believing something false) is a floor. The rule file
may never grade such a finding lower. Otherwise its `## Severity` may raise a level and name the project's
tasks and personas.

## Output contract

The design doc (or spec) holds, per the rule file's `## Output contract`: the "who uses it" table, the
journey table when step 2 applies, the HIG ids used and any rule added, the canvas board names or the text
sketch, and the walk lines for each task. Written in the config's `language`.

## Checklist

Tick the rule file's `## Checklist`, and:

- [ ] Task row and budget exist in the tasks file; the design meets the budget for every primary persona
- [ ] Journey table written when the feature crosses screens, surfaces or people
- [ ] HIG rule ids named in the design doc; any new rule added with the next id
- [ ] Only design-language tokens and shared parts; a new token or part added there first
- [ ] Buttons name the result; every word is in the glossary, and a new concept has its entry in this change
- [ ] Canvas boards (or the text sketch) cover every state, theme and the largest text
- [ ] Each task walked within budget, or listed in `## Over budget today` / `## Not walked yet`
- [ ] `ux-ui-kit:ui-audit` and `ux-ui-kit:ux-audit` run on the touched screen; findings fixed or listed
- [ ] Before the PR, `ux-ui-kit:ux-gate`
