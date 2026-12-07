export interface ParsedTasks {
  budgets: Map<string, number | null>
  over: Map<string, string>
  notWalked: Map<string, string>
  /** Ids that open a second row of the budgets table; `checkSync` reports each. */
  duplicates: string[]
}
export function firstActions(cell: string): number | null
export function parseTasks(md: string, opts: { idPattern: RegExp }): ParsedTasks
