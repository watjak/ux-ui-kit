// A reference product's design values, normalised from designlang output plus the site's own CSS custom
// properties, community notes and official docs. Every value carries one evidence tag; precedence decides
// which value an id keeps, and the losers stay in `conflicts`. Nothing here fixes a value: oddities become flags.
import { readFileSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'

const MARKER = '/* Original Site Variables */'
const RANK = { site: 0, measured: 1, 'official-doc': 2, community: 3, inferred: 4 }
const DECL = /(--[\w-]+)\s*:\s*([^;{}]+?)\s*;/g

function declarations(text) {
  return [...text.matchAll(DECL)].map((m) => ({ name: m[1], value: m[2] }))
}

/** Custom properties the site itself declares: everything designlang lists after its marker comment. */
export function siteVariables(css) {
  const at = css.indexOf(MARKER)
  if (at < 0) return {}
  const out = {}
  for (const d of declarations(css.slice(at))) out[d.name] = d.value
  return out
}

/** Custom properties designlang generated itself (before the marker), duplicates kept, each with the
 * comment heading it sits under (`Ramp — primary (base is 600)`). */
export function generatedVariables(css) {
  const at = css.indexOf(MARKER)
  const out = []
  let section = ''
  for (const line of (at < 0 ? css : css.slice(0, at)).split('\n')) {
    const c = /^\s*\/\*\s*(.*?)\s*\*\/\s*$/.exec(line)
    if (c) section = c[1]
    for (const d of declarations(line)) out.push({ ...d, section })
  }
  return out
}

/** DTCG tokens as a flat list; `{a.b}` aliases resolved; composite values kept as objects. */
export function flattenDtcg(json) {
  const out = []
  const visit = (node, path) => {
    if (!node || typeof node !== 'object') return
    if ('$value' in node) return out.push({ path: path.join('.'), type: node.$type ?? '', value: node.$value, ext: node.$extensions })
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) visit(v, [...path, k])
  }
  visit(json, [])
  const byPath = new Map(out.map((t) => [t.path, t]))
  const resolve = (v, seen = new Set()) => {
    const m = typeof v === 'string' && /^\{(.+)\}$/.exec(v)
    if (!m || seen.has(m[1]) || !byPath.has(m[1])) return v
    seen.add(m[1])
    return resolve(byPath.get(m[1]).value, seen)
  }
  for (const t of out) t.value = resolve(t.value)
  return out
}

const COLOUR_VALUE = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\()/i

/** Group of a custom property, from its name first and its value second. */
export function groupOf(name, value) {
  const n = name.toLowerCase()
  const v = String(value).trim()
  if (/radius/.test(n)) return 'radius'
  if (/shadow|elevation/.test(n)) return 'shadow'
  if (/letter-?spacing|tracking/.test(n)) return 'tracking'
  if (/line-?height|leading/.test(n)) return 'leading'
  if (/weight/.test(n)) return 'weight'
  if (/duration|easing|ease|delay|transition/.test(n)) return 'motion'
  if (/z-?index|layer/.test(n)) return 'z'
  if (/breakpoint|screen-|-bp-/.test(n)) return 'breakpoint'
  if (/opacity|alpha/.test(n)) return 'opacity'
  if (/gradient/.test(n) || /gradient\(/i.test(v)) return 'gradient'
  if (/color|colour/.test(n) || COLOUR_VALUE.test(v)) return 'color'
  if (/font|text-size|type/.test(n)) return 'type'
  if (/space|spacing|gap|padding|margin|inset|gutter/.test(n) && /^-?[\d.]+(px|rem|em)?$/.test(v)) return 'space'
  return 'other'
}

function dtcgGroup(t) {
  const p = t.path.toLowerCase()
  if (t.type === 'color') return 'color'
  if (t.type === 'shadow') return 'shadow'
  if (t.type === 'duration' || t.type === 'cubicBezier') return 'motion'
  if (t.type === 'fontFamily' || /fontsize|fontfamily/.test(p)) return 'type'
  if (/radius/.test(p)) return 'radius'
  if (/spacing|space/.test(p)) return 'space'
  return groupOf(t.path, typeof t.value === 'string' ? t.value : '')
}

const COMPOSITE = { fontFamily: 'type', fontSize: 'type', fontWeight: 'weight', lineHeight: 'leading', letterSpacing: 'tracking' }

/** Plain designlang values, composites split into their parts. */
function designlangValues(tokens) {
  const out = []
  for (const t of flattenDtcg(tokens)) {
    if (t.value && typeof t.value === 'object') {
      for (const [k, v] of Object.entries(t.value)) if (COMPOSITE[k]) out.push({ path: `${t.path}.${k}`, group: COMPOSITE[k], value: String(v) })
    } else out.push({ path: t.path, group: dtcgGroup(t), value: String(t.value) })
  }
  return out
}

// --- comparing values ---

function norm(s) {
  return String(s).trim().toLowerCase().replace(/\s*,\s*/g, ',').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+/g, ' ')
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** An opaque or translucent sRGB colour as OKLab plus alpha, or null when the text is not one. */
export function parseColour(text) {
  const s = String(text).trim().toLowerCase()
  let rgb
  let alpha = 1
  const hex = /^#([0-9a-f]{3,8})$/.exec(s)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    if (h.length === 8) alpha = parseInt(h.slice(6, 8), 16) / 255
  } else {
    const fn = /^rgba?\(([^)]+)\)$/.exec(s)
    if (!fn) return null
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean)
    if (parts.length < 3 || parts.slice(0, 3).some((p) => p.endsWith('%'))) return null
    rgb = parts.slice(0, 3).map((p) => Number(p) / 255)
    if (parts[3] !== undefined) alpha = parts[3].endsWith('%') ? Number(parts[3].slice(0, -1)) / 100 : Number(parts[3])
    if ([...rgb, alpha].some(Number.isNaN)) return null
  }
  const [r, g, b] = rgb.map(srgbToLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const sh = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return {
    lab: [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * sh,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * sh,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * sh,
    ],
    alpha,
  }
}

