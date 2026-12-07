export interface Control {
  name: string
  w: number
  h: number
  /** Set when a visually hidden form control was measured by its visible label. */
  via?: 'label'
}
export interface ClosePair {
  a: string
  b: string
  gap: number
  nav: boolean
}
export interface PageMeasure {
  /** Every visible control with its size in px. */
  targets: Control[]
  underFloor: Control[]
  closePairs: ClosePair[]
  smallText: { text: string; fs: number }[]
  overflow: boolean
  /** Distance from the viewport edge to the content, in px; null when there is nothing to measure. */
  edges: { left: number | null; right: number | null }
}
export interface MeasureRun {
  route: string
  viewport: { width: number; height: number }
  scale: number
  theme: string
  data: PageMeasure
  /** HTTP status of the page load; anything but 200 marks the run as a load error. */
  status?: number
  /** Set when the page failed to load another way. */
  loadError?: boolean
}
/**
 * Self-contained: safe to pass to `page.evaluate`. Reads `window.__UX_UI_KIT_FLOOR__` (default 44), `window.__UX_UI_KIT_NAV__`,
 * and optionally `window.__UX_UI_KIT_TARGETS__` (control selector) and `window.__UX_UI_KIT_LABELS__` (`false`: no label stand-ins).
 */
export function measurePage(): PageMeasure
export function summarize(
  results: MeasureRun[],
  opts: { touchFloor: number; edge?: number },
): { totals: Record<string, number>; lines: string[] }
