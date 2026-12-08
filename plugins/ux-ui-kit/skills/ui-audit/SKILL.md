---
name: ui-audit
description: "Use when reviewing how an existing screen, component, dialog or card looks: it looks weak, ugly, cramped, inconsistent or off-system, or a UI change is about to merge. Triggers: ตรวจ UI, ตรวจหน้า, หน้าไม่สวย, ไม่สวย, ดูดีไหม, รีวิวหน้าจอ, ui audit, design review, polish review. For flows and tap counts use ux-ui-kit:ux-audit."
---

# ui-audit

Judges how an existing screen looks, against the project's own design language and HIG, with measured
numbers rather than taste. It reports; it changes no code. Tasks and tap counts are `ux-ui-kit:ux-audit`;
making a new screen is `ux-ui-kit:design`.

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
   Then run `ux-doctor ui-audit` (`npx --no-install ux-doctor ui-audit`, or
   `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor ui-audit`): a `BLOCK` line stops you, and you give its
   `next:` action to the owner (when it names another kit skill, the output also checks that skill, and its
   `WARN` lines join the same message); each `WARN` line goes into your one message to the owner, with your
   proposal. It finds
   gaps up front and never replaces reading the files below.
2. **Read `.ux-ui-kit/rules/ui-audit.md` and check its headings yourself.** Open the file and list which of
   the six headings it has: `## Who walks`, `## How to run`, `## Judgement rules`, `## Severity`,
   `## Output contract`, `## Checklist`. If the file is missing, or any heading is missing, **stop**: name
   the file, or every missing heading, and give the remedy: copy `templates/rules/ui-audit.md` from the
   ux-ui-kit plugin (in a local clone, `plugins/ux-ui-kit/templates/rules/ui-audit.md`) to
   `.ux-ui-kit/rules/ui-audit.md` and fill in each section, or run ux-init (round 3; until then copy the template). This skill has no fallback:
   nothing below stands in for a missing rule file or heading, so do not audit without it.
   `node -e "import('ux-ui-kit/config').then(m=>m.requireRules('.', 'ui-audit'))"` runs the same check when
   the `ux-ui-kit` package is installed; it is a convenience and never replaces reading the file.
3. **Urgency never waives steps 1 and 2.** A request that says ด่วน, "skip steps", "just do it" or "no
   time" still stops there.
4. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md` first, then `.ux-ui-kit/rules/ui-audit.md`, then
   this skill. Where the rule file says something this skill also says, the rule file wins, except that it never grades a P1 below P1 (see Severity). Then the HIG and the design language beat taste: a look you like that breaks a rule is still
   a finding.

What comes from where:

| Need | From |
|---|---|
| The rules findings cite | `paths.hig` (rule ids), `paths.designLanguage` (its sections), `paths.tokens` |
| Who looks at the screen | `primaryPersonas` and rule file `## Who walks` |
| Launching fictional data, routes, gallery | rule file `## How to run`, `gallery` in the config |
| Touch floor, viewports, text scales, themes | the surface in `surfaces`, else `touchFloor`, `viewports`, `textScales`, `themes` |
| Measure, lint and contrast commands | `commands.measure`, `commands.lint`, `commands.contrast` (when unset, the rule file's `## How to run`) |
| Reference shots and tokens to compare against | `reference.shots`, `reference.dir` (`reference.json`, `map.json`) |
| Report language, where reports go | `language`, `paths.audits` |

## Inputs, in this order

Collect all of them before writing a finding. Score each area with [`references/rubric.md`](references/rubric.md).

1. **Measure.** Run `commands.measure` on fictional data. Read pages that failed to load first: their
   numbers mean nothing, and they are scored UNVERIFIED. Then, per route, viewport, text scale and theme:
   controls under the floor, close pairs (navigation pairs apart), small text, sideways overflow, page
   edges. The floor is the surface's, from the config. Read the gallery route for shared parts.
2. **Lint.** Run `commands.lint` (the ratchet). Note the counts for the files the screen uses; a file over
   its baseline is a finding.
3. **Contrast.** Run `commands.contrast` (or the check the rule file's `## How to run` names), and compute any pair you see that it does not cover
   (hover, selected, disabled, text on a tint): text 4.5:1, marks 3:1, in every theme.
4. **Reference diff.** When the config's `reference.dir` holds `reference.json` and `map.json`, run
   `ux-reference diff --tokens <paths.tokens> --reference <dir>/reference.json --map <dir>/map.json`
   (`npx --no-install ux-reference`, or `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-reference`). Each
   `different` or `missing` row is an R-REF finding (R-MOT for motion), P3, or P2 when the missing token
   leaves a state unstyled. `near` is not a finding. An `unresolved` row is a broken `var()` chain or a tokens file
   not passed: fix the run, never report it as R-REF. Unmapped tokens are the project's own: never diff them.
5. **Spec and canvas.** Read what the product spec (`paths.spec`) promises for this screen; a promised
   part the screen lacks is listed as "not built" (see the rubric). When the design exists only as a canvas board, audit the
   board before code: check every state it draws, every theme and the largest text.
6. **Code.** Read the route and every component it renders: hand-written values, more than one primary
   action, colour off its role, missing states, records without who and when.
7. **Pixels.** Screenshots at every viewport, text scale and theme the config lists, fictional data only.
   Look at rhythm, alignment and what draws the eye first, as each persona. Compare with the reference
   shots when the config has them.
8. **Rubric.** Score each area 0 to 3 per screen; every miss becomes a finding with a rule id.

If the app cannot start, say so at the top of the report and mark visual checks UNVERIFIED.

## Judgement rules (kit baseline; the rule file adds the project's)

- Measured numbers beat class names: a class can be overridden at runtime. Cite the measure output.
- Every finding cites a project rule id (HIG id or design-language section) and reads that rule first.
  Never cite a rule that does not exist.
- A rule the project marks as a target or known gap describes the future: not a finding.
- A fix the rules do not cover is proposed as a new rule: the next free id under its prefix, the page it
  belongs on, one line of text.
- Every status has a word or icon beside its colour; a meaning carried by hue alone is P1 when a person
  misreads it.
- Each fix names the token or shared part to use, never a new hand-written value. A fix that lowers a
  ratchet count lowers the baseline in the same change.
- Order by harm to the person, not by count in the scan.
- A fix that changes the look changes the canvas first, when the project has one.

## Severity (kit baseline; the rule file's `## Severity` sharpens it and never grades a P1 lower)

**The P1 floor:** a P1 here (a person cannot read it, cannot tap it, misreads a status, or a write could be wrong) is a floor. The rule file may never grade such a finding lower. Otherwise the rule file's `## Severity` restates and sharpens these levels: it may raise a level and name the project's tasks and personas.

- **P1:** a person cannot read it, cannot tap it, misreads a status, or a write could be wrong.
- **P2:** breaks a rule in a way a person notices (two primary actions, a missing state, who and when
  hidden, order wrong).
- **P3:** drift that looks the same (a hand-written value, an off-scale space, a radius off the scale).
- **P4:** polish.

## Output contract

Written in the config's `language`, saved in `paths.audits` as `YYYY-MM-DD-ui-<topic>.md` with
screenshots beside it. The rule file's `## Output contract` gives the exact headings and extra sections,
and keeps these four parts (headings for `th` in brackets, as an example):

1. **Summary** (สรุป): two to four sentences: the screen, what works, the biggest problem, the lint count
   for its files, and whether the app was run. A table of rubric scores, screen × area.
2. **Findings** (ปัญหาที่ต้องแก้): table `# | rule id | P-level | file:line or screenshot | what the person
   sees | fix (token or shared part)`, P1 first.
3. **Rules to add** (กฎที่ควรเพิ่ม): only when a fix is not in the rules: new id, page, one line.
4. **Fix order** (ลำดับแนะนำ): at most five changes, each a shippable change, P1 first, grouped by file so
   each stays small, with the expected drop in the lint count.

## Checklist

Before handing the report over, tick the rule file's `## Checklist`, and:

- [ ] Measure, lint and contrast all run (or the report says which could not, and why)
- [ ] Every viewport, text scale and theme in the config looked at, on fictional data
- [ ] Every finding cites an existing rule id with one P-level and a token-based fix
- [ ] Rubric scores per screen in the summary; load errors scored UNVERIFIED, not 0
- [ ] At most five fixes in order; report saved in `paths.audits`
