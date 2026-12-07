// The ratchet: a file may not gain a finding of a rule pack. Baselines only go down.
export { tailwindHandValues, rawColours } from './packs/tailwind.mjs'

/** Runs every pack over every file: { path: { packId: findings[] } }. */
export function scan(files, packs) {
  const out = {}
  for (const { path, text } of files) {
    out[path] = {}
    for (const p of packs) out[path][p.id] = p.find(text)
  }
  return out
}

const count = (scanned, path, packId) => scanned[path]?.[packId]?.length ?? 0

/**
 * Problems with a structured `kind`: `over` (a file above its baseline), `new` (a new non-zero file) or
 * `stale` (a baseline above the real count: lower it). `message` is the text `compareBaseline` returns.
 */
export function compareBaselineDetailed(baseline, scanned, packId) {
  const errors = []
  const paths = new Set([...Object.keys(baseline), ...Object.keys(scanned)])
  for (const path of [...paths].sort()) {
    const n = count(scanned, path, packId)
    const allowed = baseline[path]
    if (allowed === undefined) {
      if (n > 0) errors.push({ kind: 'new', path, count: n, allowed: 0, message: `${path}: new file with ${n} (allowed 0)` })
    } else if (n > allowed) {
      errors.push({ kind: 'over', path, count: n, allowed, message: `${path}: ${n} > ${allowed}` })
    } else if (n < allowed) {
      errors.push({ kind: 'stale', path, count: n, allowed, message: `${path}: ${n} < ${allowed}, lower the baseline` })
    }
  }
  return errors
}

/** Errors: a file above its baseline, a new non-zero file, or a baseline above the real count. */
export function compareBaseline(baseline, scanned, packId) {
  return compareBaselineDetailed(baseline, scanned, packId).map((e) => e.message)
}

/** Baseline from the real counts: only non-zero files, sorted by path. */
export function updateBaseline(scanned, packId) {
  return Object.fromEntries(
    Object.keys(scanned)
      .map((p) => [p, count(scanned, p, packId)])
      .filter(([, n]) => n > 0)
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}
