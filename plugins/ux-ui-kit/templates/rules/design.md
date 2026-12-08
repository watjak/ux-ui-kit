# design rules for this project

<!-- Read by ux-ui-kit:design after .ux-ui-kit/config.json. Keep all six headings, even when a section is short.
     Precedence: AGENTS.md / CLAUDE.md, then this file, then the skill. -->

## Who walks

Name the personas every design is compared for, and who owns which task.
<!-- e.g. "Compare every option for PS1 and PS2; T15–T18 belong to PS7." -->

## How to run

Say where boards are drawn (canvas or text sketch), at which sizes, and which commands check the build.
Say in one line where a screen's code lives; the project's structure itself belongs in CLAUDE.md or an ADR.
<!-- e.g. "No canvas: text sketch in the spec. Screens in app/pages/, parts in app/components/. make check, make e2e, make measure in light and dark." -->

## Judgement rules

List the project's page patterns and design rules a new screen must follow. Shared parts come from the
design language's `Components` table (made by ux-ui-kit:components), not from this file.
<!-- e.g. "Pick a page pattern from the design language; build only from the Components table; a fixed-set value is chosen, never only typed." -->

Say where the glossary lives, the voice words are written in, and any words that are banned.
<!-- e.g. "docs/hig/glossary.md; plain Thai, buttons are verbs naming the result; no developer jargon." -->

## Severity

Say which design misses block a merge and which may wait as follow-ups. A kit P1 (a wrong write, a false belief, unreadable, untappable) is never graded lower.
<!-- e.g. "A missing state or a second primary blocks; an off-scale space may wait as P3." -->

## Output contract

Say what the design doc must hold and where it lives. The skill always adds a surface table and a
`## Decisions` table (decision | source: owner / rule:<id> / reference:<id> / agent | easy to undo?).
<!-- e.g. "A 'who uses it' table, surface table, journey table, HIG ids, text sketch per state, Decisions; in docs/superpowers/specs/." -->

## Checklist

List the project's "done when" items beyond the skill's own.
<!-- e.g. "- [ ] screenshots light and dark at 1366×768, plus 1280×720 at the largest font" -->
