export const SKILLS: string[]
export type DoctorResult = {
  skill: string
  status: 'ready' | 'blocked'
  /** Missing inputs the skill stops on. */
  blockers: string[]
  /** Missing inputs the skill works around; sent to the owner in one message. */
  warnings: string[]
  /** The first action that clears a blocker, or null. */
  next: string | null
}
export function sectionText(md: string, heading: string): string | null
export function templateOnlySections(md: string, template: string | null): string[]
export function doctor(dir: string, skill: string, opts?: { templatesDir?: string }): DoctorResult
export function formatDoctor(results: DoctorResult[]): string
export function isDir(path: string): boolean
