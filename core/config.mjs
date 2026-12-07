import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const DEFAULTS = { language: 'en', touchFloor: 44, textScales: [1], themes: ['light'] }

export const SKELETON = [
  '## Who walks',
  '## How to run',
  '## Judgement rules',
  '## Severity',
  '## Output contract',
  '## Checklist',
]

const PATH_KEYS = ['research', 'patterns', 'baseline']

/**
 * Fills a surface from the top-level config: each surface names its walk method
 * (an adapter name, `catalog` for reading a reply catalog, or `manual`), touch floor and viewports.
 */
function fillSurface(surface, top) {
  return {
    name: surface.name ?? top.platform ?? 'default',
    walk: surface.walk ?? top.adapter ?? 'manual',
    touchFloor: surface.touchFloor ?? top.touchFloor,
    viewports: surface.viewports ?? top.viewports ?? [],
  }
}

/** Reads `<dir>/.ux-ui-kit/config.json` and fills defaults. */
export function loadConfig(dir) {
  let raw
  try {
    raw = readFileSync(join(dir, '.ux-ui-kit', 'config.json'), 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('no .ux-ui-kit/config.json: run ux-init (round 3; until then copy the template)')
    throw e
  }
  const config = { ...DEFAULTS, ...JSON.parse(raw) }
  const paths = { ...config.paths }
  for (const key of PATH_KEYS) if (!(key in paths)) paths[key] = undefined
  const surfaces = Array.isArray(config.surfaces) && config.surfaces.length ? config.surfaces : [{}]
  return { ...config, paths, surfaces: surfaces.map((s) => fillSurface(s, config)) }
}

/** Text of `<dir>/.ux-ui-kit/rules/<skill>.md`; throws when missing or a skeleton heading is absent. */
export function requireRules(dir, skill) {
  const file = join(dir, '.ux-ui-kit', 'rules', `${skill}.md`)
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error(`no .ux-ui-kit/rules/${skill}.md: run ux-init (round 3; until then copy the template)`)
    throw e
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const missing = SKELETON.filter((h) => !lines.includes(h))
  if (missing.length) throw new Error(`.ux-ui-kit/rules/${skill}.md is missing: ${missing.join(', ')}`)
  return text
}
