import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { measurePage, summarize } from '../core/measure.mjs'

const GLOBALS = ['document', 'window', 'getComputedStyle', 'NodeFilter']
afterEach(() => {
  for (const k of GLOBALS) delete globalThis[k]
})

const rect = (left, top, w, h) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h })

function control(name, r, extra = {}) {
  return {
    getAttribute: (a) => (a === 'aria-label' ? name : null),
    innerText: name,
    tagName: 'BUTTON',
    parentElement: null,
    checkVisibility: () => true,
    closest: () => null,
    getBoundingClientRect: () => r,
    ...extra,
  }
}

function install({ controls, texts = [], width = 360, scrollWidth = 360, floor }) {
  const body = { tagName: 'BODY' }
  const textNodes = texts.map((t) => ({ textContent: t.text, parentElement: t.el, rect: t.rect }))
  globalThis.NodeFilter = { SHOW_TEXT: 4 }
  globalThis.getComputedStyle = (el) => ({ overflowX: 'visible', overflowY: 'visible', fontSize: el.fontSize ?? '16px' })
  globalThis.document = {
    body,
    documentElement: { clientWidth: width, scrollWidth },
    querySelectorAll: () => controls,
    createTreeWalker: () => {
      let i = 0
      return { nextNode: () => (i < textNodes.length ? (globalThis.__cur = textNodes[i++]) : null) }
    },
    createRange: () => ({
      selectNodeContents(n) {
        this.n = n
      },
      getBoundingClientRect() {
        return this.n.rect
      },
    }),
  }
  globalThis.window = floor === undefined ? {} : { __UX_UI_KIT_FLOOR__: floor }
}

test('measurePage: a 40 px button is under the 44 floor, a 48 px one is not', () => {
  install({ controls: [control('small', rect(16, 0, 40, 40)), control('big', rect(16, 100, 48, 48))] })
  const m = measurePage()
  assert.deepEqual(m.underFloor, [{ name: 'small', w: 40, h: 40 }])
  assert.equal(m.targets.length, 2)
  assert.equal(m.overflow, false)
  assert.deepEqual(m.edges, { left: 16, right: 296 })
})

test('measurePage: the floor comes from window.__UX_UI_KIT_FLOOR__', () => {
  install({ controls: [control('mid', rect(16, 0, 46, 46))], floor: 48 })
  assert.equal(measurePage().underFloor.length, 1)
})

test('measurePage: close pairs under 8 px apart, nav pairs flagged, nested boxes ignored', () => {
  install({
    controls: [control('a', rect(16, 0, 50, 50)), control('b', rect(16, 54, 50, 50)), control('c', rect(16, 300, 50, 50)), control('d', rect(20, 304, 10, 10))],
  })
  const m = measurePage()
  assert.deepEqual(m.closePairs, [{ a: 'a', b: 'b', gap: 4, nav: false }])
})

test('measurePage: overflow, small text and a hidden control', () => {
  const p = control('p', rect(16, 0, 100, 20), { fontSize: '11px' })
  install({
    controls: [control('hidden', rect(16, 0, 50, 50), { checkVisibility: () => false })],
    texts: [{ text: 'tiny', el: p, rect: rect(16, 0, 100, 20) }],
    scrollWidth: 600,
  })
  const m = measurePage()
  assert.equal(m.targets.length, 0)
  assert.equal(m.overflow, true)
  assert.deepEqual(m.smallText, [{ text: 'tiny', fs: 11 }])
  assert.deepEqual(m.edges, { left: 16, right: 244 })
})

test('measurePage: nothing to measure gives null edges', () => {
  install({ controls: [] })
  assert.deepEqual(measurePage().edges, { left: null, right: null })
})

test('measurePage is self-contained: it serialises and runs without module scope', () => {
  install({ controls: [control('small', rect(16, 0, 43, 43))] })
  const copy = new Function(`return (${measurePage.toString()})`)()
  assert.equal(copy().underFloor.length, 1)
})

