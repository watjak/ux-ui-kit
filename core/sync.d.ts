import type { ParsedTasks } from './tasks.js'
export interface Walk {
  id: string
  budget: number
  over: boolean
  path: string
}
export function findWalks(files: { path: string; text: string }[], opts: { idPattern: RegExp }): Walk[]
export function checkSync(
  tasks: Omit<ParsedTasks, 'duplicates'> & { duplicates?: string[] },
  walks: Walk[],
): string[]
