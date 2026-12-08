export type Surface = {
  name: string
  /** Walk method: an adapter name, `catalog` (read a reply catalog) or `manual`. */
  walk: string
  touchFloor: number
  viewports: [number, number][]
}
export type Paths = {
  research?: string
  patterns?: string
  baseline?: string
  /** The tasks file (budgets table). */
  tasks?: string
  personas?: string
  journeys?: string
  hig?: string
  glossary?: string
  /** Where audit reports are saved. */
  audits?: string
  designLanguage?: string
  tokens?: string
  spec?: string
  /** Folder the shared parts live in (written by the components skill). */
  components?: string
  [key: string]: string | undefined
}
export type Config = {
  language: string
  touchFloor: number
  textScales: number[]
  themes: string[]
  paths: Paths
  /** Persona ids that get the audit's daily-task severity. */
  primaryPersonas?: string[]
  /** Commands the skills run: `budgets`, `measure`, `lint`, `contrast`, `test`. */
  commands?: { budgets?: string; measure?: string; lint?: string; contrast?: string; test?: string }
  /** Prefixes for the ids the PR gate looks for in the personas-and-tasks field. */
  idPrefixes?: { persona?: string; task?: string }
  /** URL of the design canvas, or null when the project has none. */
  canvas?: string | null
  /** Route of the gallery page that renders every shared part, or null. */
  gallery?: string | null
  /** UI library and major version the shared parts map to, e.g. `"@nuxt/ui@4"`, `"shadcn/ui"`, `"@mui/material@6"`, or `"none"`. */
  uiLibrary?: string
  /** Prefix that wrap and build shared parts carry, e.g. `App`. */
  componentPrefix?: string
  /** A reference product to compare with. */
  reference?: {
    name?: string
    /** Where reference screenshots live; for a third-party reference, an ignored folder. */
    shots?: string
    url?: string
    /** Folder holding reference.json, roles.json and map.json (default `.ux-ui-kit/reference/<slug>/`). */
    dir?: string
    /** Pinned designlang version the builder runs through npx. */
    designlang?: string
  }
  /** Defaults to one surface built from the top-level platform, adapter, touchFloor and viewports. */
  surfaces: Surface[]
  [key: string]: unknown
}
export const SKELETON: string[]
export function loadConfig(dir: string): Config
export function requireRules(dir: string, skill: string): string
