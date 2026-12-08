import test from 'node:test'
import assert from 'node:assert/strict'
import { firstActions, parseTasks } from '../core/tasks.mjs'

const idPattern = /T\d+[a-z]?/

const md = `# Tasks

| ID | Task | Start → done | Budget |
|---|---|---|---|
| T3 | Import | open → rows | ≤ 5 actions + review step |
| T3b | Move a photo | review → fixed | ≤ 3 actions, no re-import |
| T4a | Change a shift | cell → saved | ≤ 2 actions, keyboard-only |
| T24 | Open cold | tap → usable | ≤ 90 s |
| X1 | Not a task row | a | ≤ 9 actions |

## Over budget today

- T3b: 5 / 3 · move it into a menu
- T4a: 3 / 2 · a shortcut

## Not walked yet

- T24: no walk written yet
`

test('firstActions reads the first count', () => {
  assert.equal(firstActions('1 screen, ≤ 2 fields, ≤ 3 actions'), 3)
  assert.equal(firstActions('≤ 2 actions, 0 when imported'), 2)
  assert.equal(firstActions('1 action'), 1)
  assert.equal(firstActions('0 actions (N1)'), 0)
  assert.equal(firstActions('≤ 90 s'), null)
})

test('parseTasks keeps T3 and T3b apart and maps time-only rows to null', () => {
  const t = parseTasks(md, { idPattern })
  assert.equal(t.budgets.get('T3'), 5)
  assert.equal(t.budgets.get('T3b'), 3)
  assert.equal(t.budgets.get('T4a'), 2)
  assert.equal(t.budgets.get('T24'), null)
  assert.equal(t.budgets.has('X1'), false)
})

test('parseTasks reads the over and not-walked lines', () => {
  const t = parseTasks(md, { idPattern })
  assert.deepEqual([...t.over.keys()], ['T3b', 'T4a'])
  assert.equal(t.over.get('T3b'), '5 / 3 · move it into a menu')
  assert.deepEqual([...t.notWalked.keys()], ['T24'])
  assert.equal(t.notWalked.get('T24'), 'no walk written yet')
})

test('parseTasks reads CRLF line endings', () => {
  const t = parseTasks(md.replace(/\n/g, '\r\n'), { idPattern })
  assert.equal(t.budgets.get('T3'), 5)
  assert.deepEqual([...t.over.keys()], ['T3b', 'T4a'])
})

test('parseTasks ignores task-id tables under Surfaces and Infrastructure screens', () => {
  const md2 = [
    '| ID | Task | Budget |', '|---|---|---|', '| T1 | Find | ≤ 3 actions |',
    '## Surfaces', '| T1 | mobile | done here |', '| T2 | mobile | go to desktop |',
    '## Infrastructure screens', '| T9 | sign-in | 2 actions |',
    '## Not walked yet', '- T1: no screens yet',
  ].join('\n')
  const t = parseTasks(md2, { idPattern: /T\d+/ })
  assert.deepEqual([...t.budgets], [['T1', 3]])
  assert.deepEqual(t.duplicates, [])
  assert.equal(t.notWalked.get('T1'), 'no screens yet')
})
