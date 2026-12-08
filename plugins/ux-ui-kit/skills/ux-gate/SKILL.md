---
name: ux-gate
description: "Use when about to open a pull request that changes a user-facing screen, card, message or flow, or when a PR body needs its UX evidence checked. Triggers: เช็กก่อนเปิด PR, เช็ก PR, ux gate, PR evidence, before gh pr create."
---

# ux-gate

Checks that a pull request which changes what people see carries its UX evidence, so nobody merges a
screen change that was never walked, measured or tied to a task.

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
   Then run `ux-doctor ux-gate` (`npx --no-install ux-doctor ux-gate`, or
   `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor ux-gate`): a `BLOCK` line stops you, and you give its
   `next:` action to the owner (when it names another kit skill, the output also checks that skill, and its
   `WARN` lines join the same message); each `WARN` line goes into your one message to the owner, with your
   proposal. It finds
   gaps up front and never replaces reading the files below.
2. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md` first, then this skill. If the project's files
   name more evidence fields, add them; they never remove one of the six below.

## When it applies

Any change to a user-facing screen, component, card, message or flow on one of the config's `surfaces`.
A change with nothing a person sees (backend only, tests only, docs only) does not need the gate; say so
in the PR body.

## The six fields

The PR body lists each as a `Label: value` line (a list item, label in bold, is fine). An empty value
counts as missing.

| Label | Value | May be `none`? |
|---|---|---|
| `Personas and tasks:` | persona ids and task ids from `paths.personas` and `paths.tasks` | never |
| `Journey:` | the journey file in `paths.journeys` that covers the change | `none: <why>` |
| `HIG:` | the HIG rule ids the change follows (`paths.hig`) | never |
| `Budgets:` | the budget line (`<id> <used> / <budget>`) for each task it touches, from `commands.budgets` | `none: <why>` |
| `Measure:` | the measure totals `before` and `after` the change, from `commands.measure` | `none: <why>` |
| `Canvas:` | the canvas board added or changed; `none: no canvas configured` when `canvas` is `null` | `none: <why>` |

Thai labels work too:

| Field | Thai labels |
|---|---|
| Personas and tasks | `persona และ task`, `personas และ tasks`, `persona และงาน`, `ผู้ใช้และงาน`, `ใครใช้` |
| Journey | `เส้นทาง`, `เส้นทางผู้ใช้` |
| HIG | `กฎ HIG`, `รหัส HIG`, `HIG ที่ใช้` |
| Budgets | `งบ`, `งบ actions`, `งบขั้นตอน` |
| Measure | `วัดก่อน/หลัง`, `วัดก่อนหลัง`, `ผลวัด`, `วัด` (the value says ก่อน and หลัง, or before and after) |
| Canvas | `บอร์ด canvas`, `แคนวาส` |

**None.** `none`, `n/a`, `na`, `-`, `—`, `tbd` and `ไม่มี` all count as none. A none is refused for
personas and tasks and for HIG. Elsewhere it needs a reason: `none: <why>`, `none — <why>` or
`none - <why>`; a bare none fails.

## Run it

Write the body to a file, then run the script from this skill's folder:

```sh
node <this skill's folder>/scripts/check-pr-body.mjs pr-body.md --persona-prefix <idPrefixes.persona> --task-prefix <idPrefixes.task>
```

The two flags are optional and come from the config's `idPrefixes` (for example `PS` and `T`); when given,
the `Personas and tasks:` line must hold an id of each kind.

In a local clone of the kit the script is at `plugins/ux-ui-kit/skills/ux-gate/scripts/check-pr-body.mjs`.
It exits 0 when every field is there, 1 with one line per problem, and 2 on a usage error or an unreadable file; fix each line and run it again
before `gh pr create`.

Then check by hand what the script cannot:

- every persona id and task id exists in the personas and tasks files;
- every HIG id exists in `paths.hig`;
- the budget lines match a fresh budgets run, and the measure totals come from runs on fictional data;
- when the change comes from a `ux-ui-kit:design` doc, that doc has a `## Decisions` table whose sources are
  `owner`, `rule:<id>`, `reference:<id>` or `agent`, and each hard-to-undo `agent` row is named in the PR
  body so the reviewer sees it.
