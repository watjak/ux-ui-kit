#!/usr/bin/env node
// Prints the run log written by walk (UX_UI_KIT_RUNS) as a table in natural task order.
import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('usage: ux-budgets <runs-file>')
  process.exit(1)
}

let text
try {
  text = readFileSync(file, 'utf8')
} catch (e) {
  console.error(`ux-budgets: cannot read ${file} (${e.code ?? e.message}); usage: ux-budgets <runs-file>`)
  process.exit(2)
}

const collator = new Intl.Collator('en', { numeric: true })
const lines = text
  .split(/\r?\n/)
  .filter((l) => l.trim() !== '')
  .sort((a, b) => collator.compare(a.split('\t')[0], b.split('\t')[0]))

process.stdout.write(['task\tactions\tbudget', ...lines].join('\n') + '\n')