function duration(s) {
  const m = /^(-?[\d.]+)(ms|s)$/.exec(norm(s))
  return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : null
}

function length(s) {
  const m = /^(-?[\d.]+)(px|rem)$/.exec(norm(s))
  return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null
}

const DEFAULTS = { deltaE: 2, px: 1, ms: 10 }

/** equal, near or different, with a short delta for anything not equal. Thresholds: ΔE (OKLab ×100), px, ms. */
export function compareValues(group, a, b, opts = {}) {
  const o = { ...DEFAULTS, ...opts }
  if (norm(a) === norm(b)) return { status: 'equal' }
  const ca = parseColour(a)
  const cb = parseColour(b)
  if (ca && cb) {
    const dE = Math.hypot(...ca.lab.map((x, i) => x - cb.lab[i])) * 100
    if (Math.abs(ca.alpha - cb.alpha) > 0.01) return { status: 'different', delta: `alpha ${ca.alpha.toFixed(2)} → ${cb.alpha.toFixed(2)}` }
    if (dE < 0.05) return { status: 'equal' }
    return { status: dE <= o.deltaE ? 'near' : 'different', delta: `ΔE ${dE.toFixed(1)}` }
  }
  for (const [parse, unit, tol] of [[duration, 'ms', o.ms], [length, 'px', o.px]]) {
    const x = parse(a)
    const y = parse(b)
    if (x !== null && y !== null) {
      const d = Math.abs(x - y)
      if (d < 1e-6) return { status: 'equal' }
      return { status: d <= tol ? 'near' : 'different', delta: `${+(y - x).toFixed(3)}${unit}` }
    }
  }
  return { status: 'different', delta: `${a} → ${b}` }
}

// --- normalise ---

const HEADING = /^primitive\.fontSize\.h([1-6])$/

/**
 * One Reference from whatever sources exist. `roles` maps a role name to an id (the skill decides it);
 * community and doc values reach an id only through it. Precedence applies within one id.
 */
