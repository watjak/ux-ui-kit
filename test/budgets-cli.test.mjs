import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

const bin = new URL('../core/bin/ux-budgets.mjs', import.meta.url).pathname

test('prints a header and the runs in natural task order', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-')), 'runs.tsv')
  writeFileSync(file, 'T10\t4\t5\nT3b\t2\t2\nT2\t1\t3\nT3\t7\t5\tover\n')
  const out = execFileSync('node', [bin, file], { encoding: 'utf8' })
  assert.equal(out, 'task\tactions\tbudget\nT2\t1\t3\nT3\t7\t5\tover\nT3b\t2\t2\nT10\t4\t5\n')
})

test('exits 1 with a usage line when no file is given', () => {
  assert.throws(() => execFileSync('node', [bin], { stdio: 'pipe' }), /usage/i)
})

test('exits 2 with a one-line message when the file cannot be read', () => {
  const r = spawnSync('node', [bin, join(tmpdir(), 'uxk-no-such-runs.tsv')], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.match(r.stderr, /cannot read/)
  assert.equal(r.stderr.trim().split('\n').length, 1)
})

test('reads a runs file with CRLF line endings', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-')), 'runs.tsv')
  writeFileSync(file, 'T2\t1\t3\r\nT1\t2\t2\r\n')
  const out = execFileSync('node', [bin, file], { encoding: 'utf8' })
  assert.equal(out, 'task\tactions\tbudget\nT1\t2\t2\nT2\t1\t3\n')
})
