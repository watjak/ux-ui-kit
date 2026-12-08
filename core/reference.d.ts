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
export function tokenDiff(
  project: Record<string, string>,
  ref: Reference,
  map: Record<string, string>,
  opts?: { deltaE?: number; px?: number; ms?: number },
): { token: string; refId: string; status: 'equal' | 'near' | 'different' | 'missing'; project?: string; reference?: string; delta?: string }[]
export function driftDiff(
  before: Reference,
  after: Reference,
): { id: string; change: 'added' | 'removed' | 'changed'; from?: string; to?: string }[]
export function summarizeReference(ref: Reference): string[]
