import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrast, cssTokens, checkPairs } from '../core/contrast.mjs'

test('contrast of black on white is 21', () => {
  assert.ok(Math.abs(contrast('#000000', '#ffffff') - 21) < 1e-9)
})

test('contrast of #777 on white is about 4.48', () => {
  const c = contrast('#777777', '#ffffff')
  assert.ok(c > 4.47 && c < 4.49, String(c))
})

test('cssTokens reads one block', () => {
  const css = ':root { --a: #111111; --b: #fff; }\n.dark { --a: #eeeeee; }'
  assert.deepEqual(cssTokens(css, /:root\s*\{([^}]*)\}/), { a: '#111111', b: '#fff' })
  assert.deepEqual(cssTokens(css, /\.nope\s*\{([^}]*)\}/), {})
})

test('checkPairs: text floor 4.5, mark floor 3, missing token', () => {
  const tokens = { fg: '#777777', bg: '#ffffff', low: '#8a8a8a', ok: '#767676' }
  assert.equal(checkPairs(tokens, [{ fg: 'fg', bg: 'bg', kind: 'text' }]).length, 1)
  assert.deepEqual(checkPairs(tokens, [{ fg: 'ok', bg: 'bg', kind: 'text' }]), [])
  assert.deepEqual(checkPairs(tokens, [{ fg: 'low', bg: 'bg', kind: 'mark' }]), [])
  assert.match(checkPairs(tokens, [{ fg: 'nope', bg: 'bg', kind: 'text' }])[0], /missing token --nope/)
})

test('checkPairs flags a text pair at 4.4 and passes a mark pair at 3.1', () => {
  // #787878 on white is about 4.4; #949494 on white is about 3.03, #8f8f8f about 3.3
  const t = { w: '#ffffff', a: '#787878', b: '#919191' }
  const ra = contrast(t.a, t.w)
  const rb = contrast(t.b, t.w)
  assert.ok(ra > 4.3 && ra < 4.5, String(ra))
  assert.ok(rb > 3 && rb < 3.4, String(rb))
  assert.equal(checkPairs(t, [{ fg: 'a', bg: 'w', kind: 'text' }]).length, 1)
  assert.deepEqual(checkPairs(t, [{ fg: 'b', bg: 'w', kind: 'mark' }]), [])
})

test('checkPairs: an unknown kind is an error, never a silent pass', () => {
  const tokens = { fg: '#ffffff', bg: '#ffffff' }
  assert.deepEqual(checkPairs(tokens, [{ fg: 'fg', bg: 'bg', kind: 'txt' }]), ['fg on bg: unknown kind txt'])
  assert.deepEqual(checkPairs(tokens, [{ fg: 'fg', bg: 'bg', kind: 'toString' }]), ['fg on bg: unknown kind toString'])
})

test('cssTokens reads a Tailwind v4 @theme block', () => {
  const css = '@import "tailwindcss";\n@theme {\n  --color-ink: #061b31;\n  --radius-card: 12px;\n}\n'
  assert.deepEqual(cssTokens(css, /@theme\s*\{([^}]*)\}/), { 'color-ink': '#061b31', 'radius-card': '12px' })
})
