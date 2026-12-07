import type { ParsedTasks } from './tasks.js'
export interface Walk {
  id: string
  budget: number
  over: boolean
  path: string
}
export function findWalks(files: { path: string; text: string }[], opts: { idPattern: RegExp }): Walk[]
/** One error per `walk(` / `walkOver(` call whose id or budget is not a literal; literal non-task ids are skipped. */
export function unreadWalks(files: { path: string; text: string }[], opts: { idPattern: RegExp }): string[]
export function checkSync(
  tasks: Omit<ParsedTasks, 'duplicates'> & { duplicates?: string[] },
  walks: Walk[],
): string[]
