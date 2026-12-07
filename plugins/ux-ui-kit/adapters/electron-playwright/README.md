# Adapter: Electron + vitest + playwright-core

First project: an Electron desktop app. Runner: vitest. Browser driver: `playwright-core` (`_electron`), a peer dependency of the
kit and a dev dependency of the project. Nothing is added to the app's runtime dependencies.

What the first Electron project uses from the kit today: `walk`, `sync`, `tasks`, `ratchet`, `contrast` and `measure`. Measure is
**verified on the first Electron project** (kit 0.1.2, 2026-12-07): its `scripts/measure/` runs `measurePage` on every screen it
visits and prints `summarize`, and a before/after check found every target its old summary flagged.

## Files the project writes

```
test/e2e/budget.ts            # walk helpers (re-export)
test/e2e/launch.ts            # launches the built app in a temp user-data dir (the first Electron project already has one)
test/task-budgets.test.ts     # budget sync
test/ui-ratchet.test.ts       # ratchet
test/design-tokens.test.ts    # contrast
test/e2e/measure.e2e.ts       # measure (the first Electron project: scripts/measure/, see below)
```

### `test/e2e/budget.ts`

```ts
import { expect } from 'vitest'
import { countActions, walk as kitWalk, walkOver as kitWalkOver } from 'ux-ui-kit/walk'

export { countActions }
export const walk = kitWalk
export const walkOver = kitWalkOver
```

Call `countActions(win)` right after the window opens (in `launchApp`), then wrap each task:

```ts
await walk('T6', 3, async () => {
  await win.getByRole('button', { name: 'Add' }).click()
  await win.getByLabel('Name').fill('Mia')
  await win.keyboard.press('Enter')
})
```

Run the walks with `UX_UI_KIT_RUNS=/tmp/runs.tsv npx vitest run -c vitest.e2e.config.ts`, then print the table with `npx --no-install ux-budgets /tmp/runs.tsv`.

### `test/task-budgets.test.ts` (budget sync)

```ts
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { loadConfig } from 'ux-ui-kit/config'
import { parseTasks } from 'ux-ui-kit/tasks'
import { checkSync, findWalks, unreadWalks } from 'ux-ui-kit/sync'

const root = join(__dirname, '..')
const idPattern = /^T\d+[a-z]?$/

it('every task budget matches its walk', () => {
  const md = readFileSync(join(root, loadConfig(root).paths.tasks), 'utf8')
  const dir = join(root, 'test/e2e')
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.e2e.ts'))
    .map((f) => ({ path: `test/e2e/${f}`, text: readFileSync(join(dir, f), 'utf8') }))
  const problems = [...checkSync(parseTasks(md, { idPattern }), findWalks(files, { idPattern })), ...unreadWalks(files, { idPattern })]
  expect(problems).toEqual([])
})
```

### `test/ui-ratchet.test.ts` (ratchet)

```ts
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, it } from 'vitest'
import { compareBaseline, rawColours, scan, tailwindHandValues, updateBaseline } from 'ux-ui-kit/ratchet'

const src = join(__dirname, '../src/renderer/src')
const baselinePath = join(__dirname, 'ui-baseline.json')
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
const files = walk(src)
  .filter((p) => /\.(tsx?|css)$/.test(p))
  .map((p) => ({ path: relative(src, p), text: readFileSync(p, 'utf8') }))
const scanned = scan(files, [tailwindHandValues, rawColours])

it('hand-written values only go down', () => {
  if (process.env.UPDATE_UI_BASELINE) writeFileSync(baselinePath, JSON.stringify(updateBaseline(scanned, 'tailwindHandValues'), null, 2))
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  expect(compareBaseline(baseline, scanned, 'tailwindHandValues')).toEqual([])
})
```

### `test/design-tokens.test.ts` (contrast)

