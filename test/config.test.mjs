import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadConfig, requireRules, SKELETON } from '../core/config.mjs'

function project(config, rules) {
  const dir = mkdtempSync(join(tmpdir(), 'uxkit-'))
  mkdirSync(join(dir, '.ux-ui-kit', 'rules'), { recursive: true })
  if (config !== undefined) writeFileSync(join(dir, '.ux-ui-kit', 'config.json'), JSON.stringify(config))
  if (rules !== undefined) writeFileSync(join(dir, '.ux-ui-kit', 'rules', 'audit.md'), rules)
  return dir
}

test('loadConfig fills defaults and keeps overrides', () => {
  assert.deepEqual(loadConfig(project({})), {
    language: 'en',
    touchFloor: 44,
    textScales: [1],
    themes: ['light'],
    paths: { research: undefined, patterns: undefined, baseline: undefined },
    surfaces: [{ name: 'default', walk: 'manual', touchFloor: 44, viewports: [] }],
  })
  const c = loadConfig(project({ language: 'th', themes: ['light', 'dark'], extra: 1 }))
  assert.equal(c.language, 'th')
  assert.deepEqual(c.themes, ['light', 'dark'])
  assert.equal(c.touchFloor, 44)
  assert.equal(c.extra, 1)
})

test('loadConfig without a file says to run ux-init', () => {
  assert.throws(() => loadConfig(project()), { message: 'no .ux-ui-kit/config.json: run ux-init (round 3; until then copy the template)' })
})

test('requireRules returns the text of a complete file', () => {
  const text = SKELETON.map((h) => `${h}\n\nx\n`).join('\n')
  assert.equal(requireRules(project({}, text), 'audit'), text)
})

test('requireRules names each missing heading', () => {
  const text = SKELETON.filter((h) => h !== '## Severity').map((h) => `${h}\n`).join('\n')
  assert.throws(() => requireRules(project({}, text), 'audit'), /## Severity/)
  assert.throws(() => requireRules(project({}, '# nothing'), 'audit'), /## Who walks.*## Checklist/)
})

test('requireRules throws when the file is missing', () => {
  assert.throws(() => requireRules(project({}), 'audit'), /rules\/audit\.md/)
})

test('loadConfig builds one surface from the top-level platform, adapter, floor and viewports', () => {
  const c = loadConfig(project({ platform: 'electron', adapter: 'electron-playwright', touchFloor: 32, viewports: [[1440, 900]] }))
  assert.deepEqual(c.surfaces, [{ name: 'electron', walk: 'electron-playwright', touchFloor: 32, viewports: [[1440, 900]] }])
})

test('loadConfig keeps listed surfaces and fills their gaps from the top level', () => {
  const c = loadConfig(project({
    touchFloor: 44,
    viewports: [[375, 812]],
    surfaces: [{ name: 'app', walk: 'web-playwright', touchFloor: 48 }, { name: 'chat', walk: 'catalog' }],
  }))
  assert.deepEqual(c.surfaces, [
    { name: 'app', walk: 'web-playwright', touchFloor: 48, viewports: [[375, 812]] },
    { name: 'chat', walk: 'catalog', touchFloor: 44, viewports: [[375, 812]] },
  ])
})

test('loadConfig keeps given paths and leaves research, patterns and baseline undefined when absent', () => {
  const c = loadConfig(project({ paths: { tasks: 'docs/ux/tasks.md', patterns: 'docs/ux/ux-patterns.md' } }))
  assert.equal(c.paths.tasks, 'docs/ux/tasks.md')
  assert.equal(c.paths.patterns, 'docs/ux/ux-patterns.md')
  assert.ok('research' in c.paths && c.paths.research === undefined)
  assert.ok('baseline' in c.paths && c.paths.baseline === undefined)
})
