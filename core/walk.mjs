// Counts what a user would do (taps, typed values, key presses) while an e2e step walks one task
// from tasks.md, and fails the step when it takes more than the task's budget. Runs in the
// project's own Playwright test; this file imports no test runner and no browser library.
import { appendFileSync } from 'node:fs'

// One user action each. Typing a whole value counts once.
const ACTIONS = {
  locator: [
    'click',
    'dblclick',
    'tap',
    'fill',
    'press',
    'pressSequentially',
    'type',
    'check',
    'uncheck',
    'setChecked',
    'selectOption',
    'setInputFiles',
    'clear',
  ],
  keyboard: ['press', 'type', 'insertText'],
  mouse: ['click', 'dblclick'],
  page: [
    'click',
    'dblclick',
    'tap',
    'fill',
    'press',
    'type',
    'check',
    'uncheck',
    'selectOption',
    'setInputFiles',
  ],
}

const PATCHED = Symbol.for('ux-ui-kit.patched')
// Shared through globalThis so two copies of this module count into one place.
const STATE_KEY = Symbol.for('ux-ui-kit.state')
const state = (globalThis[STATE_KEY] ??= { count: 0, depth: 0 })

function patch(proto, names) {
  if (Object.hasOwn(proto, PATCHED)) return
  proto[PATCHED] = true
  for (const name of names) {
    const orig = proto[name]
    if (typeof orig !== 'function') continue
    proto[name] = async function (...args) {
      // An action that calls another action inside Playwright is still one action.
      if (state.depth === 0) state.count++
      state.depth++
      try {
        return await orig.apply(this, args)
      } finally {
        state.depth--
      }
    }
  }
}

/** Starts counting on this page (once per prototype; every page shares them). */
export function countActions(page) {
  patch(Object.getPrototypeOf(page.locator('body')), ACTIONS.locator)
  patch(Object.getPrototypeOf(page.keyboard), ACTIONS.keyboard)
  patch(Object.getPrototypeOf(page.mouse), ACTIONS.mouse)
  patch(Object.getPrototypeOf(page), ACTIONS.page)
}

/**
 * Runs `fn` as task `id` and throws if it took more than `budget` actions. Put only what the user
 * does inside; checks and set-up stay outside, or use no actions.
 */
export function walk(id, budget, fn) {
  return run(id, budget, fn, false)
}

/** A task known to be over budget: recorded, and throws once it fits, so it becomes a plain `walk`. */
export function walkOver(id, budget, fn) {
  return run(id, budget, fn, true)
}

async function run(id, budget, fn, over) {
  const before = state.count
  await fn()
  const used = state.count - before
  if (process.env.UX_UI_KIT_RUNS)
    appendFileSync(process.env.UX_UI_KIT_RUNS, `${id}\t${used}\t${budget}${over ? '\tover' : ''}\n`)
  if (over) {
    if (used <= budget)
      throw new Error(`${id} now fits its budget ${budget}: make it a walk and drop its Over budget line`)
  } else if (used > budget) {
    throw new Error(`${id} took ${used} actions, budget ${budget} (tasks.md)`)
  }
  return used
}