```ts
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { checkPairs, cssTokens } from 'ux-ui-kit/contrast'

const css = readFileSync(resolve(__dirname, '../src/renderer/src/styles/tokens.css'), 'utf8')

it('text pairs reach 4.5:1 and marks 3:1', () => {
  const light = cssTokens(css, /:root\s*\{([^}]*)\}/)
  expect(
    checkPairs(light, [
      { fg: 'ink', bg: 'paper', kind: 'text' },
      { fg: 'accent', bg: 'paper', kind: 'mark' },
    ]),
  ).toEqual([])
})
```

### `test/e2e/measure.e2e.ts` (measure)

```ts
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it } from 'vitest'
import { measurePage, summarize } from 'ux-ui-kit/measure'
import { launchApp } from './launch'

const SIZES = [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }]
const SCALES = [1, 2] // root font-size multiplier

it.skipIf(!process.env.UX_UI_KIT_MEASURE)('measure the app', async () => {
  const errors: string[] = []
  const { app, win } = await launchApp(mkdtempSync(join(tmpdir(), 'app-measure-')), errors, { cwd: process.cwd() })
  const results = []
  for (const route of ['#/people', '#/cycles']) {            // the app's own screens
    for (const viewport of SIZES) for (const scale of SCALES) {
      await win.setViewportSize(viewport)
      await win.evaluate((r) => { location.hash = r }, route)
      await win.evaluate((s) => { document.documentElement.style.fontSize = `${s * 100}%` }, scale)
      await win.evaluate(() => { (window as any).__UX_UI_KIT_FLOOR__ = 32 })   // desktop floor from config
      const data = await win.evaluate(measurePage)
      results.push({ route, viewport, scale, theme: 'light', data })
    }
  }
  console.log(summarize(results, { touchFloor: 32 }).lines.join('\n'))
  await app.close()
}, 120_000)
```

Run: `UX_UI_KIT_MEASURE=1 npx vitest run -c vitest.e2e.config.ts test/e2e/measure.e2e.ts`.
Set `touchFloor` to the same value as `touchFloor` in `.ux-ui-kit/config`.

How the first Electron project wires it (the verified setup): `scripts/measure/measure.sh light|dark` splices
`probe.ts.txt` into a temp copy of its e2e workflow, so the screens hold a cycle of fictional people. On each
screen the probe sets `__UX_UI_KIT_FLOOR__` from `loadConfig(root).touchFloor` (32) and `__UX_UI_KIT_NAV__` to
`nav, [role=tablist]` (title bar, icon rail, settings sections, tab strips), runs `win.evaluate(measurePage)`,
and also runs the first project's own probe for project rules (heights per control kind, radius, transitions, layers,
headings, spacing, the confirm dialog, pane alignment). `summarize.mjs` prints `summarize(runs, { touchFloor })`
next to those project checks. Notes from that run:

- A modal menu or drawer marks the page behind it `aria-hidden`, so a run with one open measures only the menu
  or drawer. Measure the page itself on its own run.
- A desktop grid with 26 px cells is under a 32 floor by design: the project rule, not the floor, judges it.
- `edges` measure from the window edge; a framed desktop shell has no single page edge, so read pane edges from
  the project's own checks.

## Fixture-data contract (the first Electron project)

- **Seeded fictional state:** `make demo` runs `scripts/demo-run.mjs`. It seeds six fictional people, a locked
  cycle and an open cycle into a new temp user-data dir (`scripts/demo-seed.mjs <dir>`), then opens the app on it.
- **E2E isolation:** `launchApp(dir, errors, opts)` always passes `--user-data-dir=<temp dir>` and, before any UI
  action, checks `app.getPath('userData')` starts with that dir; otherwise it closes the app and throws, so real
  data is never written. Specs seed what they need into that dir.
- **Themes and size:** `TIMEDECK_SCHEME=light|dark` pins the theme; `TIMEDECK_VIEWPORT=1366x768` pins the window size.
- **Gallery route:** the first Electron project has no gallery route. Measure runs visit the real screens on the demo data. A project
  that adds a gallery lists its route here.
