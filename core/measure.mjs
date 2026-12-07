// Layout probe and its summary. `measurePage` runs inside a page (page.evaluate), so it closes over nothing:
// every helper it uses is declared in its own body. Metric definitions follow the first web project's measure spec.

/**
 * Measures the visible controls of the current page.
 * Reads `window.__UX_UI_KIT_FLOOR__` (touch-target floor in px, default 44) and `window.__UX_UI_KIT_NAV__`
 * (selector of a nav bar whose tab pairs are flagged, default `[data-ux-nav]`). A project may narrow what counts as a
 * control, for example to compare with the probe it used before: `window.__UX_UI_KIT_TARGETS__` replaces the control
 * selector, and `window.__UX_UI_KIT_LABELS__ = false` turns off measuring a hidden form control by its label.
 * A form control that is visually hidden (a box of 1 px or less, as in a styled switch or checkbox) is measured
 * by its largest visible `<label>`, the part a user clicks; the target then carries `via: 'label'`.
 */
export function measurePage() {
  const win = typeof window === 'undefined' ? {} : window
  const floor = typeof win.__UX_UI_KIT_FLOOR__ === 'number' ? win.__UX_UI_KIT_FLOOR__ : 44
  const navSel = win.__UX_UI_KIT_NAV__ || '[data-ux-nav]'
  const TARGETS =
    win.__UX_UI_KIT_TARGETS__ ||
    'button, a, [role=button], input, select, textarea, [role=switch], [role=tab], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=option], [role=checkbox], [role=radio]'
  const labels = win.__UX_UI_KIT_LABELS__ !== false
  // Form controls that a styled stand-in may replace on screen (the control itself is visually hidden).
  const FORM = 'input, select, textarea, [role=switch], [role=checkbox], [role=radio]'
  const W = document.documentElement.clientWidth
  // Visible to a user: rendered, not transparent, not sr-only (<= 1 px), not inert or aria-hidden, touching the
  // viewport horizontally, and not clipped away by an overflow:hidden/clip ancestor.
  const vis = (el) => {
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false
    if (el.closest('[inert], [aria-hidden=true]')) return false
    const r = el.getBoundingClientRect()
    if (r.width <= 1 || r.height <= 1) return false
    if (r.right <= 0 || r.left >= W) return false
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (!/hidden|clip/.test(s.overflowX + s.overflowY)) continue
      const c = a.getBoundingClientRect()
      const w = Math.min(r.right, c.right) - Math.max(r.left, c.left)
      const h = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top)
      if (w <= 1 || h <= 1) return false
    }
    return true
  }
  const nameOf = (el) =>
    (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.getAttribute('title') || el.tagName.toLowerCase())
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 24)
  // A rendered form control squeezed to 1 px or less (sr-only) is clicked through its label: measure the largest
  // visible one. With no visible label it stays unmeasured, like any hidden element.
  const standIn = (el) => {
    if (!labels) return null
    if (typeof el.matches !== 'function' || !el.matches(FORM)) return null
    const r = el.getBoundingClientRect()
    if (r.width > 1 && r.height > 1) return null
    if (!el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return null
    if (el.closest('[inert], [aria-hidden=true]')) return null
    const area = (l) => {
      const b = l.getBoundingClientRect()
      return b.width * b.height
    }
    return [...(el.labels ?? [])].filter(vis).sort((a, b) => area(b) - area(a))[0] ?? null
  }
  const boxes = [...document.querySelectorAll(TARGETS)].flatMap((el) => {
    const box = vis(el) ? el : standIn(el)
    if (!box) return []
    const r = box.getBoundingClientRect()
    const name = box === el ? nameOf(el) : nameOf(box)
    return [{ name, w: Math.round(r.width), h: Math.round(r.height), r, nav: !!el.closest(navSel), via: box === el ? undefined : 'label' }]
  })
  const targets = boxes.map(({ name, w, h, via }) => (via ? { name, w, h, via } : { name, w, h }))
  const underFloor = targets.filter((t) => t.w < floor || t.h < floor)
  // Two controls less than 8 px apart (gap between their boxes; overlapping or nested boxes are not pairs).
  const closePairs = []
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].r
      const b = boxes[j].r
      const dx = Math.max(a.left - b.right, b.left - a.right)
      const dy = Math.max(a.top - b.bottom, b.top - a.bottom)
      if (dx < 0 && dy < 0) continue
      const gap = Math.max(dx, dy)
      if (gap >= 0 && gap < 8) closePairs.push({ a: boxes[i].name, b: boxes[j].name, gap: Math.round(gap), nav: boxes[i].nav && boxes[j].nav })
    }
  }
  const smallText = []
  let left = Infinity
  let right = Infinity
  // The edge is where content (text, controls) starts and ends; a box as wide as the viewport is a bar, not content.
  const edgeOf = (r) => {
    if (r.width >= W - 1) return
    left = Math.min(left, r.left)
    right = Math.min(right, W - r.right)
  }
  const walker = document.createTreeWalker(document.body, 4 /* NodeFilter.SHOW_TEXT */)
  const range = document.createRange()
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = (n.textContent || '').trim()
    const p = n.parentElement
    if (!t || !p || !vis(p) || p.closest('script, style, noscript')) continue
    const fs = Number.parseFloat(getComputedStyle(p).fontSize)
    if (fs < 12) smallText.push({ text: t.slice(0, 24), fs })
    range.selectNodeContents(n)
    edgeOf(range.getBoundingClientRect())
  }
  for (const b of boxes) edgeOf(b.r)
  return {
    targets,
    underFloor,
    closePairs,
    smallText,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    // null = nothing to measure (n/a), not "not on the edge".
    edges: { left: Number.isFinite(left) ? Math.round(left) : null, right: Number.isFinite(right) ? Math.round(right) : null },
  }
}