export function normalize(input, source) {
  const { tokens, motion, css, roles = {}, community = {}, docs = [] } = input
  const flags = []
  const candidates = []
  const add = (c) => candidates.push(c)

  const site = css ? siteVariables(css) : {}
  if (!Object.keys(site).length) flags.push('no site variables')
  for (const [name, value] of Object.entries(site)) {
    add({ id: name, group: groupOf(name, value), value, sourceName: name, evidence: 'measured', rank: RANK.site, refs: [`site:${name}`] })
  }
  const siteList = candidates.slice()
  const covered = (group, value) => siteList.some((s) => s.group === group && compareValues(group, s.value, value).status === 'equal')

  if (css) {
    const gen = generatedVariables(css)
    const counts = new Map()
    for (const d of gen) counts.set(d.name, (counts.get(d.name) ?? 0) + 1)
    for (const [name, n] of counts) if (n > 1) flags.push(`duplicate ${name} (${n})`)
    for (const d of gen) {
      const ramp = /^Ramp\b/.test(d.section) && /^--color-([a-z]+)-(\d{2,3})$/.exec(d.name)
      if (ramp) add({ id: `ramp.${ramp[1]}-${ramp[2]}`, group: 'color', value: d.value, evidence: 'inferred', rank: RANK.inferred, refs: [`designlang:variables.css ${d.name}`] })
    }
    const malformed = css.split('\n').filter((l) => /^\s*[a-z][\w-]*\s*:/i.test(l) && !/^\s*--/.test(l)).length
    if (malformed) flags.push(`malformed lines skipped: ${malformed}`)
  }

  if (!tokens) flags.push('no design tokens')
  else {
    const flat = flattenDtcg(tokens)
    const h = {}
    for (const t of flat) {
      const m = HEADING.exec(t.path)
      if (m) h[m[1]] = t.value
    }
    for (let n = 1; n < 6; n++) {
      const a = length(h[n] ?? '')
      const b = length(h[n + 1] ?? '')
      if (a !== null && b !== null && b > a) flags.push(`fontSize h${n + 1} (${h[n + 1]}) > h${n} (${h[n]})`)
    }
    for (const t of designlangValues(tokens)) {
      if (covered(t.group, t.value)) continue
      add({ id: `${t.group}.${norm(t.value)}`, group: t.group, value: t.value, evidence: 'measured', rank: RANK.measured, refs: [`designlang:${t.path}`] })
    }
  }

  if (!motion) flags.push('no motion tokens')
  else {
    for (const [kind, entries] of [['duration', motion.duration], ['easing', motion.easing]]) {
      for (const [key, t] of Object.entries(entries ?? {})) {
        if (!t || typeof t.$value !== 'string' || covered('motion', t.$value)) continue
        const observed = kind === 'easing' || t.$extensions?.['designlang.observed'] === true
        const evidence = observed ? 'measured' : 'inferred'
        add({ id: `motion.${norm(t.$value)}`, group: 'motion', value: t.$value, evidence, rank: RANK[evidence], refs: [`designlang:motion.${kind}.${key}`] })
      }
    }
  }

  const unmatched = []
  const groupFor = (id, role, value) => candidates.find((c) => c.id === id)?.group ?? groupOf(role, value)
  for (const [role, value] of Object.entries(community)) {
    const id = roles[role]
    if (!id) {
      unmatched.push({ role, value })
      continue
    }
    add({ id, group: groupFor(id, role, value), value, evidence: 'community', rank: RANK.community, refs: [`community:${role}`] })
  }
  for (const d of docs) add({ id: d.id, group: d.group, value: d.value, evidence: 'official-doc', rank: RANK['official-doc'], refs: [d.ref] })

  const roleOf = Object.fromEntries(Object.entries(roles).map(([role, id]) => [id, role]))
  const byId = new Map()
  for (const c of candidates) byId.set(c.id, [...(byId.get(c.id) ?? []), c])
  const out = []
  const conflicts = []
  for (const [id, list] of byId) {
    list.sort((a, b) => a.rank - b.rank)
    const [best, ...rest] = list
    const kept = clean({ ...best, refs: [...best.refs] })
    if (roleOf[id]) kept.role = roleOf[id]
    const dropped = []
    for (const c of rest) {
      if (compareValues(best.group, best.value, c.value).status === 'different') dropped.push(clean(c))
      else kept.refs.push(...c.refs)
    }
    out.push(kept)
    if (dropped.length) conflicts.push({ id, kept, dropped })
  }
  if (!out.some((t) => t.group === 'breakpoint')) flags.push('no breakpoints')
  out.sort((a, b) => a.group.localeCompare(b.group) || a.id.localeCompare(b.id))
  return { source, tokens: out, conflicts, unmatched, flags }
}

function clean(c) {
  const { rank, ...rest } = c
  return rest
}

// --- diffs ---

function lookup(project, name) {
  return project[name] ?? project[name.replace(/^--/, '')] ?? project[`--${name}`]
}

const IMPORT = /@import\s+(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|"([^"]*)"|'([^']*)')/g

/** Local relative `@import` targets of a stylesheet (`./x.css`, `../x.css`, quoted or in url()); remote URLs and
 * package names (`@import "tailwindcss"`) are left out. Query and hash are dropped. */
