import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'

const script = new URL('../plugins/ux-ui-kit/skills/ux-gate/scripts/check-pr-body.mjs', import.meta.url).pathname

const FULL = `## Summary

Moves the save button.

## UX evidence

- **Personas and tasks:** PS1, PS2 · T4a, T6
- **Journey:** docs/ux/journeys/close-the-cycle.md
- **HIG:** Pf7, Fb2, St3
- **Budgets:**
  - T4a 2 / 2
  - T6 3 / 3
- **Measure:** before 12 under floor, 3 close pairs; after 10 under floor, 3 close pairs
- **Canvas:** none: the project has no canvas
`

function run(body) {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-gate-')), 'body.md')
  writeFileSync(file, body)
  return spawnSync('node', [script, file], { encoding: 'utf8' })
}

function without(label) {
  return FULL.split('\n').filter((l) => !l.includes(`**${label}:**`)).join('\n')
}

test('passes a body with every field', () => {
  const r = run(FULL)
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('fails a body missing the journey line and names journey', () => {
  const r = run(without('Journey'))
  assert.equal(r.status, 1)
  assert.match(r.stdout + r.stderr, /journey/i)
})

test('lists every missing field, not only the first', () => {
  const r = run(without('Journey').replace(/- \*\*Canvas:\*\*.*\n/, ''))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /journey/i)
  assert.match(r.stdout, /canvas/i)
})

test('fails HIG: none', () => {
  const r = run(FULL.replace('**HIG:** Pf7, Fb2, St3', '**HIG:** none: nothing visual'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /HIG/)
})

test('fails personas: none', () => {
  const r = run(FULL.replace('**Personas and tasks:** PS1, PS2 · T4a, T6', '**Personas and tasks:** none'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /personas/i)
})

test('fails a bare none without a reason', () => {
  const r = run(FULL.replace('none: the project has no canvas', 'none'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /canvas.*none: <why>/i)
})

test('fails measure without both before and after', () => {
  const r = run(FULL.replace(/\*\*Measure:\*\*.*/, '**Measure:** 10 under floor'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /measure/i)
})

test('accepts none with a reason for journey, budgets and measure', () => {
  const body = FULL.replace('docs/ux/journeys/close-the-cycle.md', 'none: one screen only')
    .replace(/\*\*Budgets:\*\*\n(\s+- .*\n)+/, '**Budgets:** none: no task changes its count\n')
    .replace(/\*\*Measure:\*\*.*/, '**Measure:** none: copy change only')
  const r = run(body)
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('an empty field counts as missing', () => {
  const r = run(FULL.replace('**Journey:** docs/ux/journeys/close-the-cycle.md', '**Journey:**'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /journey/i)
})

test('treats n/a, -, —, tbd and ไม่มี as none: refused for personas and HIG', () => {
  for (const word of ['n/a', 'N/A', '-', '—', 'tbd', 'TBD', 'ไม่มี']) {
    const r = run(
      FULL.replace('**Personas and tasks:** PS1, PS2 · T4a, T6', `**Personas and tasks:** ${word}`)
        .replace('**HIG:** Pf7, Fb2, St3', `**HIG:** ${word}`),
    )
    assert.equal(r.status, 1, word)
    assert.match(r.stdout, /personas and tasks may never be none/, word)
    assert.match(r.stdout, /HIG ids may never be none/, word)
  }
})

test('a placeholder without a reason fails a field that allows none', () => {
  for (const word of ['n/a', '-', '—', 'TBD', 'ไม่มี']) {
    const r = run(FULL.replace('docs/ux/journeys/close-the-cycle.md', word))
    assert.equal(r.status, 1, word)
    assert.match(r.stdout, /journey: a bare none needs a reason/, word)
  }
})

test('accepts none: reason, none — reason and none - reason', () => {
  for (const sep of [': ', ' — ', ' - ']) {
    const r = run(FULL.replace('none: the project has no canvas', `none${sep}the project has no canvas`))
    assert.equal(r.status, 0, `${sep}: ${r.stdout}`)
  }
})

test('a list of budget lines is not read as a none', () => {
  const r = run(FULL.replace(/\*\*Budgets:\*\*\n(\s+- .*\n)+/, '**Budgets:**\n  - n/a\n'))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /budget lines: a bare none/)
  assert.equal(run(FULL).status, 0)
})

test('accepts Thai labels for all six fields, with ก่อน/หลัง in measure', () => {
  const body = `- **persona และ task:** PS1 · T4a
- **เส้นทาง:** none — หน้าเดียว
- **กฎ HIG:** Pf7
- **งบ actions:** T4a 2 / 2
- **วัดก่อน/หลัง:** ก่อน 12 · หลัง 10
- **canvas:** ไม่มี: ไม่มี canvas
`
  const r = run(body)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const bad = run(body.replace('ก่อน 12 · หลัง 10', '10'))
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /measure/)
})

test('runs through a symlinked folder and still fails an empty body', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uxk-link-'))
  const link = join(dir, 'scripts')
  symlinkSync(dirname(script), link)
  const body = join(dir, 'body.md')
  writeFileSync(body, '')
  const r = spawnSync('node', [join(link, 'check-pr-body.mjs'), body], { encoding: 'utf8' })
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /missing: journey/)
})

test('a missing body file exits 2 with a one-line error', () => {
  const r = spawnSync('node', [script, join(tmpdir(), 'uxk-no-such-body.md')], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.equal(r.stderr.trim().split('\n').length, 1)
  assert.match(r.stderr, /cannot read/)
})

test('none words with trailing punctuation or words are still none for personas and HIG', () => {
  for (const word of ['none.', 'N/A.', 'tbd.', 'TBD!', 'none, later', 'n/a…', 'NONE?', 'ไม่มี.', '- n/a']) {
    const r = run(
      FULL.replace('**Personas and tasks:** PS1, PS2 · T4a, T6', `**Personas and tasks:** ${word}`)
        .replace('**HIG:** Pf7, Fb2, St3', `**HIG:** ${word}`),
    )
    assert.equal(r.status, 1, word)
    assert.match(r.stdout, /personas and tasks may never be none/, word)
    assert.match(r.stdout, /HIG ids may never be none/, word)
  }
})

test('a reason that is itself a none word is no reason', () => {
  for (const reason of ['none: n/a', 'none — tbd.', 'none - none', 'n/a: ไม่มี', 'none:']) {
    const r = run(FULL.replace('none: the project has no canvas', reason))
    assert.equal(r.status, 1, reason)
    assert.match(r.stdout, /canvas: a bare none needs a reason/, reason)
  }
})

test('a reasoned none may end in punctuation', () => {
  const r = run(FULL.replace('none: the project has no canvas', 'none: the project has no canvas.'))
  assert.equal(r.status, 0, r.stdout)
})

test('a value starting with "- " is a list item, not a none with a reason', () => {
  const r = run(FULL.replace('**Journey:** docs/ux/journeys/close-the-cycle.md', '**Journey:** - docs/ux/journeys/close-the-cycle.md'))
  assert.equal(r.status, 0, r.stdout)
})

test('the short Thai labels วัด and งบ count only at the start of a line', () => {
  const short = `- **persona และ task:** PS1 · T4a
- **เส้นทาง:** none — หน้าเดียว
- **กฎ HIG:** Pf7
- **canvas:** none: ไม่มี canvas
`
  const atStart = run(`${short}งบ: T4a 2 / 2
วัด： ก่อน 12 · หลัง 10
`)
  assert.equal(atStart.status, 0, atStart.stdout)
  const inList = run(`${short}- **งบ:** T4a 2 / 2
- วัด: ก่อน 12 · หลัง 10
`)
  assert.equal(inList.status, 1)
  assert.match(inList.stdout, /missing: budget lines/)
  assert.match(inList.stdout, /missing: measure/)
})

test('exits 2 with a usage line when no file is given', () => {
  const r = spawnSync('node', [script], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.match(r.stderr, /usage/i)
})

test('with id prefixes, the personas field must hold a persona id and a task id', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-gate-')), 'body.md')
  writeFileSync(file, FULL.replace('PS1, PS2 · T4a, T6', 'the owner · saving'))
  const r = spawnSync('node', [script, file, '--persona-prefix', 'PS', '--task-prefix', 'T'], { encoding: 'utf8' })
  assert.equal(r.status, 1)
  assert.match(r.stdout, /no persona id \(PS<number>\)/)
  assert.match(r.stdout, /no task id \(T<number>\)/)
  writeFileSync(file, FULL)
  assert.equal(spawnSync('node', [script, file, '--persona-prefix', 'PS', '--task-prefix', 'T'], { encoding: 'utf8' }).status, 0)
})

test('an id prefix is not matched inside another word (TOP1 is not T1)', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-gate-')), 'body.md')
  writeFileSync(file, FULL.replace('PS1, PS2 · T4a, T6', 'PS1 · TOP1'))
  const r = spawnSync('node', [script, file, '--task-prefix', 'T'], { encoding: 'utf8' })
  assert.equal(r.status, 1)
})

test('a none with a comma-separated reason passes; n/a. and none: n/a do not', () => {
  assert.equal(run(FULL.replace('none: the project has no canvas', 'none, the project has no canvas')).status, 0)
  for (const v of ['n/a.', 'none: n/a']) {
    const r = run(FULL.replace('none: the project has no canvas', v))
    assert.equal(r.status, 1, v)
    assert.match(r.stdout, /canvas: a bare none needs a reason/, v)
  }
})
