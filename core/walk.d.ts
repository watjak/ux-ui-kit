/** What `countActions` needs from a page: a Playwright `Page` fits, and no `playwright-core` types are required. */
export interface PageLike {
  locator(selector: string): unknown
  keyboard: object
  mouse: object
}

/** Starts counting user actions on this page (patches each prototype once). */
export function countActions(page: PageLike): void
/** Runs `fn` as task `id`; throws when it takes more than `budget` actions. Returns the count. */
export function walk(id: string, budget: number, fn: () => Promise<void>): Promise<number>
/** A task known to be over budget; throws once it fits. Returns the count. */
export function walkOver(id: string, budget: number, fn: () => Promise<void>): Promise<number>
