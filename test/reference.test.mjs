import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  siteVariables,
  generatedVariables,
  flattenDtcg,
  groupOf,
  normalize,
  compareValues,
  tokenDiff,
  driftDiff,
  cssImports,
  readCssTree,
  resolveValue,
} from '../core/reference.mjs'
import { fileURLToPath } from 'node:url'

const fx = (f) => new URL(`./fixtures/reference/${f}`, import.meta.url)
const css = readFileSync(fx('x-variables.css'), 'utf8')
const tokens = JSON.parse(readFileSync(fx('x-design-tokens.json'), 'utf8'))
const motion = JSON.parse(readFileSync(fx('x-motion-tokens.json'), 'utf8'))
const source = { url: 'https://example.test', fetchedAt: '2026-12-08T00:00:00Z', tool: { name: 'designlang', version: '13.4.1' } }
const roles = { ink: '--hds-color-util-text-solid', primary: '--hds-color-core-brand-600' }
const community = { ink: '#0d253d', primary: '#533afd', hairline: '#e3e8ee' }
const full = () => normalize({ tokens, motion, css, roles, community }, source)
const byId = (ref, id) => ref.tokens.find((t) => t.id === id)

// --- parsers ---

test('siteVariables reads only declarations after the Original Site Variables marker', () => {
  const vars = siteVariables(css)
  assert.equal(vars['--hds-color-util-text-solid'], '#061b31')
  assert.equal(vars['--navigation-duration'], '240ms')
  assert.equal(vars['--color-primary'], undefined)
  assert.deepEqual(siteVariables(':root { --a: 1px; }'), {})
})

test('generatedVariables keeps duplicates before the marker', () => {
  const gen = generatedVariables(css)
  assert.equal(gen.filter((d) => d.name === '--radius-full').length, 3)
  assert.ok(!gen.some((d) => d.name.startsWith('--hds-')))
})

test('flattenDtcg resolves aliases and keeps composites', () => {
  const flat = flattenDtcg(tokens)
  const body = flat.find((t) => t.path === 'semantic.color.text.body')
  assert.equal(body.value, '#061b31')
  const heading = flat.find((t) => t.path === 'semantic.typography.heading')
  assert.equal(heading.value.fontWeight, '300')
})

test('groupOf classifies by name before section', () => {
  assert.equal(groupOf('--hds-font-heading-md-letterSpacing', '-0.01em'), 'tracking')
  assert.equal(groupOf('--hds-space-core-radius-lg', '16px'), 'radius')
  assert.equal(groupOf('--hds-font-heading-md-weight', '300'), 'weight')
  assert.equal(groupOf('--hds-font-heading-xl-lineHeight', '1.03'), 'leading')
  assert.equal(groupOf('--navigation-duration', '240ms'), 'motion')
  assert.equal(groupOf('--hds-color-core-brand-600', '#533afd'), 'color')
  assert.equal(groupOf('--hds-space-core-300', '24px'), 'space')
  assert.equal(groupOf('--hero-thing', 'linear-gradient(red, blue)'), 'gradient')
  assert.equal(groupOf('--num', '0'), 'other')
})

// --- normalize ---

test('a site variable is measured, keeps its source name and its role', () => {
  const t = byId(full(), '--hds-color-util-text-solid')
  assert.equal(t.evidence, 'measured')
  assert.equal(t.sourceName, '--hds-color-util-text-solid')
  assert.equal(t.group, 'color')
  assert.equal(t.role, 'ink')
})

test('a community value that disagrees with a measured one is a conflict; measured is kept', () => {
  const ref = full()
  const c = ref.conflicts.find((x) => x.id === '--hds-color-util-text-solid')
  assert.ok(c, 'conflict recorded')
  assert.equal(c.kept.value, '#061b31')
  assert.equal(c.dropped[0].value, '#0d253d')
  assert.equal(c.dropped[0].evidence, 'community')
  assert.ok(!ref.conflicts.some((x) => x.id === '--hds-color-core-brand-600'), 'agreeing sources are no conflict')
})

test('a community role with no mapping goes to unmatched', () => {
  assert.deepEqual(full().unmatched, [{ role: 'hairline', value: '#e3e8ee' }])
})

test('designlang generated ramps are inferred and never measured', () => {
  const t = byId(full(), 'ramp.primary-50')
  assert.equal(t.evidence, 'inferred')
  assert.equal(t.value, '#dbeaff')
})

