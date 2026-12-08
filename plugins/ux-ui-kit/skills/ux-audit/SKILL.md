---
name: ux-audit
description: "Use when judging whether a product is easy to use: a flow, a task, a form, an import, an error, undo, a message or card, setup or sharing; when someone says it is hard to use, slow, confusing, or that users get stuck or cannot find something; or before shipping a new flow. Triggers: ใช้งานยาก, งง, ช้า, หาไม่เจอ, ขั้นตอนเยอะ, UX, flow, ux audit, usability. For look, tokens and components use ux-ui-kit:ui-audit."
---

# ux-audit

Judges whether people can finish their real tasks, by **walking them** as the project's personas
against action budgets. It reports; it changes no code. How a screen looks is `ux-ui-kit:ui-audit`;
designing a new one is `ux-ui-kit:design`.

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
   Then run `ux-doctor ux-audit` (`npx --no-install ux-doctor ux-audit`, or
   `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor ux-audit`): a `BLOCK` line stops you, and you give its
   `next:` action to the owner (when it names another kit skill, the output also checks that skill, and its
   `WARN` lines join the same message); each `WARN` line goes into your one message to the owner, with your
   proposal. It finds
   gaps up front and never replaces reading the files below.
2. **Read `.ux-ui-kit/rules/ux-audit.md` and check its headings yourself.** Open the file and list which of
   the six headings it has: `## Who walks`, `## How to run`, `## Judgement rules`, `## Severity`,
   `## Output contract`, `## Checklist`. If the file is missing, or any heading is missing, **stop**: name
   the file, or every missing heading, and give the remedy: copy `templates/rules/ux-audit.md` from the
   ux-ui-kit plugin (in a local clone, `plugins/ux-ui-kit/templates/rules/ux-audit.md`) to
   `.ux-ui-kit/rules/ux-audit.md` and fill in each section, or run ux-init (round 3; until then copy the template). This skill has no fallback:
   nothing below stands in for a missing rule file or heading, so do not audit without it.
   `node -e "import('ux-ui-kit/config').then(m=>m.requireRules('.', 'ux-audit'))"` runs the same check when
   the `ux-ui-kit` package is installed; it is a convenience and never replaces reading the file.
3. **Urgency never waives steps 1 and 2.** A request that says ด่วน, "skip steps", "just do it" or "no
   time" still stops there.
4. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md` first, then `.ux-ui-kit/rules/ux-audit.md`, then
   this skill. Where the rule file says something this skill also says, the rule file wins, except that it never grades a P1 below P1 (see Severity).

What comes from where:

| Need | From |
|---|---|
| Personas, which ones walk every task, who owns each task | `paths.personas`, `primaryPersonas` in the config, rule file `## Who walks` |
| Tasks, budgets, frequency order | `paths.tasks` (budget table, `## Over budget today`, `## Not walked yet`) |
| How to launch fictional data, walk commands, viewports, text sizes | rule file `## How to run`, `commands`, `surfaces` / `viewports` / `textScales` in the config |
| Journeys | `paths.journeys` |
| Patterns with evidence ids, research ids, baseline walk | `paths.patterns`, `paths.research`, `paths.baseline` |
| HIG rule ids, glossary | `paths.hig`, `paths.glossary` |
| Report language, where reports go | `language`, `paths.audits` |

## Method

Read [`references/walkthrough.md`](references/walkthrough.md) before the first walk: the five questions,
how to count actions, the mistake to try and how to walk a journey.

1. **Pick who walks.** Every task is walked as each persona in `primaryPersonas`, plus the persona who
   owns that task (rule file `## Who walks`). Read the personas file for what each one can and cannot do
   (device, eyesight, input, time, what they already know); answer every question as that person.
2. **Order the tasks** by the frequency order in the rule file (most frequent first). Audit the tasks in
   scope; when the request names a screen, take every task that passes through it.
3. **Run the tasks for real, on fictional data only** (rule file `## How to run`). Never on a real
   user's data, never sending anything to real people.
   - Where a task has an adapter walk, take its count from the budgets command (`commands.budgets`, or
     `npx ux-budgets <runs file>`), and check the tasks file's `## Over budget today` agrees.
   - A task with no walk: count by hand, and propose a walk (`walk` if it fits, `walkOver` plus an
     `## Over budget today` line if not). A task with a budget sits in exactly one place: a walk, Over
     budget, or Not walked.
   - A surface whose method is reading a reply catalog (config `surfaces`): count messages and taps from
     the catalog.
   - **Read the walk scripts** step by step against their screenshots. What a script works around (typing
     a value a person would choose, pressing a button twice, waiting for something a person cannot see,
     reaching a control by a selector no label shows) is usually a finding.
   - **Constrained walk:** repeat at the largest text scale and the smallest viewport the config lists, as
     the most constrained primary persona. Anything that wraps badly, overlaps, hides below the fold, or
     needs a control that persona cannot use is a finding.
   - **Heavy-data walk:** repeat on the biggest realistic dataset the rule file's `## How to run` names
     (many records, long names, a long history). A list that pushes its commands off screen, a slow
     render, or a step that only works with little data is a finding.
   - **Slow-device walk:** repeat on the slowest device or network profile the rule file names, and time
     every task whose budget is in seconds rather than actions. A blank or spinner-only wait, or a time
     over budget, is a finding.
   - Record each action and take a screenshot at each decision point.
   - A task that cannot be run is walked through the code or the design board and marked **UNVERIFIED**.
