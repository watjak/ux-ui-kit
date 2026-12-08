# Adapter: web + @playwright/test

Status: unverified until a project's walks run on it (round 2).

First project: a Next.js app in `web/`. Runner: `@playwright/test`. The kit's `walk` needs
`playwright-core`, which `@playwright/test` already brings.

## Files the project writes

```
web/e2e/budget.ts             # walk helpers (re-export)
web/e2e/budgets.spec.ts       # the walks
web/lib/task-budgets.test.ts  # budget sync (vitest; no browser)
web/lib/hig-lint.test.ts      # ratchet (swap an existing scanner for the kit's)
web/lib/color-contrast.test.ts# contrast
web/e2e/measure.spec.ts       # measure
```

### `web/e2e/budget.ts`

```ts
export { countActions, walk, walkOver } from 'ux-ui-kit/walk'
```

### `web/e2e/budgets.spec.ts` (walk)

```ts
import { test } from '@playwright/test'
import { countActions, walk } from './budget'

test('T3 log a feeding', async ({ page }) => {
  await page.context().addCookies([{ name: 'app_session', value: 'e2e-token-budget-t3', domain: '127.0.0.1', path: '/' }])
  countActions(page)                       // once per page, before the walk
  await page.goto('/today')
  await walk('T3', 1, async () => {
    await page.getByRole('button', { name: 'ให้แล้ว' }).click()
  })
})
```

Run with `UX_UI_KIT_RUNS=/tmp/runs.tsv npx playwright test e2e/budgets.spec.ts`, then print the table with `npx --no-install ux-budgets /tmp/runs.tsv`.

### `web/lib/task-budgets.test.ts` (budget sync)

```ts
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { loadConfig } from 'ux-ui-kit/config'
import { parseTasks } from 'ux-ui-kit/tasks'
import { checkSync, findWalks, unreadWalks } from 'ux-ui-kit/sync'

const idPattern = /^N?\d+[a-z]?$/                       // the project's task ids
it('every task budget matches its walk', () => {
  const md = readFileSync(join(__dirname, '../..', loadConfig(join(__dirname, '../..')).paths.tasks), 'utf8')
  const dir = join(__dirname, '../e2e')
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => ({ path: `e2e/${f}`, text: readFileSync(join(dir, f), 'utf8') }))
  expect(checkSync(parseTasks(md, { idPattern }), findWalks(files, { idPattern }))).toEqual([])
  expect(unreadWalks(files, { idPattern })).toEqual([])
})
```

### Ratchet and contrast (vitest)

```ts
import { compareBaseline, rawColours, scan, tailwindHandValues } from 'ux-ui-kit/ratchet'
import { checkPairs, cssTokens } from 'ux-ui-kit/contrast'
// scan(files, [tailwindHandValues, rawColours]) -> compareBaseline(baseline, scanned, 'tailwindHandValues')
// cssTokens(css, /:root\s*\{([^}]*)\}/) -> checkPairs(tokens, [{ fg, bg, kind: 'text' | 'mark' }])
```

The test bodies match the Electron adapter's `ui-ratchet.test.ts` and `design-tokens.test.ts`; only the file paths
change (`web/app/globals.css` for tokens, `web/components` and `web/app` for sources).

### `web/e2e/measure.spec.ts` (measure, unverified)

```ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from '@playwright/test'
import { measurePage, summarize } from 'ux-ui-kit/measure'

const ROUTES = ['/today', '/pets', '/dev/gallery']
const SIZES = [{ width: 360, scale: 1 }, { width: 412, scale: 1 }, { width: 412, scale: 2 }]
const FLOOR = 44                                         // touchFloor from .ux-ui-kit/config

test('measure live pages', async ({ page }) => {
  const out = process.env.UX_UI_KIT_MEASURE
  test.skip(!out, 'set UX_UI_KIT_MEASURE=<dir>')
  await page.context().addCookies([{ name: 'app_session', value: 'e2e-token-measure-1', domain: '127.0.0.1', path: '/' }])
  await page.addInitScript(([f, nav]) => { (window as any).__UX_UI_KIT_FLOOR__ = f; (window as any).__UX_UI_KIT_NAV__ = nav }, [FLOOR, '[data-bottom-nav]'] as const)
  const results = []
  for (const route of ROUTES) for (const { width, scale } of SIZES) {
    await page.setViewportSize({ width, height: 800 })
    const res = await page.goto(route)
    await page.waitForLoadState('networkidle')
    await page.evaluate((s) => { document.documentElement.style.fontSize = `${s * 100}%` }, scale)
    results.push({ route, viewport: { width, height: 800 }, scale, theme: 'light', status: res?.status(), data: await page.evaluate(measurePage) })
  }
  mkdirSync(out!, { recursive: true })
  writeFileSync(join(out!, 'measure.json'), JSON.stringify(results, null, 1))
  console.log(summarize(results, { touchFloor: FLOOR }).lines.join('\n'))
})
```

Set `window.__UX_UI_KIT_NAV__` to the selector of the bottom tab bar (for example `[data-bottom-nav]`) so its tab
pairs are counted apart (done in the init script above). The session cookie picks the seeded state, and the
`status` of each `page.goto` goes into the result so a page that failed to load is flagged, not scored.

## Fixture-data contract (example)

- **Seeded fictional state:** the Playwright `webServer` starts `node e2e/mock-api.mjs` (port `E2E_API_PORT`,
  default 4010) and the built web app against it (ports 3100 and 4010). The mock holds only fictional homes
  and pets; it is the only API the e2e suite talks to.
- **Choosing a state:** the mock keeps state per session token. A spec signs in by setting the cookie
  `app_session` to a token, and the token's prefix picks the sample (`e2e-token-stock-…` gets the stock
  sample, other prefixes pick empty, handoff, meal-plan and similar states in `mock-api.mjs`). Give every walk its
  own fresh token (`e2e-token-<walk>-<suffix>`), because two walks sharing one see each other's writes.
  Note: the first web project selects states by token, not by an `?as=` query parameter. If round 2 adds an `?as=<state>`
  switch, change this line.
- **Per-home switches:** `setAppV2(request, token, true)` (`web/e2e/app-v2.ts`) turns a feature switch on for
  a token before the first page.
- **Gallery route:** `/dev/gallery` renders every shared part (production answers 404). Measure it first;
  it needs no seeded state.
- **Host SDK:** when the app runs inside a host app's web view, specs install a fake of the host SDK (for example `window.__APP_HOST_SDK__`) with `page.addInitScript`; no real host login is used.
