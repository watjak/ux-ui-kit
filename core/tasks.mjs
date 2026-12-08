// Parser for a project's tasks.md: budgets table, "Over budget today", "Not walked yet".
// Tables under "Surfaces" and "Infrastructure screens" start with task ids too and are not budgets.

const COUNT = /(?:≤\s*)?(\d+)\s+actions?\b/

/** First "N action(s)" in a budget cell, or null when the cell has none. */
export function firstActions(cell) {
  const m = COUNT.exec(cell)
  return m ? Number(m[1]) : null
}

function anchored(idPattern) {
  return new RegExp(`^(?:${idPattern.source})$`, idPattern.flags.replace(/[gy]/g, ''))
}

function splitRow(line) {
  const t = line.trim()
  if (!t.startsWith('|') || !t.endsWith('|')) return null
  return t
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((c) => c.trim())
}

/**
 * @param {string} md
 * @param {{ idPattern: RegExp }} opts
 */
export function parseTasks(md, { idPattern }) {
  const id = anchored(idPattern)
  const budgets = new Map()
  const over = new Map()
  const notWalked = new Map()
  const duplicates = []
  let section = null
  let skipTables = false
  for (const line of md.split(/\r?\n/)) {
    const h = /^##\s+(.*)$/.exec(line)
    if (h) {
      const title = h[1].trim().toLowerCase()
      section = title.startsWith('over budget') ? over : title.startsWith('not walked') ? notWalked : null
      skipTables = title.startsWith('surfaces') || title.startsWith('infrastructure')
      continue
    }
    const cells = splitRow(line)
    if (cells && !skipTables && cells.length >= 2 && id.test(cells[0])) {
      if (budgets.has(cells[0])) duplicates.push(cells[0])
      budgets.set(cells[0], firstActions(cells[cells.length - 1]))
      continue
    }
    if (section) {
      const item = /^\s*[-*]\s+([^\s:]+):\s*(.*)$/.exec(line)
      if (item && id.test(item[1])) section.set(item[1], item[2].trim())
    }
  }
  return { budgets, over, notWalked, duplicates }
}
