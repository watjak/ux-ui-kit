// Checks, before a skill runs, what it needs from the project: config keys, files, rule-file sections,
// tasks-file sections, the design language and tokens. Blockers stop the skill; warnings go to the owner
// in one message. Reading the files is still the skill's job; this only finds the gaps up front.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SKELETON } from './config.mjs'
import { readCssTree } from './reference.mjs'

export const SKILLS = ['ux-audit', 'ui-audit', 'design', 'components', 'design-language', 'ux-gate']

const RULE_FILE = {
  'ux-audit': 'ux-audit',
  'ui-audit': 'ui-audit',
  design: 'design',
  components: 'design',
  'design-language': 'design',
}

const DEFAULT_TEMPLATES = resolve(dirname(fileURLToPath(import.meta.url)), '../plugins/ux-ui-kit/templates/rules')

const DARK = /\.dark\b|\[data-theme=["']?dark|\[data-mode=["']?dark|prefers-color-scheme:\s*dark|\bdark\s*:/i

/** The text under `heading` up to the next `## ` heading, without HTML comments, whitespace collapsed. */
export function sectionText(md, heading) {
  const lines = md.split(/\r?\n/)
  const at = lines.findIndex((l) => l.trim() === heading)
  if (at < 0) return null
  const body = []
  for (const line of lines.slice(at + 1)) {
    if (/^##\s/.test(line)) break
    body.push(line)
  }
  return body.join('\n').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim()
}

/** Skeleton headings whose section is empty or still holds only the template's text. */
export function templateOnlySections(md, template) {
  return SKELETON.filter((h) => {
    const mine = sectionText(md, h)
    if (mine === null) return false
    return mine === '' || (template != null && mine === sectionText(template, h))
  })
}

function read(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/**
 * @param {string} dir project root
 * @param {string} skill one of SKILLS
 * @param {{ templatesDir?: string }} [opts]
 * @returns {{ skill: string, status: 'ready' | 'blocked', blockers: string[], warnings: string[], next: string | null }}
 */
export function doctor(dir, skill, { templatesDir = DEFAULT_TEMPLATES } = {}) {
  if (!SKILLS.includes(skill)) throw new Error(`unknown skill ${skill}; one of ${SKILLS.join(', ')}`)
  const blockers = []
  const warnings = []
  let next = null
  const block = (msg, action) => {
    blockers.push(msg)
    next ??= action
  }
  const done = () => ({ skill, status: blockers.length ? 'blocked' : 'ready', blockers, warnings, next })

  const configText = read(join(dir, '.ux-ui-kit', 'config.json'))
  if (configText == null) {
    block('no .ux-ui-kit/config.json', 'run ux-ui-kit:ux-init')
    return done()
  }
  let config
  try {
    config = JSON.parse(configText)
  } catch (e) {
    block(`.ux-ui-kit/config.json is not valid JSON (${e.message})`, 'fix .ux-ui-kit/config.json')
    return done()
  }
  const paths = config.paths ?? {}
  const commands = config.commands ?? {}
  const at = (p) => join(dir, p)

  // A path that is set must exist.
  for (const [key, p] of Object.entries(paths)) {
    if (typeof p === 'string' && !existsSync(at(p))) warnings.push(`paths.${key} points at ${p}, which does not exist`)
  }
  const has = (key) => typeof paths[key] === 'string' && existsSync(at(paths[key]))
  const need = (key, action) => {
    if (!has(key)) block(`no paths.${key}${paths[key] ? ` (${paths[key]} missing)` : ''}`, action)
  }
  const want = (key, what) => {
    if (!paths[key]) warnings.push(`no paths.${key}: ${what}`)
  }
  const wantCommand = (key, what) => {
    if (!commands[key]) warnings.push(`no commands.${key}: ${what}`)
  }

  // Rule file: headings are a blocker, template-only sections a warning.
  const rule = RULE_FILE[skill]
  if (rule) {
    const file = `.ux-ui-kit/rules/${rule}.md`
    const text = read(at(file))
    if (text == null) block(`no ${file}`, 'run ux-ui-kit:ux-init')
    else {
      const lines = text.split(/\r?\n/).map((l) => l.trim())
      const missing = SKELETON.filter((h) => !lines.includes(h))
      if (missing.length) block(`${file} is missing ${missing.join(', ')}`, `add the missing headings to ${file}`)
      const empty = templateOnlySections(text, read(join(templatesDir, `${rule}.md`)))
      if (empty.length) warnings.push(`${file}: ${empty.join(', ')} still hold only the template's text`)
    }
  }

  const tasks = has('tasks') ? read(at(paths.tasks)) : null
  const designLanguage = has('designLanguage') ? read(at(paths.designLanguage)) : null
  const themes = Array.isArray(config.themes) && config.themes.length ? config.themes : ['light']
  const surfaces = Array.isArray(config.surfaces) ? config.surfaces : []

  const checkThemes = () => {
    if (!themes.includes('dark')) return
    const darkValue = (line) => /\bdark\b/i.test(line) && /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab|lab|lch)a?\(|var\(--/i.test(line)
    if (designLanguage != null && !designLanguage.split(/\r?\n/).some(darkValue)) warnings.push(`${paths.designLanguage} has no dark values, but themes lists dark`)
    if (has('tokens')) {
      let css = ''
      try {
        css = readCssTree([at(paths.tokens)]).map((f) => f.css).join('\n')
      } catch {
        css = read(at(paths.tokens)) ?? ''
      }
      if (!DARK.test(css)) warnings.push(`${paths.tokens} has no dark block (.dark, [data-theme=dark] or prefers-color-scheme: dark), but themes lists dark`)
    }
  }
  const checkTasksSections = () => {
    if (tasks == null) return
    if (!/^##\s+Infrastructure screens/im.test(tasks)) warnings.push(`${paths.tasks} has no ## Infrastructure screens (sign-in, shell, not found, no permission, session expired)`)
    if (surfaces.length > 1 && !/^##\s+Surfaces/im.test(tasks)) warnings.push(`${paths.tasks} has no ## Surfaces: the owner has not said which tasks each surface offers`)
  }
  const checkBreakpoint = () => {
    if (surfaces.length > 1 && designLanguage != null && !/breakpoint/i.test(designLanguage)) {
      warnings.push(`${paths.designLanguage} names no breakpoint between the ${surfaces.length} surfaces`)
    }
  }
  const componentsTable = designLanguage != null && /^#{1,6}\s+Components\b/im.test(designLanguage)

  switch (skill) {
    case 'ux-audit':
      need('tasks', 'write the tasks file and set paths.tasks')
      want('personas', 'personas are read from the rule file only')
      want('audits', 'reports have no folder to go to')
      want('journeys', 'journeys are not walked')
      want('glossary', 'words are not checked against a glossary')
      wantCommand('budgets', 'counts come from hand walks only')
      checkTasksSections()
      break
    case 'ui-audit':
      if (!has('designLanguage') && !has('hig')) block('neither paths.designLanguage nor paths.hig: findings have no rules to cite', 'run ux-ui-kit:design-language')
      want('tokens', 'hand-written values cannot be told from tokens')
      want('audits', 'reports have no folder to go to')
      wantCommand('measure', 'touch targets and overflow are not measured')
      wantCommand('lint', 'no ratchet count')
      wantCommand('contrast', 'contrast is computed by hand')
      if (!config.gallery) warnings.push('gallery is null: shared parts are not audited in every state')
      checkThemes()
      break
    case 'design':
      need('tasks', 'write the tasks file and set paths.tasks')
      need('designLanguage', 'run ux-ui-kit:design-language')
      if (designLanguage != null && !componentsTable) block(`no Components table in ${paths.designLanguage}`, 'run ux-ui-kit:components')
      want('hig', 'no HIG rule ids to cite')
      want('glossary', 'words are not checked against a glossary')
      want('journeys', 'journey tables use the skill\'s default columns')
      checkTasksSections()
      checkThemes()
      checkBreakpoint()
      break
    case 'components':
      need('designLanguage', 'run ux-ui-kit:design-language')
      need('tasks', 'write the tasks file and set paths.tasks')
      for (const key of ['uiLibrary', 'componentPrefix']) if (!config[key]) warnings.push(`no ${key}: asked in step 0`)
      if (!paths.components) warnings.push('no paths.components: asked in step 0')
      if (!config.gallery) warnings.push('gallery is null: step 6 builds it')
      checkThemes()
      checkBreakpoint()
      break
    case 'design-language':
      for (const key of ['designLanguage', 'tokens', 'research', 'patterns']) want(key, 'proposed in step 1')
      if (!config.reference) warnings.push('no reference: the URL is asked in step 1')
      break
    case 'ux-gate':
      if (!config.idPrefixes) warnings.push('no idPrefixes: the gate cannot require a persona id and a task id')
      wantCommand('budgets', 'budget lines are copied by hand')
      wantCommand('measure', 'measure totals are copied by hand')
      break
  }
  return done()
}

/** Plain-text report, one block per skill, ending with the first next action. */
export function formatDoctor(results) {
  const out = []
  for (const r of results) {
    const w = r.warnings.length ? `, ${r.warnings.length} warning${r.warnings.length > 1 ? 's' : ''}` : ''
    out.push(`${r.skill}: ${r.status.toUpperCase()}${w}`)
    for (const b of r.blockers) out.push(`  BLOCK ${b}`)
    for (const x of r.warnings) out.push(`  WARN  ${x}`)
  }
  const next = results.find((r) => r.next)?.next
  out.push(`next: ${next ?? 'nothing blocks; send the warnings to the owner in one message'}`)
  return out.join('\n') + '\n'
}

export function isDir(p) {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}