/**
 * Totals over many route/viewport runs. Nav pairs are counted apart from closePairs. A run's `edges` counts when a
 * measured side is not `opts.edge` (default 16). Under-floor is recomputed from `data.targets` with `opts.touchFloor`
 * when targets are present, else read from `data.underFloor`.
 * A run whose page did not load (`status` set and not 200, `loadError` set, or a `targets` list with no control) is a `loadError`: counted in
 * `totals.loadErrors` and marked on its line, because its other numbers mean nothing.
 */
export function summarize(results, opts) {
  const floor = opts.touchFloor
  const edge = opts.edge ?? 16
  const rows = results.map((r) => {
    const d = r.data
    const under = Array.isArray(d.targets) ? d.targets.filter((t) => t.w < floor || t.h < floor) : (d.underFloor ?? [])
    const loadError = !!r.loadError || (r.status !== undefined && r.status !== 200) || (Array.isArray(d.targets) && d.targets.length === 0)
    const edgeOff = (d.edges.left !== null && d.edges.left !== edge) || (d.edges.right !== null && d.edges.right !== edge)
    return {
      r,
      under,
      close: d.closePairs.filter((p) => !p.nav),
      navPairs: d.closePairs.filter((p) => p.nav).length,
      small: d.smallText,
      overflow: !!d.overflow,
      edgeOff,
      loadError,
    }
  })
  const totals = { runs: rows.length, underFloor: 0, closePairs: 0, navPairs: 0, smallText: 0, overflow: 0, edges: 0, loadErrors: 0 }
  const at = (r) => `${r.route} ${r.viewport?.width ?? '?'}/${r.scale}/${r.theme}`
  const lines = []
  for (const x of rows) {
    totals.underFloor += x.under.length
    totals.closePairs += x.close.length
    totals.navPairs += x.navPairs
    totals.smallText += x.small.length
    totals.overflow += x.overflow ? 1 : 0
    totals.edges += x.edgeOff ? 1 : 0
    totals.loadErrors += x.loadError ? 1 : 0
    lines.push(
      `${at(x.r)} underFloor=${x.under.length} closePairs=${x.close.length} smallText=${x.small.length} overflow=${x.overflow ? 1 : 0} edges=${x.edgeOff ? `${x.r.data.edges.left}/${x.r.data.edges.right}` : 0}${x.loadError ? ' LOAD-ERROR (numbers mean nothing)' : ''}`,
    )
  }
  lines.push(
    `TOTALS over ${totals.runs} runs: underFloor=${totals.underFloor} closePairs=${totals.closePairs} smallText=${totals.smallText} overflow=${totals.overflow} edges=${totals.edges} (nav pairs left out: ${totals.navPairs})${totals.loadErrors ? ` LOAD ERRORS: ${totals.loadErrors}` : ''}`,
  )
  return { totals, lines }
}