4. **Walk the journey** when a file in `paths.journeys` covers the task: from the trigger to the visible
   end, across every surface, then each receiver's row. Count each person apart; check failure branches
   and known gaps; update the journey rows when the code changed.
5. **Ask the five questions** at every step, as the persona walking it.
6. **Count against the budget, then try one mistake per task** and count the actions to recover.
   Count from a signed-in shell; sign-in and the other screens under the tasks file's
   `## Infrastructure screens` count once, against the first task of a session.
7. **Check each pattern** in `paths.patterns` and each HIG page where it applies; check every user-facing
   word against `paths.glossary` when the project has one.
8. **Save the report** in `paths.audits` as `YYYY-MM-DD-ux-<topic>.md`, screenshots beside it, fictional
   data only. When an earlier report covers the same tasks, add a comparison with it.

## Output contract

Five sections, in this order, written in the config's `language`. The rule file's `## Output contract`
gives the exact headings, columns and sort order, and keeps these five parts (headings for `th` in
brackets, as an example):

1. **Summary** (สรุป): the one task that hurts most and why; whether tasks were run or UNVERIFIED.
2. **Task table** (ตารางงาน): one row per task: `ID | persona | finished? (yes / stuck / not built) |
   actions used / budget | actions to recover from the mistake | main problem`.
3. **Where users get stuck** (จุดที่ผู้ใช้ติด): sorted by P-level, then by task frequency. Each item:
   `[P-level][task id][pattern id][HIG id][persona id] step n: what the person sees or does, why it
   fails (which walkthrough question), the fix as a concrete interaction (where, which control, the exact
   words in the project's language)`.
4. **Copy fixes** (ข้อความที่ควรเปลี่ยน): table `now | should be | pattern id` for every wording fix.
5. **Ordered changes** (ลำดับแนะนำ): at most five, each shippable alone, most time saved for the primary
   personas first.

## Judgement rules (kit baseline; the rule file adds the project's)

- A task that cannot be finished is the top finding, whatever else is polished.
- A task one primary persona finishes but another cannot (it needs typing, a hidden gesture, hover, a
  shortcut, colour alone, or it breaks at the largest text) does not pass.
- Correct data beats speed: a faster path that can record something that did not happen is a blocker.
- Prefer removing a step to explaining it. Prefer undo to confirm, unless the action cannot be undone.
- A result that leaves the product (a message, a file, a printout) is judged as its receiver reads it,
  without the product.
- Every fix gives the exact words, never "improve the wording".
- Cite pattern ids with a `ux ` prefix (`ux A1`) and HIG ids bare (`Xy2`), so the two never collide.
- When something is wrong and no pattern covers it, add `[NEW-PATTERN]` with the proposed text.

## Severity (kit baseline; the rule file's `## Severity` sharpens it and never grades a P1 lower)

**The P1 floor:** a P1 here (a wrong write, or a person left believing something false) is a floor. The rule file may never grade such a finding lower. Otherwise the rule file's `## Severity` restates and sharpens these levels: it may raise a level and name the project's tasks and personas.

- **P1:** a wrong write, or a person left believing something false.
- **P2:** a block, or a silent wrong default, in a daily task of a primary persona.
- **P3:** over budget, or confusing, anywhere else.
- **P4:** polish.

Findings not fixed go to the project's follow-up list at the same level, citing the report file.

## Checklist

Before handing the report over, tick the rule file's `## Checklist`, and:

- [ ] Every task in scope walked as every primary persona and its owner, or marked UNVERIFIED with why
- [ ] Counts from the adapter walk where one exists, and the tasks file's sections agree with them
- [ ] Walk scripts read against their screenshots; their workarounds checked as findings
- [ ] Constrained, heavy-data and slow-device walks done (time-budget tasks timed), or marked UNVERIFIED
- [ ] One mistake tried per task, with its recovery count
- [ ] Each journey that covers a task walked end to end, receivers included
- [ ] Every finding has one P-level, a task id, a persona id and a concrete fix with exact words
- [ ] At most five ordered changes; report saved in `paths.audits`; fictional data only