test('only declarations under a Ramp heading are ramps; a same-named neutral is not a conflict', () => {
  const ref = full()
  assert.equal(byId(ref, 'ramp.neutral-50').value, '#eaf7ff')
  assert.ok(!ref.conflicts.some((c) => c.id.startsWith('ramp.')))
  assert.ok(ref.flags.includes('duplicate --color-neutral-50 (2)'))
})

test('designlang values with no site variable get group.value ids, never generated names', () => {
  const ref = full()
  assert.equal(byId(ref, 'space.4px').evidence, 'measured')
  assert.ok(!byId(ref, 'space.24px'), '24px is covered by a site variable')
  assert.ok(!ref.tokens.some((t) => /\bs0\b|text0|custom-311/.test(t.id)))
})

test('observed durations are measured, unobserved are inferred, easings are measured', () => {
  const ref = full()
  assert.equal(byId(ref, 'motion.250ms').evidence, 'measured')
  assert.equal(byId(ref, 'motion.100ms').evidence, 'inferred')
  assert.ok(!byId(ref, 'motion.cubic-bezier(0.45,0.05,0.55,0.95)'), 'easing covered by the site variable')
})

test('flags: heading order, duplicates, malformed lines; never fixed', () => {
  const { flags } = full()
  assert.ok(flags.includes('fontSize h2 (56px) > h1 (48px)'), flags.join('\n'))
  assert.ok(flags.includes('duplicate --radius-full (3)'), flags.join('\n'))
  assert.ok(flags.includes('malformed lines skipped: 1'), flags.join('\n'))
  assert.ok(flags.includes('no breakpoints'), flags.join('\n'))
})

test('missing inputs are flagged, not fatal', () => {
  const ref = normalize({ tokens }, source)
  assert.ok(ref.flags.includes('no motion tokens'))
  assert.ok(ref.flags.includes('no site variables'))
  assert.ok(byId(ref, 'color.#061b31'), 'falls back to group.value ids')
  assert.ok(normalize({}, source).flags.includes('no design tokens'))
})

test('official-doc beats community for the same id', () => {
  const ref = normalize(
    { css, roles: { danger: '--x-danger' }, community: { danger: '#ff0000' }, docs: [{ id: '--x-danger', group: 'color', value: '#df1b41', ref: 'https://docs.example/colors' }] },
    source,
  )
  const t = byId(ref, '--x-danger')
  assert.equal(t.evidence, 'official-doc')
  assert.equal(t.value, '#df1b41')
  assert.equal(ref.conflicts[0].dropped[0].evidence, 'community')
})

// --- compare, diff, drift ---

test('compareValues: colours in any notation, lengths, durations', () => {
  assert.equal(compareValues('color', '#061b31', '#061b31').status, 'equal')
  assert.equal(compareValues('color', 'rgb(6, 27, 49)', '#061b31').status, 'equal')
  assert.equal(compareValues('color', '#fff', '#ffffff').status, 'equal')
  assert.equal(compareValues('color', '#061b31', '#071c32').status, 'near')
  const d = compareValues('color', '#061b31', '#0d253d')
  assert.equal(d.status, 'different')
  assert.match(d.delta, /ΔE/)
  assert.equal(compareValues('space', '8px', '8.5px').status, 'near')
  assert.equal(compareValues('space', '1rem', '16px').status, 'equal')
  assert.equal(compareValues('motion', '1s', '1000ms').status, 'equal')
  assert.equal(compareValues('motion', '240ms', '245ms').status, 'near')
  assert.equal(compareValues('shadow', 'rgba(0,0,0,0.1) 0px 2px', 'rgba(0, 0, 0, 0.1) 0px 2px').status, 'equal')
})

test('tokenDiff compares mapped project tokens only', () => {
  const ref = full()
  const project = { ink: 'rgb(6, 27, 49)', brand: '#4f37f0', gap: '24px', own: '#123456' }
  const map = { ink: '--hds-color-util-text-solid', brand: '--hds-color-core-brand-600', gap: '--hds-space-core-300', gone: '--hds-space-core-300', bad: '--nope' }
  const rows = Object.fromEntries(tokenDiff(project, ref, map).map((r) => [r.token, r]))
  assert.equal(rows.ink.status, 'equal')
  assert.equal(rows.brand.status, 'different')
  assert.equal(rows.gap.status, 'equal')
  assert.equal(rows.gone.status, 'missing')
  assert.equal(rows.bad.status, 'missing')
  assert.equal(rows.own, undefined, 'unmapped tokens are the project’s own')
})

