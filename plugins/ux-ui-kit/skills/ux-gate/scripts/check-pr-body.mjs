#!/usr/bin/env node
// Checks that a PR body carries the six UX-evidence fields.
// Usage: node check-pr-body.mjs <body-file> [--persona-prefix <PS>] [--task-prefix <T>]
// With the prefixes (the config's idPrefixes), the personas-and-tasks field must hold an id of each kind.
// Exit 0: every field present. Exit 1: prints one line per problem. Exit 2: usage or unreadable file.
//
// A field is a line `<Label>: <value>`, optionally as a list item and with the label in bold.
// Labels are English or Thai (see FIELDS). When the value is empty on that line, the indented or
// list lines right under it are the value.
// A none-like value (none, n/a, na, -, —, tbd, ไม่มี) is a none. A none is refused for personas and
// HIG ids; elsewhere it needs a reason: `none: <why>`, `none — <why>` or `none - <why>`.
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const FIELDS = [
  {
    key: 'personas and tasks',
    labels: ['personas and tasks', 'persona and task', 'personas', 'persona', 'persona และ task', 'personas และ tasks', 'persona และงาน', 'ผู้ใช้และงาน', 'ใครใช้'],
    noneAllowed: false,
  },
  { key: 'journey', labels: ['journey', 'journeys', 'เส้นทาง', 'เส้นทางผู้ใช้'], noneAllowed: true },
  { key: 'HIG ids', labels: ['hig ids', 'hig rules', 'hig', 'กฎ hig', 'รหัส hig', 'hig ที่ใช้'], noneAllowed: false },
  { key: 'budget lines', labels: ['budget lines', 'budgets', 'budget', 'งบ', 'งบ actions', 'งบขั้นตอน'], noneAllowed: true },
  {
    key: 'measure before/after',
    labels: ['measure before/after', 'measure totals', 'measure', 'วัดก่อน/หลัง', 'วัดก่อนหลัง', 'ผลวัด', 'วัด'],
    noneAllowed: true,
  },
  { key: 'canvas', labels: ['canvas board', 'canvas', 'บอร์ด canvas', 'แคนวาส'], noneAllowed: true },
]

// Label: any text up to the first colon (ASCII or full-width), without markdown emphasis characters.
const FIELD_LINE = /^\s*(?:[-*+]\s+)?(?:\*\*|__)?([^\s:：*_#|][^:：*_|]*?)(?:\*\*|__)?\s*[:：]\s*(?:\*\*|__)?\s*(.*)$/
// Labels short enough to collide with ordinary words: they count only at the very start of a line.
const SHORT_LABELS = ['วัด', 'งบ']
const NONE_WORDS = new Set(['none', 'n/a', 'na', 'tbd', 'ไม่มี', '-', '—', '–'])
const TRAILING = /[.!?,;:：…]+$/

function fieldOf(label, line) {
  const l = label.trim().replace(/\s+/g, ' ').toLowerCase()
  if (SHORT_LABELS.includes(l) && !new RegExp(`^${l}\\s*[:：]`).test(line)) return undefined
  return FIELDS.find((f) => f.labels.includes(l))
}

/** Trims, drops trailing punctuation and lowercases. */
function normalise(value) {
  return value.trim().replace(TRAILING, '').trim().toLowerCase()
}

/**
 * Reads a value as a none. Returns `null` when it is not one, else `{ reason }` where `reason` is
 * empty unless a real reason (not just another none word) follows the none word.
 */
export function readNone(value) {
  let v = value.trim()
  if (/^[-*+]\s+/.test(v)) v = v.replace(/^[-*+]\s+/, '') // a list item, not `- <reason>`
  v = normalise(v)
  const m = /^(\S+?)(?=$|[\s,;:：—–]|\s-)(.*)$/.exec(v)
  const first = m ? normalise(m[1]) : v
  if (!NONE_WORDS.has(first)) return null
  const rest = normalise((m ? m[2] : '').replace(/^[\s,;:：—–-]+/, ''))
  // A reason that is only a none word (`none: n/a`) is no reason; `ไม่มี canvas` ("no canvas") is one.
  return { reason: NONE_WORDS.has(rest) ? '' : rest }
}

/** Returns `{ key: value }` for every field label found in `text` (first occurrence wins). */
export function readFields(text) {
  const lines = text.split(/\r?\n/)
  const found = {}
  for (let i = 0; i < lines.length; i++) {
    const m = FIELD_LINE.exec(lines[i])
    const field = m && fieldOf(m[1], lines[i])
    if (!field || field.key in found) continue
    let value = m[2].trim()
    if (!value) {
      const more = []
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j]
        if (!/^\s+\S/.test(next)) break
        const n = FIELD_LINE.exec(next)
        if (n && fieldOf(n[1], next)) break
        more.push(next.trim().replace(/^[-*+]\s+/, ''))
      }
      value = more.join(' ').trim()
    }
    found[field.key] = value
  }
  return found
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Returns one message per problem; an empty list means the body passes. */
export function checkPrBody(text, { personaPrefix, taskPrefix } = {}) {
  const found = readFields(text)
  const problems = []
  for (const field of FIELDS) {
    const value = found[field.key]
    if (value === undefined || value === '') {
      problems.push(`missing: ${field.key}`)
      continue
    }
    const none = readNone(value)
    if (none) {
      if (!field.noneAllowed) problems.push(`${field.key} may never be none`)
      else if (!none.reason) problems.push(`${field.key}: a bare none needs a reason (none: <why>)`)
      continue
    }
    if (field.key === 'personas and tasks') {
      for (const [kind, prefix] of [['persona', personaPrefix], ['task', taskPrefix]]) {
        if (prefix && !new RegExp(`(?<![A-Za-z0-9])${escapeRe(prefix)}\\d+[a-z]?(?![A-Za-z0-9])`).test(value))
          problems.push(`personas and tasks: no ${kind} id (${prefix}<number>) found`)
      }
    }
    if (field.key === 'measure before/after') {
      const before = /\bbefore\b|ก่อน/i.test(value)
      const after = /\bafter\b|หลัง/i.test(value)
      if (!(before && after)) problems.push('measure before/after: give the totals before and after')
    }
  }
  return problems
}

function main(argv) {
  const args = argv.slice(2)
  const opts = {}
  const rest = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--persona-prefix') opts.personaPrefix = args[++i]
    else if (args[i] === '--task-prefix') opts.taskPrefix = args[++i]
    else rest.push(args[i])
  }
  const file = rest[0]
  if (!file) {
    process.stderr.write('usage: check-pr-body.mjs <body-file> [--persona-prefix <PS>] [--task-prefix <T>]\n')
    return 2
  }
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch (e) {
    process.stderr.write(`check-pr-body: cannot read ${file} (${e.code ?? e.message}); usage: check-pr-body.mjs <body-file>\n`)
    return 2
  }
  const problems = checkPrBody(text, opts)
  if (problems.length) {
    process.stdout.write(`PR body is missing UX evidence:\n${problems.map((p) => `- ${p}`).join('\n')}\n`)
    return 1
  }
  return 0
}

function isMain() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isMain()) process.exitCode = main(process.argv)
