import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const bin = new URL('../core/bin/ux-reference.mjs', import.meta.url).pathname
const fixtures = new URL('./fixtures/reference/', import.meta.url).pathname
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' })
const tmp = () => mkdtempSync(join(tmpdir(), 'ux-reference-'))

test('normalize writes a reference and prints a short summary', () => {
  const dir = tmp()
  const out = join(dir, 'reference.json')
  writeFileSync(join(dir, 'roles.json'), JSON.stringify({ ink: '--hds-color-util-text-solid' }))
  writeFileSync(join(dir, 'community.json'), JSON.stringify({ ink: '#0d253d' }))
  const r = run('normalize', fixtures, '--url', 'https://example.test', '--out', out, '--roles', join(dir, 'roles.json'), '--community', join(dir, 'community.json'))
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^tokens: \d+ \(measured \d+/)
  assert.match(r.stdout, /conflicts: 1 — --hds-color-util-text-solid kept #061b31 over #0d253d \(community\)/)
  assert.ok(r.stdout.split('\n').length <= 7, 'summary stays short')
  const ref = JSON.parse(readFileSync(out, 'utf8'))
  assert.equal(ref.source.url, 'https://example.test')
  assert.ok(ref.tokens.length > 5)
})

test('diff reads :root and @theme tokens and lists what is off', () => {
  const dir = tmp()
  const out = join(dir, 'reference.json')
  assert.equal(run('normalize', fixtures, '--url', 'https://example.test', '--out', out).status, 0)
  writeFileSync(join(dir, 'tokens.css'), ':root { --ink: #061b31; }\n@theme { --brand: #4f37f0; }')
  writeFileSync(join(dir, 'map.json'), JSON.stringify({ ink: '--hds-color-util-text-solid', brand: '--hds-color-core-brand-600', gap: '--hds-space-core-300' }))
  const r = run('diff', '--tokens', join(dir, 'tokens.css'), '--reference', out, '--map', join(dir, 'map.json'))
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^equal 1 · near 0 · different 1 · missing 1/)
  assert.match(r.stdout, /different brand → --hds-color-core-brand-600: #4f37f0 vs #533afd \(ΔE/)
})

test('diff follows local @import, accepts several --tokens files and resolves var() chains', () => {
  const dir = tmp()
  const out = join(dir, 'reference.json')
  assert.equal(run('normalize', fixtures, '--url', 'https://example.test', '--out', out).status, 0)
  const ink = '--hds-color-util-text-solid'
  const brand = '--hds-color-core-brand-600'
  const map = { 'color-brand': brand, ink, accent: brand, gap: '--hds-space-core-300', extra: ink, ghost: ink, 'loop-a': ink }
  writeFileSync(join(dir, 'map.json'), JSON.stringify(map))
  const p = join(fixtures, 'project')
  const rows = join(dir, 'rows.json')
  const r = run('diff', '--tokens', join(p, 'app.css'), '--tokens', join(p, 'extra.css'), '--reference', out, '--map', join(dir, 'map.json'), '--out', rows)
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^equal 5 · near 0 · different 0 · missing 0 · unresolved 2/)
  assert.match(r.stdout, /unresolved ghost → --hds-color-util-text-solid: var\(--missing-token\) needs --missing-token/)
  assert.match(r.stdout, /unresolved loop-a → --hds-color-util-text-solid: var\(--loop-b\) needs --loop-a \(cycle\)/)
  assert.equal(JSON.parse(readFileSync(rows, 'utf8')).length, 7)
})

test('drift compares two references', () => {
  const dir = tmp()
  const a = join(dir, 'a.json')
  assert.equal(run('normalize', fixtures, '--url', 'https://example.test', '--out', a).status, 0)
  const ref = JSON.parse(readFileSync(a, 'utf8'))
  ref.tokens.find((t) => t.id === '--hds-color-core-brand-600').value = '#635bff'
  const b = join(dir, 'b.json')
  writeFileSync(b, JSON.stringify(ref))
  const r = run('drift', a, b)
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^added 0 · removed 0 · changed 1\nchanged --hds-color-core-brand-600 #533afd → #635bff/)
})

test('usage errors and unreadable files exit 2', () => {
  assert.equal(run().status, 2)
  assert.equal(run('nope').status, 2)
  assert.equal(run('normalize', fixtures).status, 2)
  const r = run('drift', '/no/such/a.json', '/no/such/b.json')
  assert.equal(r.status, 2)
  assert.match(r.stderr, /cannot read \/no\/such\/a\.json/)
})
