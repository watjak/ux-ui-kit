import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { SKELETON } from '../core/config.mjs'

const root = new URL('../plugins/ux-ui-kit/', import.meta.url).pathname
const skillsDir = join(root, 'skills')
const SKILLS = ['ux-audit', 'ui-audit', 'design', 'ux-gate', 'design-language', 'ux-init', 'components']
const RULED = ['ux-audit', 'ui-audit', 'design']
const THAI = /[฀-๿]/
// Project words a generic skill must not carry. Latin words match whole words, case as written.
const BANNED = [/\bNoina\b/, /\bTimeDeck\b/, /\bLINE\b/, /\bLIFF\b/, /น้อง/, /แมว/]

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  )
}

function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text)
  assert.ok(m, 'SKILL.md opens with a frontmatter block')
  const fields = {}
  for (const line of m[1].split('\n')) {
    const f = /^(\w+):\s*(.*)$/.exec(line)
    if (f) fields[f[1]] = f[2].replace(/^"(.*)"$/, '$1')
  }
  return fields
}

const skill = (name) => readFileSync(join(skillsDir, name, 'SKILL.md'), 'utf8')

for (const name of SKILLS) {
  test(`${name}: frontmatter has its bare name and a description with a Thai trigger`, () => {
    const fm = frontmatter(skill(name))
    assert.equal(fm.name, name)
    assert.ok(fm.description, 'description is set')
    assert.ok(fm.description.length <= 1024, 'description fits 1024 characters')
    assert.match(fm.description, /^Use when/)
    assert.match(fm.description, THAI)
  })
}

test('no skill file names a project', () => {
  for (const file of files(skillsDir)) {
    const text = readFileSync(file, 'utf8')
    for (const word of BANNED) {
      assert.doesNotMatch(text, word, `${relative(root, file)} contains ${word}`)
    }
  }
})

for (const name of RULED) {
  test(`${name}: reads the config and its rule file, and stops when either is missing`, () => {
    const text = skill(name)
    assert.ok(text.includes('.ux-ui-kit/config.json'), 'names the config file')
    assert.ok(text.includes(`.ux-ui-kit/rules/${name}.md`), 'names its rule file')
    assert.ok(text.includes(`requireRules('.', '${name}')`), 'gives the requireRules check')
    assert.match(text, /run ux-init/)
    assert.match(text, /\bstop\b/i)
    for (const heading of SKELETON) assert.ok(text.includes(heading), `names ${heading}`)
  })

  test(`${name}: its rule template has the six skeleton headings in order`, () => {
    const file = join(root, 'templates', 'rules', `${name}.md`)
    assert.ok(existsSync(file), `templates/rules/${name}.md exists`)
    const lines = readFileSync(file, 'utf8').split('\n').map((l) => l.trim())
    const at = SKELETON.map((h) => lines.indexOf(h))
    assert.ok(at.every((i) => i >= 0), 'every heading present')
    assert.deepEqual([...at].sort((a, b) => a - b), at, 'headings in skeleton order')
  })
}

test('ux-gate reads the config and points at its script', () => {
  const text = skill('ux-gate')
  assert.ok(text.includes('.ux-ui-kit/config.json'))
  assert.match(text, /run ux-init/)
  assert.ok(text.includes('scripts/check-pr-body.mjs'))
})

test('the skills state the precedence order', () => {
  for (const name of SKILLS) {
    assert.match(skill(name), /AGENTS\.md.*CLAUDE\.md|CLAUDE\.md.*AGENTS\.md/, `${name} names the project files first`)
  }
})

test('ux-audit keeps the stress walks and the script-workaround check, with template prompts', () => {
  const text = skill('ux-audit')
  for (const s of ['Heavy-data walk', 'Slow-device walk', 'works around']) assert.ok(text.includes(s), s)
  const tpl = readFileSync(join(root, 'templates', 'rules', 'ux-audit.md'), 'utf8')
  for (const s of ['heavy-data walk', 'slow-device walk', 'work around']) assert.ok(tpl.includes(s), s)
})

