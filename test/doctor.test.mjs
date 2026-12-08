import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { doctor, templateOnlySections, sectionText, SKILLS } from '../core/doctor.mjs'

const templates = new URL('../plugins/ux-ui-kit/templates/rules/', import.meta.url).pathname
const bin = new URL('../core/bin/ux-doctor.mjs', import.meta.url).pathname

function project(files) {
  const dir = mkdtempSync(join(tmpdir(), 'uxk-doc-'))
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), typeof text === 'string' ? text : JSON.stringify(text))
  }
  return dir
}

const filled = (name) =>
  readFileSync(join(templates, `${name}.md`), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^(## .+)$/gm, '$1\n\nProject line for this section.')

const config = {
  name: 'p', themes: ['light', 'dark'],
  surfaces: [{ name: 'desktop' }, { name: 'mobile' }],
  paths: { tasks: 'docs/tasks.md', designLanguage: 'docs/dl.md', tokens: 'tokens.css', hig: 'docs/hig.md', glossary: 'docs/g.md', journeys: 'docs/j.md' },
}
const tasks = '| ID | Task | Budget |\n|---|---|---|\n| T1 | Find | ≤ 3 actions |\n\n## Infrastructure screens\n- sign-in\n\n## Surfaces\n| T1 | mobile | done here |\n'
const dl = '# DL\n## Colour\nink #111, dark ink #eee\n## Layout\nbreakpoint 768px between desktop and mobile\n## Components\n| name |\n'
const base = {
  '.ux-ui-kit/config.json': config,
  '.ux-ui-kit/rules/design.md': filled('design'),
  'docs/tasks.md': tasks, 'docs/dl.md': dl, 'docs/hig.md': '# HIG', 'docs/g.md': '# G', 'docs/j.md': '# J',
  'tokens.css': ':root{--ink:#111}\n.dark{--ink:#eee}\n',
}

test('no config blocks every skill and points at ux-init', () => {
  const dir = project({})
  for (const s of SKILLS) {
    const r = doctor(dir, s)
    assert.equal(r.status, 'blocked')
    assert.equal(r.next, 'run ux-ui-kit:ux-init')
  }
})

test('a complete project is ready for design with no warnings', () => {
  const r = doctor(project(base), 'design', { templatesDir: templates })
  assert.deepEqual(r.blockers, [])
  assert.deepEqual(r.warnings, [])
  assert.equal(r.status, 'ready')
})

test('design is blocked without a Components table and sent to components', () => {
  const r = doctor(project({ ...base, 'docs/dl.md': '# DL\n## Colour\nink #111, dark ink #eee\n' }), 'design', { templatesDir: templates })
  assert.equal(r.status, 'blocked')
  assert.equal(r.next, 'run ux-ui-kit:components')
})

test('design and components are blocked without a design language', () => {
  const files = { ...base }
  delete files['docs/dl.md']
  const dir = project(files)
  for (const s of ['design', 'components']) assert.equal(doctor(dir, s, { templatesDir: templates }).next, 'run ux-ui-kit:design-language')
})

test('a rule file copied from the template warns for every section; a missing heading blocks', () => {
  const copied = readFileSync(join(templates, 'design.md'), 'utf8')
  const r = doctor(project({ ...base, '.ux-ui-kit/rules/design.md': copied }), 'design', { templatesDir: templates })
  assert.equal(r.status, 'ready')
  assert.ok(r.warnings.some((w) => w.includes('## Who walks') && w.includes('## Checklist') && w.includes("template's text")))
  const cut = doctor(project({ ...base, '.ux-ui-kit/rules/design.md': copied.replace('## Severity', '## Levels') }), 'design', { templatesDir: templates })
  assert.equal(cut.status, 'blocked')
  assert.ok(cut.blockers[0].includes('## Severity'))
})

test('missing tasks sections, dark values and set-but-missing paths are warnings', () => {
  const r = doctor(project({
    ...base,
    '.ux-ui-kit/config.json': { ...config, paths: { ...config.paths, audits: 'docs/audits' } },
    'docs/tasks.md': '| T1 | Find | ≤ 3 actions |\n',
    'docs/dl.md': '# DL\n## Colour\nink #111\nMissing themes: dark\n## Components\n',
    'tokens.css': ':root{--ink:#111}\n',
  }), 'design', { templatesDir: templates })
  const text = r.warnings.join('\n')
  for (const s of ['## Infrastructure screens', '## Surfaces', 'docs/dl.md has no dark values', 'tokens.css has no dark block', 'paths.audits points at docs/audits']) {
    assert.ok(text.includes(s), s)
  }
})

test('the dark check follows local @import in the tokens file', () => {
  const r = doctor(project({ ...base, 'tokens.css': '@import "./dark.css";\n:root{--ink:#111}\n', 'dark.css': '.dark{--ink:#eee}' }), 'ui-audit', { templatesDir: templates })
  assert.ok(!r.warnings.some((w) => w.includes('no dark block')))
})

test('sectionText and templateOnlySections ignore comments and whitespace', () => {
  const md = '## Who walks\n\n<!-- e.g. -->\nSay who.\n\n## How to run\n\n## Judgement rules\nmine\n'
  assert.equal(sectionText(md, '## Who walks'), 'Say who.')
  assert.equal(sectionText(md, '## Nope'), null)
  assert.deepEqual(templateOnlySections(md, '## Who walks\nSay   who.\n## Judgement rules\ntheirs'), ['## Who walks', '## How to run'])
})

test('cli: exit 1 and a next line when blocked, 0 when ready, 2 on an unknown skill', () => {
  const blocked = spawnSync('node', [bin, 'design', '--dir', project({})], { encoding: 'utf8' })
  assert.equal(blocked.status, 1)
  assert.match(blocked.stdout, /^design: BLOCKED/m)
  assert.match(blocked.stdout, /^next: run ux-ui-kit:ux-init$/m)
  const ready = spawnSync('node', [bin, 'design', '--dir', project(base)], { encoding: 'utf8' })
  assert.equal(ready.status, 0, ready.stdout)
  assert.match(ready.stdout, /^design: READY$/m)
  const bad = spawnSync('node', [bin, 'nope'], { encoding: 'utf8' })
  assert.equal(bad.status, 2)
  assert.match(bad.stderr, /unknown skill nope/)
})

test('cli: a skill blocked on another kit skill also reports that skill', () => {
  const dir = project({ ...base, 'docs/dl.md': '# DL\n## Colour\nink #111, dark ink #eee\nbreakpoint 768\n' })
  const r = spawnSync('node', [bin, 'design', '--dir', dir], { encoding: 'utf8' })
  assert.equal(r.status, 1)
  assert.match(r.stdout, /^design: BLOCKED/m)
  assert.match(r.stdout, /^components: READY/m)
  assert.match(r.stdout, /no uiLibrary: asked in step 0/)
})

test('two surfaces and no breakpoint in the design language is a warning', () => {
  const r = doctor(project({ ...base, 'docs/dl.md': '# DL\n## Colour\nink #111, dark ink #eee\n## Components\n' }), 'components', { templatesDir: templates })
  assert.ok(r.warnings.some((w) => w.includes('names no breakpoint between the 2 surfaces')))
})
