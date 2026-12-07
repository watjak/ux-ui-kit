// Tailwind rule packs. The regexes are the first project's (test/ui-ratchet.test.ts), kept identical so counts match.

/** Every `utility-[value]` whose value holds a number with a unit; variants (`max-[1100px]:`) do not count. */
function handValues(text) {
  const out = []
  for (const m of text.matchAll(
    /(?<![\w[-])!?(?:[\w-]+(?:-\[[^\]\s]*\])?:)*(-?[a-z][\w-]*-\[([^\]\s"'`]+)\])(?!:)/g,
  )) {
    if (/\d(px|rem|em|vh|vw|ms|s)(?![a-z])/.test(m[2])) out.push(m[1])
  }
  return out
}

/** Colour that skips the tokens: hex, `dark:`, or a Tailwind palette colour. */
function rawColourMatches(text) {
  const hex = text.match(/(?<![\w&])#[0-9a-fA-F]{6}\b/g) ?? []
  const dark = text.match(/(?<![\w-])dark:[\w-]+/g) ?? []
  const palette =
    text.match(
      /\b(?:bg|text|border|ring|fill|stroke|outline)-(?:red|blue|green|yellow|amber|orange|purple|violet|gray|slate|zinc|neutral|emerald|sky|indigo|pink|rose|teal|cyan|lime|fuchsia|stone)-\d{2,3}\b/g,
    ) ?? []
  return [...hex, ...dark, ...palette]
}

export const tailwindHandValues = { id: 'tailwindHandValues', mode: 'ratchet', find: handValues }
export const rawColours = { id: 'rawColours', mode: 'never', find: rawColourMatches }