test('design keeps the words step: buttons name the result, glossary entry in the same change', () => {
  const text = skill('design')
  assert.ok(text.includes('paths.glossary'))
  assert.match(text, /Buttons name the result/)
  assert.match(text, /new concept gets its glossary\s+entry in the same change/)
  assert.ok(readFileSync(join(root, 'templates', 'rules', 'design.md'), 'utf8').includes('glossary'))
})

// Wordings the pressure scenarios showed tempt an agent to run on generic defaults.
const FALLBACK = [/\brefine/i, /without it these are the defaults/i, /generic P1–P4 otherwise/i, /generic defaults/i]

for (const name of RULED) {
  test(`${name}: urgency never waives the pre-check, and no wording offers a fallback`, () => {
    const text = skill(name)
    assert.match(text, /Urgency never waives/)
    for (const word of ['ด่วน', 'skip steps', 'just do it']) assert.ok(text.includes(word), word)
    for (const phrase of FALLBACK) assert.doesNotMatch(text, phrase)
  })

  test(`${name}: names the remedy and makes reading the headings the check`, () => {
    const text = skill(name)
    assert.ok(text.includes(`templates/rules/${name}.md`), 'names the template to copy')
    assert.match(text, /or run ux-init/)
    assert.match(text, /check its headings yourself/)
    assert.match(text, /convenience and never replaces reading the file/)
  })
}

for (const name of [...RULED]) {
  test(`${name}: states the P1 floor the rule file cannot lower`, () => {
    const text = skill(name)
    assert.match(text, /P1 floor/)
    assert.match(text, /never grade[sd]? (?:such a finding|a P1)[^.]*lower|never grades a P1 lower/i)
  })
}

test('the rule templates say a kit P1 is never graded lower', () => {
  for (const name of RULED) {
    const text = readFileSync(join(root, 'templates', 'rules', `${name}.md`), 'utf8')
    const severity = text.slice(text.indexOf('## Severity'), text.indexOf('## Output contract'))
    assert.match(severity, /never (?:graded|grade)[^.]*lower|never graded below P1/i, `${name} template`)
  }
})

test('design-language reads the config and the design rule file, and stops without them', () => {
  const text = skill('design-language')
  for (const s of ['.ux-ui-kit/config.json', '.ux-ui-kit/rules/design.md', "requireRules('.', 'design')"]) assert.ok(text.includes(s), s)
  assert.match(text, /run ux-init/)
  assert.match(text, /\bstop\b/i)
  assert.match(text, /Urgency never waives/)
})

test('design-language pins designlang, uses ux-reference, and tags every value', () => {
  const text = skill('design-language')
  for (const s of ['designlang@13.4.1', 'ux-reference normalize', 'ux-reference diff', 'ux-reference drift', 'roles.json', 'map.json', 'reference.json']) {
    assert.ok(text.includes(s), s)
  }
  for (const tag of ['measured', 'official-doc', 'community', 'inferred']) assert.ok(text.includes(`\`${tag}\``), tag)
  assert.match(text, /never a (?:project )?dependency/i)
})