test('driftDiff reports added, removed and changed ids', () => {
  const before = full()
  const after = structuredClone(before)
  after.tokens = after.tokens.filter((t) => t.id !== 'space.4px')
  byId(after, '--hds-color-core-brand-600').value = '#635bff'
  after.tokens.push({ id: '--hds-new', group: 'color', value: '#000000', evidence: 'measured', refs: [] })
  const changes = Object.fromEntries(driftDiff(before, after).map((c) => [c.id, c]))
  assert.equal(changes['space.4px'].change, 'removed')
  assert.equal(changes['--hds-color-core-brand-600'].change, 'changed')
  assert.equal(changes['--hds-color-core-brand-600'].to, '#635bff')
  assert.equal(changes['--hds-new'].change, 'added')
  assert.equal(Object.keys(changes).length, 3)
})

// --- var() chains and @import ---

const proj = (f) => fileURLToPath(fx(`project/${f}`))

test('cssImports keeps local relative imports, url() or quoted, and drops remote and package ones', () => {
  assert.deepEqual(cssImports(readFileSync(proj('app.css'), 'utf8')), ['./tokens.css'])
  assert.deepEqual(cssImports(`@import './a.css';\n@import url(../b.css?v=1) layer(x);\n@import "http://x.test/c.css";`), ['./a.css', '../b.css'])
})

test('readCssTree follows an import chain, imports first, and stops at a cycle', () => {
  const tree = readCssTree([proj('app.css')])
  assert.deepEqual(tree.map((t) => t.file.split('/').pop()), ['base.css', 'tokens.css', 'app.css'])
  const two = readCssTree([proj('app.css'), proj('extra.css'), proj('tokens.css')])
  assert.deepEqual(two.map((t) => t.file.split('/').pop()), ['base.css', 'tokens.css', 'app.css', 'extra.css'], 'each file once')
})

const vars = { ink: 'var(--text-strong)', 'text-strong': 'var(--ink-900)', 'ink-900': 'var(--navy-950)', 'navy-950': '#061b31', 'loop-a': 'var(--loop-b)', 'loop-b': 'var(--loop-a)' }

test('resolveValue follows a var() chain three deep', () => {
  assert.deepEqual(resolveValue('var(--ink)', vars), { value: '#061b31' })
  assert.deepEqual(resolveValue('0 1px 2px var(--navy-950)', vars), { value: '0 1px 2px #061b31' })
})

test('resolveValue uses a fallback, itself resolved, only when the name is not set', () => {
  assert.deepEqual(resolveValue('var(--nope, var(--navy-950))', vars), { value: '#061b31' })
  assert.deepEqual(resolveValue('var(--nope, 24px)', vars), { value: '24px' })
  assert.deepEqual(resolveValue('var(--navy-950, red)', vars), { value: '#061b31' })
  assert.deepEqual(resolveValue('var(--nope, rgb(1, 2, 3))', vars), { value: 'rgb(1, 2, 3)' })
})

test('resolveValue reports a cycle and a missing name as unresolved', () => {
  assert.deepEqual(resolveValue('var(--loop-a)', vars), { missing: '--loop-a', cycle: true })
  assert.deepEqual(resolveValue('var(--ink-950)', vars), { missing: '--ink-950' })
  assert.deepEqual(resolveValue('var(--nope, var(--also-nope))', vars), { missing: '--also-nope' })
})

test('tokenDiff resolves var() chains before comparing; unresolved is never different', () => {
  const ref = full()
  const project = { ...vars, brand: 'var(--leaf-600)', 'leaf-600': '#533afd', ghost: 'var(--missing-token)' }
  const map = { ink: '--hds-color-util-text-solid', brand: '--hds-color-core-brand-600', ghost: '--hds-color-util-text-solid', 'loop-a': '--hds-color-util-text-solid' }
  const rows = Object.fromEntries(tokenDiff(project, ref, map).map((r) => [r.token, r]))
  assert.equal(rows.ink.status, 'equal')
  assert.equal(rows.ink.project, '#061b31')
  assert.equal(rows.ink.declared, 'var(--text-strong)')
  assert.equal(rows.brand.status, 'equal')
  assert.equal(rows.ghost.status, 'unresolved')
  assert.equal(rows.ghost.missing, '--missing-token')
  assert.equal(rows['loop-a'].status, 'unresolved')
  assert.equal(rows['loop-a'].missing, '--loop-a')
})