export function cssImports(css) {
  const out = []
  for (const m of String(css).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(IMPORT)) {
    const spec = m.slice(1).find((x) => x !== undefined)
    if (/^\.\.?\//.test(spec)) out.push(spec.replace(/[?#].*$/, ''))
  }
  return out
}

/** Stylesheets in cascade order: each file after the local files it imports, each file once (a cycle stops). */
export function readCssTree(files, read = (f) => readFileSync(f, 'utf8')) {
  const seen = new Set()
  const out = []
  const visit = (file) => {
    const abs = resolvePath(file)
    if (seen.has(abs)) return
    seen.add(abs)
    const css = read(abs)
    for (const spec of cssImports(css)) visit(resolvePath(dirname(abs), spec))
    out.push({ file: abs, css })
  }
  for (const f of files) visit(f)
  return out
}

/** The first top-level `var(` in text, with its name, fallback (or undefined) and end index. */
function firstVar(text, from = 0) {
  const at = text.indexOf('var(', from)
  if (at < 0) return null
  let depth = 0
  let comma = -1
  for (let i = at + 3; i < text.length; i++) {
    const c = text[i]
    if (c === '(') depth++
    else if (c === ')' && --depth === 0) {
      const inner = text.slice(at + 4, i)
      const name = (comma < 0 ? inner : inner.slice(0, comma - at - 4)).trim()
      const fallback = comma < 0 ? undefined : text.slice(comma + 1, i).trim()
      return { at, end: i + 1, name, fallback }
    } else if (c === ',' && depth === 1 && comma < 0) comma = i
  }
  return null
}

/**
 * A value with every `var(--x)` and `var(--x, fallback)` replaced from `vars` (keys with or without `--`).
 * Returns `{ value }`, or `{ missing }` naming the first custom property that is not set (or, with
 * `cycle: true`, the one whose chain loops back on itself).
 */
export function resolveValue(value, vars, seen = []) {
  let text = String(value)
  let from = 0
  for (let v = firstVar(text, from); v; v = firstVar(text, from)) {
    const name = v.name.startsWith('--') ? v.name : `--${v.name}`
    let r
    if (seen.includes(name)) return { missing: name, cycle: true }
    const own = lookup(vars, name)
    if (own !== undefined) r = resolveValue(own, vars, [...seen, name])
    else if (v.fallback !== undefined) r = resolveValue(v.fallback, vars, seen)
    else r = { missing: name }
    if (r.missing) return r
    text = text.slice(0, v.at) + r.value + text.slice(v.end)
    from = v.at + r.value.length
  }
  return { value: text }
}

/** Each mapped project token against its reference id. Unmapped project tokens are the project's own.
 * `var()` chains resolve across `project` first; a chain that does not resolve is `unresolved`, never `different`. */
export function tokenDiff(project, ref, map, opts) {
  const ids = new Map(ref.tokens.map((t) => [t.id, t]))
  return Object.entries(map).map(([token, refId]) => {
    const declared = lookup(project, token)
    const theirs = ids.get(refId)
    if (declared === undefined || !theirs) return { token, refId, status: 'missing', project: declared, reference: theirs?.value }
    const r = resolveValue(declared, project, [token.startsWith('--') ? token : `--${token}`])
    const was = r.value !== undefined && r.value !== declared ? { declared } : {}
    if (r.missing) return { token, refId, status: 'unresolved', project: declared, reference: theirs.value, missing: r.missing, ...(r.cycle ? { cycle: true } : {}) }
    const { status, delta } = compareValues(theirs.group, theirs.value, r.value, opts)
    return { token, refId, status, project: r.value, ...was, reference: theirs.value, ...(delta ? { delta } : {}) }
  })
}

/** What changed between two runs on the same reference, by id. */
export function driftDiff(before, after) {
  const a = new Map(before.tokens.map((t) => [t.id, t]))
  const b = new Map(after.tokens.map((t) => [t.id, t]))
  const out = []
  for (const [id, t] of a) {
    const u = b.get(id)
    if (!u) out.push({ id, change: 'removed', from: t.value })
    else if (compareValues(t.group, t.value, u.value).status !== 'equal') out.push({ id, change: 'changed', from: t.value, to: u.value })
  }
  for (const [id, u] of b) if (!a.has(id)) out.push({ id, change: 'added', to: u.value })
  return out
}

/** Short lines for people and agents: counts by evidence and group, flags, conflicts, unmatched. */
export function summarizeReference(ref) {
  const count = (key) => {
    const m = {}
    for (const t of ref.tokens) m[t[key]] = (m[t[key]] ?? 0) + 1
    return Object.entries(m).map(([k, n]) => `${k} ${n}`).join(' · ')
  }
  return [
    `tokens: ${ref.tokens.length} (${count('evidence')})`,
    `groups: ${count('group')}`,
    `conflicts: ${ref.conflicts.length}${ref.conflicts.length ? ' — ' + ref.conflicts.slice(0, 5).map((c) => `${c.id} kept ${c.kept.value} over ${c.dropped.map((d) => `${d.value} (${d.evidence})`).join(', ')}`).join('; ') : ''}`,
    `unmatched: ${ref.unmatched.length}${ref.unmatched.length ? ' — ' + ref.unmatched.map((u) => `${u.role} ${u.value}`).join(', ') : ''}`,
    `flags: ${ref.flags.length ? ref.flags.join('; ') : 'none'}`,
  ]
}
