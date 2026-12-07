import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('the package resolves through its own exports', async () => {
  const mod = await import('ux-ui-kit')
  assert.equal(typeof mod, 'object')
  for (const name of ['parseTasks', 'checkSync', 'scan', 'checkPairs', 'loadConfig', 'measurePage'])
    assert.equal(typeof mod[name], 'function', name)
})

test('package.json is exported, and every export target exists', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.exports['./package.json'], './package.json')
  for (const [key, target] of Object.entries(pkg.exports)) {
    for (const file of typeof target === 'string' ? [target] : Object.values(target))
      await readFile(new URL(`../${file}`, import.meta.url)).catch(() => assert.fail(`${key} -> ${file} is missing`))
  }
})

test('marketplace.json lists the one plugin ux-ui-kit', async () => {
  const raw = await readFile(new URL('../.claude-plugin/marketplace.json', import.meta.url), 'utf8')
  const market = JSON.parse(raw)
  assert.equal(market.plugins.length, 1)
  assert.equal(market.plugins[0].name, 'ux-ui-kit')
  assert.equal(market.plugins[0].source, './plugins/ux-ui-kit')
})

test('package.json, VERSION and plugin.json carry one version', async () => {
  const read = (p) => readFile(new URL(p, import.meta.url), 'utf8')
  const pkg = JSON.parse(await read('../package.json')).version
  const plugin = JSON.parse(await read('../plugins/ux-ui-kit/.claude-plugin/plugin.json')).version
  assert.equal((await read('../VERSION')).trim(), pkg)
  assert.equal(plugin, pkg)
  assert.match(await read('../CHANGELOG.md'), new RegExp(`## ${pkg.replace(/\./g, '\\.')}`))
})