const rec = (route, data, extra = {}) => ({ route, viewport: { width: 360, height: 800 }, scale: 1, theme: 'light', data, ...extra })
const clean = { targets: [{ name: 'ok', w: 48, h: 48 }], underFloor: [], closePairs: [], smallText: [], overflow: false, edges: { left: 16, right: 16 } }

test('summarize counts each metric across routes; 43 px with floor 44 is under', () => {
  const results = [
    rec('/a', { ...clean, targets: [{ name: 'x', w: 43, h: 48 }, { name: 'y', w: 44, h: 44 }], underFloor: [] }),
    rec('/b', {
      ...clean,
      closePairs: [{ a: 'a', b: 'b', gap: 4, nav: false }, { a: 'n1', b: 'n2', gap: 2, nav: true }],
      smallText: [{ text: 't', fs: 11 }],
      overflow: true,
      edges: { left: 16, right: 20 },
    }),
    rec('/c', { ...clean, edges: { left: null, right: null } }),
  ]
  const { totals, lines } = summarize(results, { touchFloor: 44 })
  assert.deepEqual(totals, { runs: 3, underFloor: 1, closePairs: 1, navPairs: 1, smallText: 1, overflow: 1, edges: 1, loadErrors: 0 })
  assert.ok(lines.some((l) => l.includes('underFloor=1')))
  assert.ok(lines.some((l) => l.includes('/a')))
})

test('summarize falls back to data.underFloor when targets are absent', () => {
  const { totals } = summarize([rec('/a', { ...clean, targets: undefined, underFloor: [{ name: 'x', w: 30, h: 30 }] })], { touchFloor: 44 })
  assert.equal(totals.underFloor, 1)
})

// measurePage visibility filters. The fakes carry just what `vis` reads.
test('measurePage: aria-hidden, inert, sr-only, off-viewport and fully clipped controls are not measured', () => {
  const ariaHidden = control('aria', rect(16, 0, 50, 50), { closest: (s) => (s.includes('aria-hidden') ? {} : null) })
  const srOnly = control('sr', rect(16, 60, 1, 1))
  const offLeft = control('off-left', rect(-80, 0, 50, 50))
  const offRight = control('off-right', rect(360, 0, 50, 50))
  const clippedParent = { parentElement: null, getBoundingClientRect: () => rect(0, 0, 100, 20), clip: true }
  const clipped = control('clipped', rect(16, 200, 50, 50), { parentElement: clippedParent })
  const shown = control('shown', rect(16, 300, 48, 48))
  install({ controls: [ariaHidden, srOnly, offLeft, offRight, clipped, shown] })
  globalThis.getComputedStyle = (el) =>
    el.clip ? { overflowX: 'hidden', overflowY: 'hidden', fontSize: '16px' } : { overflowX: 'visible', overflowY: 'visible', fontSize: el.fontSize ?? '16px' }
  assert.deepEqual(measurePage().targets.map((t) => t.name), ['shown'])
})

test('measurePage: a pair inside the nav selector is flagged nav, one outside it is not', () => {
  const inNav = (name, r) => control(name, r, { closest: (s) => (s === '[data-ux-nav]' ? {} : null) })
  install({ controls: [inNav('t1', rect(0, 700, 80, 50)), inNav('t2', rect(84, 700, 80, 50)), control('x', rect(0, 100, 50, 50)), control('y', rect(54, 100, 50, 50))] })
  assert.deepEqual(measurePage().closePairs.map((p) => [p.a, p.b, p.nav]), [
    ['t1', 't2', true],
    ['x', 'y', false],
  ])
})

test('measurePage: a box as wide as the viewport is a bar and does not set the page edge', () => {
  install({ controls: [control('bar', rect(0, 0, 360, 50)), control('btn', rect(20, 100, 48, 48))] })
  assert.deepEqual(measurePage().edges, { left: 20, right: 292 })
})

