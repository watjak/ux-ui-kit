// Keeps `walk` budgets in test code equal to the tasks.md table.

/** The id pattern as a whole-string test that keeps its own flags (an `i` flag still works). */
function anchored(idPattern) {
  return new RegExp(`^(?:${idPattern.source})$`, idPattern.flags.replace(/[gy]/g, ''))
}

/**
 * @param {{ path: string, text: string }[]} files
 * @param {{ idPattern: RegExp }} opts
 */
export function findWalks(files, { idPattern }) {
  const id = anchored(idPattern)
  const out = []
  for (const { path, text } of files) {
    const re = /\b(walk|walkOver)\(\s*(['"])([^'"]*)\2\s*,\s*(\d+)\s*,/g
    for (const m of text.matchAll(re)) {
      if (id.test(m[3])) out.push({ id: m[3], budget: Number(m[4]), over: m[1] === 'walkOver', path })
    }
  }
  return out
}

/**
 * Every `walk(` / `walkOver(` call that `findWalks` cannot read, as one error each: an id or a budget that is not a
 * literal (`walk(id, 3, …)`, `walk('T1', n, …)`), so no walk escapes the budget check. A call whose id is a literal
 * that does not match `idPattern` (a counter self-test such as `walk('self', 99, …)`) is not a task and is skipped.
 * @param {{ path: string, text: string }[]} files
 * @param {{ idPattern: RegExp }} opts
 */
export function unreadWalks(files, { idPattern }) {
  const id = anchored(idPattern)
  const errors = []
  for (const { path, text } of files) {
    // A declaration (`function walk(`) or a method (`x.walk(`) is not a call of the kit's walk.
    for (const m of text.matchAll(/(?<![\w.$])(?<!function\s+)(walk|walkOver)\(/g)) {
      const rest = text.slice(m.index + m[0].length)
      const lit = /^\s*(['"])([^'"]*)\1\s*,/.exec(rest)
      if (lit && !id.test(lit[2])) continue
      if (lit && /^\s*(\d+)\s*,/.test(rest.slice(lit[0].length))) continue
      const line = text.slice(0, m.index).split('\n').length
      errors.push(`${path}:${line}: ${m[1]}( needs a literal id and budget, as ${m[1]}('<id>', <number>, …)`)
    }
  }
  return errors
}

/** One readable error per problem; [] when tasks.md and the walks agree. */
export function checkSync(tasks, walks) {
  const errors = []
  for (const id of tasks.duplicates ?? []) errors.push(`${id}: appears in more than one row of the tasks table`)
  const plain = new Map()
  const overWalk = new Map()
  for (const w of walks) (w.over ? overWalk : plain).set(w.id, w)

  for (const w of walks) {
    if (!tasks.budgets.has(w.id)) {
      errors.push(`${w.id}: walked in ${w.path} but not in the tasks table`)
      continue
    }
    const b = tasks.budgets.get(w.id)
    if (b === null) errors.push(`${w.id}: walked in ${w.path} but its table row has no number`)
    else if (b !== w.budget) errors.push(`${w.id}: walk budget ${w.budget} in ${w.path} differs from the table's ${b}`)
  }
  for (const [id, w] of overWalk) {
    if (!tasks.over.has(id)) errors.push(`${id}: walkOver in ${w.path} but not listed under Over budget today`)
  }
  for (const id of tasks.over.keys()) {
    if (!tasks.budgets.has(id)) errors.push(`${id}: listed under Over budget today but not in the tasks table`)
    // An Over budget line is kept honest by its walkOver, which fails once the task fits.
    else if (!overWalk.has(id) && !plain.has(id)) errors.push(`${id}: listed under Over budget today but has no walkOver`)
  }
  for (const id of tasks.notWalked.keys()) {
    if (!tasks.budgets.has(id)) errors.push(`${id}: listed under Not walked yet but not in the tasks table`)
  }
  for (const [id, b] of tasks.budgets) {
    const inPlain = plain.has(id)
    const inOver = tasks.over.has(id)
    const inNot = tasks.notWalked.has(id)
    if (inPlain && inOver) {
      errors.push(`${id}: listed under Over budget today but walked with walk; use walkOver, or delete its Over budget line`)
      continue
    }
    // a walkOver plus its Over budget line is one place
    const places = [
      inPlain || (overWalk.has(id) && !inOver) ? 'a walk' : null,
      inOver ? 'Over budget today' : null,
      inNot ? 'Not walked yet' : null,
    ].filter(Boolean)
    if (b !== null && places.length === 0) errors.push(`${id}: has a budget (${b}) but sits in none of: a walk, Over budget today, Not walked yet`)
    if (places.length > 1) errors.push(`${id}: sits in more than one place (${places.join(', ')})`)
  }
  return errors
}
