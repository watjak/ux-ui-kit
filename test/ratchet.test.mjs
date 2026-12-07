import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scan, compareBaseline, updateBaseline, tailwindHandValues, rawColours } from '../core/ratchet.mjs'

test('counts a hand-written value, not a variant or a token', () => {
  assert.deepEqual(tailwindHandValues.find("'h-[37px] border-[1.5px] max-h-[60vh] max-[1100px]:hidden'"), [
    'h-[37px]',
    'border-[1.5px]',
    'max-h-[60vh]',
  ])
  assert.deepEqual(
    tailwindHandValues.find("'w-[var(--w-list)] aria-[current=page]:bg-selected grid-cols-[1fr_2fr]'"),
    [],
  )
  assert.deepEqual(tailwindHandValues.find("'sm:-mt-[3px]'"), ['-mt-[3px]'])
})

test('finds colours that skip the tokens', () => {
  assert.equal(rawColours.find("'bg-blue-500 dark:bg-surface' color: '#1a2b3c'").length, 3)
  assert.deepEqual(rawColours.find("'bg-surface text-muted' href='#top'"), [])
})

test('pack modes', () => {
  assert.equal(tailwindHandValues.mode, 'ratchet')
  assert.equal(rawColours.mode, 'never')
})

const files = [
  { path: 'a.tsx', text: "'h-[1px] w-[2px]'" },
  { path: 'b.tsx', text: "'p-2'" },
]
const scanned = scan(files, [tailwindHandValues, rawColours])

test('scan groups findings by path and pack', () => {
  assert.deepEqual(scanned['a.tsx'].tailwindHandValues, ['h-[1px]', 'w-[2px]'])
  assert.deepEqual(scanned['b.tsx'].rawColours, [])
})

test('compareBaseline: rise, new file, stale baseline, and clean', () => {
  const id = 'tailwindHandValues'
  assert.deepEqual(compareBaseline({ 'a.tsx': 2 }, scanned, id), [])
  assert.match(compareBaseline({ 'a.tsx': 1 }, scanned, id)[0], /a\.tsx: 2 > 1/)
  assert.match(compareBaseline({}, scanned, id)[0], /a\.tsx: new file with 2/)
  assert.match(compareBaseline({ 'a.tsx': 3 }, scanned, id)[0], /a\.tsx: 2 < 3, lower the baseline/)
  assert.match(compareBaseline({ 'gone.tsx': 1 }, scanned, id).join('\n'), /gone\.tsx: 0 < 1/)
})

test('updateBaseline keeps non-zero files only, sorted', () => {
  assert.deepEqual(updateBaseline(scanned, 'tailwindHandValues'), { 'a.tsx': 2 })
})

test('compareBaselineDetailed names a kind for each problem and matches compareBaseline text', async () => {
  const { compareBaselineDetailed } = await import('../core/ratchet.mjs')
  const scanned = { 'a.tsx': { p: ['1', '2', '3'] }, 'b.tsx': { p: ['1'] }, 'c.tsx': { p: ['1', '2'] } }
  const baseline = { 'a.tsx': 2, 'b.tsx': 3 }
  const detailed = compareBaselineDetailed(baseline, scanned, 'p')
  assert.deepEqual(detailed.map((d) => [d.path, d.kind, d.count, d.allowed]), [
    ['a.tsx', 'over', 3, 2],
    ['b.tsx', 'stale', 1, 3],
    ['c.tsx', 'new', 2, 0],
  ])
  assert.deepEqual(compareBaseline(baseline, scanned, 'p'), detailed.map((d) => d.message))
  assert.ok(compareBaseline(baseline, scanned, 'p').every((m) => typeof m === 'string'))
})