test('summarize: a run that did not load (status, flag or no controls) is a load error', () => {
  const results = [
    rec('/ok', clean),
    rec('/404', clean, { status: 404 }),
    rec('/flag', clean, { loadError: true }),
    rec('/empty', { ...clean, targets: [] }),
  ]
  const { totals, lines } = summarize(results, { touchFloor: 44 })
  assert.equal(totals.loadErrors, 3)
  assert.equal(lines.filter((l) => l.includes('LOAD-ERROR')).length, 3)
  assert.match(lines.at(-1), /LOAD ERRORS: 3/)
  assert.doesNotMatch(summarize([rec('/ok', clean)], { touchFloor: 44 }).lines.join('\n'), /LOAD/)
})

test('measurePage: menu items, options and ARIA checkboxes are targets (a menu with only div menuitems is not empty)', () => {
  let asked = ''
  install({ controls: [control('item', rect(16, 0, 200, 32), { tagName: 'DIV' })], floor: 32 })
  const qsa = globalThis.document.querySelectorAll
  globalThis.document.querySelectorAll = (sel) => {
    asked = sel
    return qsa(sel)
  }
  const m = measurePage()
  for (const role of ['menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'checkbox', 'radio']) assert.ok(asked.includes(`[role=${role}]`), role)
  assert.ok(asked.includes('textarea'))
  assert.deepEqual(m.underFloor, [])
  assert.equal(summarize([rec('/menu', m)], { touchFloor: 32 }).totals.loadErrors, 0)
})

test('measurePage: a visually hidden switch input is measured by its visible label', () => {
  const label = control('Send reminders', rect(16, 10, 140, 21), { tagName: 'LABEL' })
  const hiddenLabel = control('sr label', rect(16, 40, 1, 1), { tagName: 'LABEL' })
  const sw = control('', rect(300, 10, 1, 1), { tagName: 'INPUT', innerText: '', getAttribute: () => null, matches: () => true, labels: [hiddenLabel, label] })
  const unlabelled = control('', rect(300, 60, 1, 1), { tagName: 'INPUT', getAttribute: () => null, matches: () => true, labels: [] })
  const plainSrButton = control('skip', rect(300, 90, 1, 1), { matches: () => false })
  const ariaHidden = control('', rect(300, 120, 1, 1), {
    tagName: 'INPUT',
    matches: () => true,
    labels: [label],
    closest: (s) => (s.includes('aria-hidden') ? {} : null),
  })
  install({ controls: [sw, unlabelled, plainSrButton, ariaHidden] })
  const m = measurePage()
  assert.deepEqual(m.targets, [{ name: 'Send reminders', w: 140, h: 21, via: 'label' }])
  assert.deepEqual(m.underFloor, [{ name: 'Send reminders', w: 140, h: 21, via: 'label' }])
})

test('measurePage: a visible input keeps its own box even when it has a label', () => {
  const label = control('Name', rect(16, 0, 300, 60), { tagName: 'LABEL' })
  install({ controls: [control('Name', rect(16, 20, 200, 40), { tagName: 'INPUT', matches: () => true, labels: [label] })] })
  assert.deepEqual(measurePage().targets, [{ name: 'Name', w: 200, h: 40 }])
})

test('measurePage: window.__UX_UI_KIT_TARGETS__ replaces the control selector', () => {
  let asked = null
  install({ controls: [control('a', rect(16, 0, 48, 48))] })
  const qsa = globalThis.document.querySelectorAll
  globalThis.document.querySelectorAll = (sel) => ((asked = sel), qsa(sel))
  measurePage()
  assert.match(asked, /textarea/)
  globalThis.window.__UX_UI_KIT_TARGETS__ = 'button, a'
  measurePage()
  assert.equal(asked, 'button, a')
})

test('measurePage: window.__UX_UI_KIT_LABELS__ = false leaves a hidden form control unmeasured', () => {
  const label = control('Send reminders', rect(16, 10, 140, 21), { tagName: 'LABEL' })
  const sw = control('', rect(300, 10, 1, 1), { tagName: 'INPUT', innerText: '', getAttribute: () => null, matches: () => true, labels: [label] })
  install({ controls: [sw] })
  globalThis.window.__UX_UI_KIT_LABELS__ = false
  assert.deepEqual(measurePage().targets, [])
})
