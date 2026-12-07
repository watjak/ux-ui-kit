import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTasks } from '../core/tasks.mjs'
import { findWalks, checkSync } from '../core/sync.mjs'

const idPattern = /T\d+[a-z]?/
const table = (rows, over = [], not = []) =>
  `| ID | Task | S | Budget |\n|---|---|---|---|\n${rows.join('\n')}\n\n## Over budget today\n\n${over.join('\n')}\n\n## Not walked yet\n\n${not.join('\n')}\n`
const parse = (md) => parseTasks(md, { idPattern })

test('findWalks reads walk and walkOver with either quote', () => {
  const w = findWalks(
    [{ path: 'a.ts', text: `walk('T1', 3, x)\n walkOver("T2", 5, y)\n walkOverTime('T9', 1,` }],
    { idPattern },
  )
  assert.deepEqual(w, [
    { id: 'T1', budget: 3, over: false, path: 'a.ts' },
    { id: 'T2', budget: 5, over: true, path: 'a.ts' },
  ])
})

test('in sync gives no errors', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |', '| T2 | a | b | ≤ 2 actions |', '| T3 | a | b | 1 action |'], ['- T2: 3 / 2 · fix'], ['- T3: later']))
  const w = [{ id: 'T1', budget: 3, over: false, path: 'a' }, { id: 'T2', budget: 2, over: true, path: 'a' }]
  assert.deepEqual(checkSync(t, w), [])
})

test('walk budget differing from the table is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |']))
  const e = checkSync(t, [{ id: 'T1', budget: 4, over: false, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1/)
})

test('a walked task with no number is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 90 s |']))
  const e = checkSync(t, [{ id: 'T1', budget: 2, over: false, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*no number/)
})

test('a walkOver id missing from Over budget is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |']))
  const e = checkSync(t, [{ id: 'T1', budget: 3, over: true, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*Over budget/)
})

test('an Over budget id walked with walk is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |'], ['- T1: 4 / 3 · fix']))
  const e = checkSync(t, [{ id: 'T1', budget: 3, over: false, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*walkOver/)
})

test('a numbered task in none of the three places is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |']))
  const e = checkSync(t, [])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*none/)
})

test('a task in two places is named', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |'], [], ['- T1: later']))
  const e = checkSync(t, [{ id: 'T1', budget: 3, over: false, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*more than one/)
})

test('findWalks keeps the idPattern flags (an i flag matches a lower-case id)', () => {
  const w = findWalks([{ path: 'a.ts', text: "walk('t1', 2, x)" }], { idPattern: /T\d+/i })
  assert.deepEqual(w, [{ id: 't1', budget: 2, over: false, path: 'a.ts' }])
  assert.deepEqual(findWalks([{ path: 'a.ts', text: "walk('t1', 2, x)" }], { idPattern: /T\d+/ }), [])
})

test('findWalks reads an idPattern that has its own groups', () => {
  const w = findWalks([{ path: 'a.ts', text: "walk('T3b', 2, x)" }], { idPattern: /T(\d+)([a-z])?/ })
  assert.deepEqual(w, [{ id: 'T3b', budget: 2, over: false, path: 'a.ts' }])
})

test('a duplicate id in the tasks table is named, not silently overwritten', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |', '| T1 | a | b | ≤ 5 actions |']))
  assert.deepEqual(t.duplicates, ['T1'])
  const e = checkSync(t, [{ id: 'T1', budget: 5, over: false, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /T1.*more than one row/)
})

test('a task walked with walk and also under Not walked yet is in two places', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |'], [], ['- T1: later']))
  const e = checkSync(t, [{ id: 'T1', budget: 3, over: false, path: 'a' }])
  assert.match(e.join('\n'), /T1.*a walk, Not walked yet/)
})

test('a walkOver with no Over budget line is named once, and is not also reported as in none', () => {
  const t = parse(table(['| T1 | a | b | ≤ 3 actions |']))
  const e = checkSync(t, [{ id: 'T1', budget: 3, over: true, path: 'a' }])
  assert.equal(e.length, 1)
  assert.match(e[0], /walkOver/)
})

test('checkSync accepts a tasks object without duplicates (hand-built)', () => {
  const t = { budgets: new Map([['T1', 3]]), over: new Map(), notWalked: new Map() }
  assert.deepEqual(checkSync(t, [{ id: 'T1', budget: 3, over: false, path: 'a' }]), [])
})
