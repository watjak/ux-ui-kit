# Adapters

The core (`ux-ui-kit`) is dependency-free and knows nothing about a runner. An adapter is the glue a project writes
once so its own test runner can call the core. Two are documented:

| Adapter | Runner | First project | Status |
|---|---|---|---|
| [`electron-playwright`](./electron-playwright/README.md) | vitest + `playwright-core` (`_electron`) | first Electron project | walk, sync, tasks, ratchet, contrast and measure in use; measure verified on the first Electron project (0.1.2) |
| [`web-playwright`](./web-playwright/README.md) | `@playwright/test` | first web project | unverified until round 2 |

What the first Electron project runs from the kit: `walk`, `sync`, `tasks`, `ratchet`, `contrast` and `measure`. Measure
is verified on the first Electron project (kit 0.1.2, 2026-12-07): `scripts/measure/` runs `measurePage` on every screen and prints
`summarize`, and every target the old project-only summary flagged is still reported. The `web-playwright` measure has not run on a
real app yet.

## The interface

Every adapter wires the same six pieces. Each is one small file in the project.

| Piece | Core call | What the glue does |
|---|---|---|
| **walk** | `countActions(page)`, `walk(id, budget, fn)`, `walkOver(id, budget, fn)` from `ux-ui-kit/walk` | Counts the user's actions inside `fn` and fails when they exceed `budget`. The project re-exports them from a `budget` helper so walks import one local file. `UX_UI_KIT_RUNS=<file>` appends one line per walk: `<id>\t<used>\t<budget>[\tover]`. |
| **budget sync** | `parseTasks`, `findWalks`, `checkSync`, `unreadWalks` from `ux-ui-kit/tasks` and `ux-ui-kit/sync` | A plain unit test (no browser) reads `tasks.md` and the walk files, and fails when a budget differs, a task has no walk, a task sits in two places, an Over budget line has no `walkOver`, or a walk's id or budget is not a literal (`unreadWalks`). |
| **budgets** | `npx --no-install ux-budgets <runs-file>` (`core/bin/ux-budgets.mjs`) | Reads the run log and prints the table. A `make budgets` target sets `UX_UI_KIT_RUNS=<file>`, runs the walks, then runs this on the file. |
| **measure** (verified on the first Electron project) | `measurePage` and `summarize` from `ux-ui-kit/measure` | A spec visits each route at each viewport, text scale and theme, runs `measurePage` in the page, and prints `summarize`. A report, not a gate. |
| **ratchet** | `scan`, `compareBaseline`, `updateBaseline` from `ux-ui-kit/ratchet`, packs from `ux-ui-kit/ratchet` (`tailwindHandValues`, `rawColours`) | A unit test scans the source files and compares counts with a committed baseline file; counts may only go down. |
| **contrast** | `cssTokens`, `checkPairs` from `ux-ui-kit/contrast` | A unit test reads the project's token CSS and checks the listed pairs: text 4.5:1, marks 3:1. |

## How a project reads a pack's `mode`

The core never reads `Pack.mode`; the project's ratchet test does. `ratchet`: compare with the baseline
(`compareBaseline`; use `compareBaselineDetailed` to tell `over`, `new` and `stale` apart). `never`: any
finding fails. `report`: print the findings and do not fail.

## Measure probe (verified on the first Electron project)

`measurePage()` is self-contained, so Playwright can serialise it:

```js
import { measurePage, summarize } from 'ux-ui-kit/measure'

await page.evaluate((floor) => { window.__UX_UI_KIT_FLOOR__ = floor }, 44)
const data = await page.evaluate(measurePage)
```

It returns `{ targets, underFloor, closePairs, smallText, overflow, edges }` for the visible controls: buttons,
links, inputs, selects, textareas, and the ARIA roles button, switch, tab, menuitem (and its checkbox and radio
kinds), option, checkbox and radio. A form control that is visually hidden (1 px or less, as in a styled
switch) is measured by its largest visible `<label>`, and its target carries `via: 'label'`.

- `underFloor`: controls smaller than the floor in either side (`window.__UX_UI_KIT_FLOOR__`, default 44).
- `closePairs`: two controls less than 8 px apart. A pair where both sit inside `window.__UX_UI_KIT_NAV__`
  (default `[data-ux-nav]`) is flagged `nav: true` and counted apart by `summarize`.
- `smallText`: visible text under 12 px.
- `overflow`: the page scrolls sideways.
- `edges`: distance from the viewport edge to the content, left and right (`null` when nothing is measured);
  `summarize` counts a run whose edge is not `opts.edge` (default 16).

To compare with a probe a project used before, it may narrow what counts as a control:
`window.__UX_UI_KIT_TARGETS__` replaces the control selector, and `window.__UX_UI_KIT_LABELS__ = false` turns off
measuring a hidden form control by its label. Leave both unset for an audit.

`summarize(results, { touchFloor })` takes `{ route, viewport, scale, theme, data, status? }[]` and returns
`{ totals, lines }`. A run with a `status` other than 200, `loadError: true`, or no controls at all is marked
LOAD-ERROR and counted in `totals.loadErrors`; its numbers mean nothing.

## Fixture-data contract

An audit or a walk never touches real user data. Each project gives the kit:

1. **A way to launch a seeded, fictional state**, in a throw-away location (a temp user-data dir, a mock API
   token). The launcher refuses to run when it cannot prove it is isolated.
2. **A named list of states** the walks and measure runs need (empty, normal, full, error), each reachable
   with one call.
3. **A gallery route** that renders every shared part in one place, so parts can be measured without
   building a state for each screen.

The project's own adapter README under `.ux-ui-kit/` records all three. The sections below give each
adapter's version.
