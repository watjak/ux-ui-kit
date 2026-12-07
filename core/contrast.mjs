// WCAG contrast on opaque hex colours, and a gate over CSS custom properties.

function rgb(hex) {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`not an opaque hex colour: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two opaque hex colours (1 to 21). */
export function contrast(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}

/** `--name: value` pairs inside the first match of `block` (its first group when it has one). */
export function cssTokens(css, block) {
  const m = block.exec(css)
  if (!m) return {}
  const body = m[1] ?? m[0]
  const out = {}
  for (const d of body.matchAll(/--([\w-]+)\s*:\s*([^;}]+?)\s*(?:;|(?=}))/g)) out[d[1]] = d[2]
  return out
}

const FLOOR = { text: 4.5, mark: 3 }

/** One message per pair below its floor (text 4.5, mark 3) or naming a missing token. */
export function checkPairs(tokens, pairs) {
  const errors = []
  for (const { fg, bg, kind } of pairs) {
    if (!Object.hasOwn(FLOOR, kind)) {
      errors.push(`${fg} on ${bg}: unknown kind ${kind}`)
      continue
    }
    const missing = [fg, bg].filter((k) => !(k in tokens))
    if (missing.length) {
      errors.push(`${fg} on ${bg}: missing token --${missing.join(', --')}`)
      continue
    }
    let ratio
    try {
      ratio = contrast(tokens[fg], tokens[bg])
    } catch (e) {
      errors.push(`${fg} on ${bg}: ${e.message}`)
      continue
    }
    const floor = FLOOR[kind]
    if (ratio < floor) errors.push(`${fg} on ${bg}: ${ratio.toFixed(2)} < ${floor} (${kind})`)
  }
  return errors
}