test('design-language keeps reference assets out and asks at most three questions', () => {
  const text = skill('design-language')
  assert.match(text, /logos?, photo/i)
  assert.match(text, /font files?/i)
  assert.ok(text.includes('raw/') && text.includes('shots/'), 'names the ignored folders')
  assert.match(text, /at most three questions/i)
  assert.match(text, /confirm(?:ed)? by (?:a |this project's )?walk/i)
})

test('ux-init writes config and rule files from the templates, marks guesses, never overwrites', () => {
  const text = skill('ux-init')
  for (const s of ['.ux-ui-kit/config.json', 'templates/rules/', '(assumed)', '.gitignore', '.ux-ui-kit/runs/']) assert.ok(text.includes(s), s)
  for (const h of SKELETON) assert.ok(text.includes(h), h)
  assert.match(text, /never overwrites?/i)
  assert.match(text, /at most three questions/i)
})

test('ui-audit reads a reference diff when the project has one', () => {
  const text = skill('ui-audit')
  assert.ok(text.includes('ux-reference diff'))
  assert.match(text, /R-REF/)
})

for (const name of ['design-language', 'ux-init', 'components']) {
  test(`${name}: stays short`, () => {
    assert.ok(skill(name).split('\n').length <= 150, `${name} is over 150 lines`)
  })
}

test('adapter READMEs name no private project', () => {
  const adapters = join(root, 'adapters')
  for (const name of readdirSync(adapters)) {
    const readme = join(adapters, name, 'README.md')
    if (!existsSync(readme)) continue
    const text = readFileSync(readme, 'utf8')
    for (const word of BANNED) assert.ok(!word.test(text), `${name}/README.md names ${word}`)
    assert.ok(!/NOINA|TIMEDESK/.test(text), `${name}/README.md names a private project`)
  }
})

test('components reads config, rule file and design language, and stops without them', () => {
  const text = skill('components')
  for (const s of ['.ux-ui-kit/config.json', '.ux-ui-kit/rules/design.md', "requireRules('.', 'design')", 'paths.designLanguage']) assert.ok(text.includes(s), s)
  assert.match(text, /run ux-init/)
  assert.match(text, /\bstop\b/i)
  assert.match(text, /Urgency never waives/)
})

test('components inventories shared parts, maps them to the library, and builds the gallery', () => {
  const text = skill('components')
  assert.match(text, /two or more/)
  for (const s of ['use as is', 'wrap', 'build', 'uiLibrary', 'paths.components', 'componentPrefix', 'gallery', 'not built', 'Candidates']) assert.ok(text.includes(s), s)
  assert.match(text, /shell or layout/)
  assert.doesNotMatch(frontmatter(text).description, /: plans|maps each|builds the gallery/, 'description names triggers, not the workflow')
  for (const state of ['hover', 'focus', 'active', 'disabled', 'loading', 'error', 'empty', 'long text', 'narrow']) assert.ok(text.includes(state), state)
})

test('design asks the owner per surface, allows infrastructure screens, and writes a Decisions table', () => {
  const text = skill('design')
  assert.ok(text.includes('## Infrastructure screens'))
  assert.match(text, /Ask the\s+owner; never choose for them/)
  assert.ok(text.includes('## Decisions'))
  for (const s of ['`owner`', '`rule:<id>`', '`reference:<id>`', '`agent`']) assert.ok(text.includes(s), s)
  assert.ok(text.includes('ux-ui-kit:components'))
  assert.ok(text.includes('## Surfaces'), 'surface answer is written once to the tasks file')
  assert.match(text, /one message/)
  assert.match(text, /counts once, against the first task of a session/)
})

test('ux-gate checks the Decisions table, ux-init proposes infrastructure screens', () => {
  assert.ok(skill('ux-gate').includes('## Decisions'))
  const init = skill('ux-init')
  assert.ok(init.includes('## Infrastructure screens'))
  assert.ok(init.includes('uiLibrary'))
})

test('components links a per-library reference that covers the five questions', () => {
  assert.ok(skill('components').includes('references/ui-libraries.md'))
  const ref = readFileSync(join(skillsDir, 'components', 'references', 'ui-libraries.md'), 'utf8')
  for (const lib of ['## Nuxt UI', '## shadcn/ui', '## MUI', '## Vuetify', '## `none`']) assert.ok(ref.includes(lib), lib)
  for (const q of ['- **Detect**', '- **Theme**', '- **Sizes and defaults**', '- **Parts**', '- **Gallery**']) {
    assert.equal(ref.split(q).length - 1, 4, `${q} in each of the four libraries`)
  }
  assert.match(ref, /Checked against/)
})

test('every skill runs ux-doctor first; BLOCK stops, WARN goes to the owner', () => {
  for (const name of ['ux-audit', 'ui-audit', 'design', 'components', 'design-language', 'ux-gate']) {
    const text = skill(name)
    assert.ok(text.includes(`ux-doctor ${name}`), `${name} runs ux-doctor ${name}`)
    assert.match(text, /`BLOCK` line stops you/, name)
    assert.match(text, /never replaces reading the files/, name)
  }
  assert.ok(skill('ux-init').includes('ux-doctor'))
})
