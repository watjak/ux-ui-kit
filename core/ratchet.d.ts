/** `mode` is read by the project's test, not the core: `never` fails on any finding, `report` only prints, `ratchet` compares with the baseline. */
export type Pack = { id: string; mode: 'ratchet' | 'never' | 'report'; find(text: string): string[] }
export type Scanned = Record<string, Record<string, string[]>>
export const tailwindHandValues: Pack
export const rawColours: Pack
export function scan(files: { path: string; text: string }[], packs: Pack[]): Scanned
export type BaselineProblem = {
  /** `over`: above its baseline; `new`: a new file with findings; `stale`: baseline above the real count (lower it). */
  kind: 'over' | 'new' | 'stale'
  path: string
  count: number
  allowed: number
  /** The same text `compareBaseline` returns. */
  message: string
}
export function compareBaselineDetailed(
  baseline: Record<string, number>,
  scanned: Scanned,
  packId: string,
): BaselineProblem[]
export function compareBaseline(baseline: Record<string, number>, scanned: Scanned, packId: string): string[]
export function updateBaseline(scanned: Scanned, packId: string): Record<string, number>
