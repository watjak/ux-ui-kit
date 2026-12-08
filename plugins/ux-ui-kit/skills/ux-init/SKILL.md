---
name: ux-init
description: "Use when a project has no .ux-ui-kit/config.json, when a kit skill says to run ux-init, or when starting to use ux-ui-kit in a project. Writes the config and the three rule files from the project's own facts. Triggers: ตั้งค่า kit, เริ่มใช้ ux-ui-kit, ติดตั้ง ux kit, ux-init, setup ux kit, no config."
---

# ux-init (lite)

Sets a project up for the kit: `.ux-ui-kit/config.json` and the rule files `ux-audit`, `ui-audit` and
`design` require. It stops there. Personas, tasks and budgets, journeys, the HIG and the design language are
other steps (`ux-ui-kit:design-language` for the last).

**Precedence:** the project's `AGENTS.md` / `CLAUDE.md` first, then this skill.

## Before anything else

- If `.ux-ui-kit/config.json` already exists, report what is present (config keys, which rule files exist,
  which headings they lack) and stop. This skill never overwrites a file.
- Work only in the project the person named; never write outside it.

## Method, in this order

1. **Read the project.** Collect facts before asking anything:
   - `package.json`: framework, test runner (`@playwright/test`, vitest, `playwright-core`), scripts that
     measure, lint, test or run e2e;
   - where tokens live (global CSS with `:root` custom properties or a Tailwind v4 `@theme` block);
   - existing docs: personas, tasks, journeys, HIG, glossary, design language, research, audits;
   - `AGENTS.md` / `CLAUDE.md`: language, product words, rules about screens;
   - a gallery route, a canvas, light and dark themes.
2. **Ask at most three questions**, only what step 1 could not answer, each with your proposal:
   1. the report language (propose the one the project's docs use);
   2. the surfaces: platform, touch floor and viewports (propose from the stack: mobile web 44 and
      360×800; desktop 32 and 1366×768);
   3. the primary personas, when no personas file exists (propose "none yet", which leaves persona-based
      severity to the rule files).
3. **Write `.ux-ui-kit/config.json`** with `name`, `language`, `surfaces` (or `platform`, `adapter`,
   `touchFloor`, `viewports`), `textScales`, `themes`, `commands` and `paths`. Every path points at a file or
   folder that exists; a path that does not exist yet is left out, so the skill that needs it names what is
   missing. `canvas` and `gallery` are `null` unless found (`ux-ui-kit:components` builds the gallery and
   sets it). Add `uiLibrary` (name and major version, e.g. `"@nuxt/ui@4"` or `"shadcn/ui"`), `paths.components` and
   `componentPrefix` when the project already has them. Add `idPrefixes` when the docs already use ids.
4. **Write the three rule files** `.ux-ui-kit/rules/ux-audit.md`, `ui-audit.md` and `design.md`, each
   copied from the plugin's `templates/rules/` (this skill's folder `../../templates/rules/`). Keep all six
   headings in order: `## Who walks`, `## How to run`, `## Judgement rules`, `## Severity`,
   `## Output contract`, `## Checklist`. Replace each comment with lines drawn from step 1. A line with no
   source in the project ends with `(assumed)`, so the owner sees what to check. A kit P1 is never graded
   lower in `## Severity`.
5. **Infrastructure screens.** When `paths.tasks` exists and has no `## Infrastructure screens` section,
   propose one in the report: sign-in, the shell, not found, no permission, session expired, each line
   ending `(assumed)`. These screens need no task of their own and count against the budget of every task
   that passes through them. Add the section only after the owner agrees; never rewrite the rest of the file.
6. **Update `.gitignore`**: add `.ux-ui-kit/runs/`, `.ux-ui-kit/reference/*/raw/` and
   `.ux-ui-kit/reference/*/shots/` when absent.
7. **Offer the dev dependency**, after asking: `"ux-ui-kit": "github:watjak/ux-ui-kit#v0.3.0"` in
   `devDependencies`, needed by project tests that import the core. Never add a runtime dependency.

## Report

In the language chosen in step 2. First line: what the project now has and the one next action (usually
`ux-ui-kit:design-language` when no design language exists, else `ux-ui-kit:ui-audit` on the main screen).
Then: the files written; each `(assumed)` line to check; paths left out because nothing exists there yet.
Last, run `ux-doctor` (`npx --no-install ux-doctor`, or `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor`)
and add its result: which skills are ready, which are blocked and why, and its `next:` line.

## Checklist

- [ ] Existing config: reported and stopped, nothing written
- [ ] Project read before any question; at most three questions, each with a proposal
- [ ] Config paths all exist; missing ones left out and listed
- [ ] Three rule files with the six headings in order; guesses marked `(assumed)`
- [ ] `## Infrastructure screens` proposed when the tasks file lacks it; added only after the owner agrees
- [ ] `.gitignore` updated; dev dependency only after asking
