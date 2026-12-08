export type Evidence = 'measured' | 'official-doc' | 'community' | 'inferred'
export type Group =
  | 'color' | 'type' | 'weight' | 'leading' | 'tracking' | 'space' | 'radius' | 'shadow'
  | 'motion' | 'z' | 'breakpoint' | 'opacity' | 'gradient' | 'other'

export type RefToken = {
  /** The site's own variable name (`--hds-…`) when one exists, else `group.value`, or `ramp.<name>-<step>`. */
  id: string
  group: Group
  value: string
  role?: string
  sourceName?: string
  theme?: string
  evidence: Evidence
  refs: string[]
}

export type Reference = {
  source: { url: string; fetchedAt?: string; tool?: { name: string; version: string } }
  tokens: RefToken[]
  conflicts: { id: string; kept: RefToken; dropped: RefToken[] }[]
  unmatched: { role: string; value: string }[]
  flags: string[]
}

export type DocValue = { id: string; group: Group; value: string; ref: string }

export function siteVariables(css: string): Record<string, string>
export function generatedVariables(css: string): { name: string; value: string; section: string }[]
export function flattenDtcg(json: object): { path: string; type: string; value: unknown }[]
export function groupOf(name: string, value: string): Group
export function parseColour(text: string): { lab: [number, number, number]; alpha: number } | null
export function compareValues(
  group: Group,
  a: string,
  b: string,
  opts?: { deltaE?: number; px?: number; ms?: number },
): { status: 'equal' | 'near' | 'different'; delta?: string }
export function normalize(
  input: {
    tokens?: object
    motion?: object
    css?: string
    roles?: Record<string, string>
    community?: Record<string, string>
    docs?: DocValue[]
  },
  source: Reference['source'],
): Reference
/** Local relative `@import` targets (`./x.css`, `../x.css`, quoted or url()); remote and package imports skipped. */
export function cssImports(css: string): string[]
/** Stylesheets in cascade order, each after the local files it imports, each file once (cycles stop). */
export function readCssTree(files: string[], read?: (file: string) => string): { file: string; css: string }[]
/** `var(--x)` / `var(--x, fallback)` chains resolved from `vars` (keys with or without `--`). */
export function resolveValue(
  value: string,
  vars: Record<string, string>,
): { value: string; missing?: undefined } | { value?: undefined; missing: string; cycle?: true }
/**
 * Mapped project tokens against their reference ids. `var()` chains resolve across `project` first:
 * `project` is the resolved value and `declared` the text as written when they differ. A chain that does not
 * resolve is `unresolved` with the `missing` name (and `cycle` when it loops), never `different`.
 */
export function tokenDiff(
  project: Record<string, string>,
  ref: Reference,
  map: Record<string, string>,
  opts?: { deltaE?: number; px?: number; ms?: number },
): {
  token: string
  refId: string
  status: 'equal' | 'near' | 'different' | 'missing' | 'unresolved'
  project?: string
  declared?: string
  reference?: string
  delta?: string
  missing?: string
  cycle?: true
}[]
export function driftDiff(
  before: Reference,
  after: Reference,
): { id: string; change: 'added' | 'removed' | 'changed'; from?: string; to?: string }[]
export function summarizeReference(ref: Reference): string[]
