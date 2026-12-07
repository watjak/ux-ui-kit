import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { countActions, walk, walkOver } from '../core/walk.mjs'

// Fresh fake classes per call: a prototype is patched once, so tests must not share them.
function makeFakes() {
  class Locator {
    async fill() {}
    async click() {
      await this.fill()
    }
  }
  class Keyboard {
    async press() {}
  }
  class Mouse {
    async click() {}
  }
  class Page {
    constructor() {
      this.keyboard = new Keyboard()
      this.mouse = new Mouse()
    }
    locator() {
      return new Locator()
    }
    async click() {}
  }
  return { Locator, Keyboard, Mouse, Page }
}

test('a click that calls fill inside counts once', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  const used = await walk('T1', 5, async () => {
    await page.locator('a').click()
  })
  assert.equal(used, 1)
})

test('two instances share one count', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  const used = await walk('T1', 5, async () => {
    await page.locator('a').fill()
    await page.locator('b').fill()
    await page.keyboard.press()
    await page.mouse.click()
    await page.click()
  })
  assert.equal(used, 5)
})

test('patching twice does not double-count', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  countActions(page)
  const used = await walk('T1', 5, async () => {
    await page.locator('a').click()
  })
  assert.equal(used, 1)
})

test('walk over budget rejects with the exact message', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  await assert.rejects(
    walk('T2', 1, async () => {
      await page.locator('a').fill()
      await page.locator('a').fill()
    }),
    { message: 'T2 took 2 actions, budget 1 (tasks.md)' },
  )
})

test('walkOver within budget rejects with the exact message', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  await assert.rejects(
    walkOver('T3', 2, async () => {
      await page.locator('a').fill()
    }),
    { message: 'T3 now fits its budget 2: make it a walk and drop its Over budget line' },
  )
})

test('walkOver over budget returns the count', async () => {
  const page = new (makeFakes().Page)()
  countActions(page)
  const used = await walkOver('T3', 1, async () => {
    await page.locator('a').fill()
    await page.locator('a').fill()
  })
  assert.equal(used, 2)
})

test('the runs file gets one exact line per walk', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-')), 'runs.tsv')
  process.env.UX_UI_KIT_RUNS = file
  try {
    const page = new (makeFakes().Page)()
    countActions(page)
    await walk('T1', 3, async () => {
      await page.click()
    })
    await walkOver('T2', 1, async () => {
      await page.click()
      await page.click()
    })
    assert.equal(readFileSync(file, 'utf8'), 'T1\t1\t3\nT2\t2\t1\tover\n')
  } finally {
    delete process.env.UX_UI_KIT_RUNS
  }
})

test('the runs file gets the line before an over-budget walk throws', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'uxk-')), 'runs.tsv')
  process.env.UX_UI_KIT_RUNS = file
  try {
    const page = new (makeFakes().Page)()
    countActions(page)
    await assert.rejects(
      walk('T4', 0, async () => {
        await page.click()
      }),
    )
    assert.equal(readFileSync(file, 'utf8'), 'T4\t1\t0\n')
  } finally {
    delete process.env.UX_UI_KIT_RUNS
  }
})

test('a subclass of an already patched prototype is patched too', async () => {
  const { Page, Locator } = makeFakes()
  countActions(new Page())
  class Sub extends Locator {
    async click() {}
  }
  const page2 = new Page()
  page2.locator = () => new Sub()
  countActions(page2)
  const used = await walk('T1', 5, async () => {
    await page2.locator('a').click()
  })
  assert.equal(used, 1)
})
