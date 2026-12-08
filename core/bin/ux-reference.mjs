#!/usr/bin/env node
// Reference tokens for agents: normalise a designlang run, diff project tokens against it, report drift.
// Prints a short summary; full detail goes to --out. Exit 0 on success, 2 on usage or an unreadable file.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalize, summarizeReference, tokenDiff, driftDiff, readCssTree } from '../reference.mjs'
import { cssTokens } from '../contrast.mjs'

const USAGE = `usage:
  ux-reference normalize <designlang-dir> --url <url> --out <reference.json> [--roles f] [--community f] [--docs f]
  ux-reference diff --tokens <css> [--tokens <css> …] --reference <reference.json> --map <map.json> [--block <regex>] [--out f]
  ux-reference drift <before.json> <after.json> [--out f]

diff reads :root and @theme blocks (or --block) of each --tokens file and of the local files it pulls in
with @import "./x.css" or url(./x.css); remote and package imports are skipped. var(--x) and
var(--x, fallback) chains resolve across all of them before comparing; a chain that does not resolve is
"unresolved" (with the name it needs), never "different".`
const SHOW = 20

function fail(message) {
  console.error(`ux-reference: ${message}\n${USAGE}`)
  process.exit(2)
}

function parseArgs(argv) {
  const pos = []
  const opt = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const v = argv[i + 1]
      if (v === undefined || v.startsWith('--')) fail(`${argv[i]} needs a value`)
      const k = argv[i].slice(2)
      if (k === 'tokens') opt.tokens = [...(opt.tokens ?? []), v]
      else opt[k] = v
      i++
    } else pos.push(argv[i])
  }
  return { pos, opt }
}

function read(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch (e) {
    fail(`cannot read ${file} (${e.code ?? e.message})`)
  }
}

function json(file) {
  try {
    return JSON.parse(read(file))
  } catch (e) {
    fail(`${file} is not JSON (${e.message})`)
  }
}

function write(file, data) {
  if (file) writeFileSync(file, JSON.stringify(data, null, 1) + '\n')
}

function lines(rows, fmt, out) {
  const shown = rows.slice(0, SHOW).map(fmt)
  if (rows.length > SHOW) shown.push(`… ${rows.length - SHOW} more${out ? ` in ${out}` : ' (use --out for all)'}`)
  return shown
}

const [cmd, ...rest] = process.argv.slice(2)
const { pos, opt } = parseArgs(rest)

if (cmd === 'normalize') {
  const dir = pos[0]
  if (!dir || !opt.url || !opt.out) fail('normalize needs <designlang-dir>, --url and --out')
  let names
  try {
    names = readdirSync(dir)
  } catch (e) {
    fail(`cannot read ${dir} (${e.code ?? e.message})`)
  }
  const find = (suffix) => names.find((n) => n.endsWith(suffix))
  const at = (suffix) => (find(suffix) ? join(dir, find(suffix)) : null)
  const designMd = at('-DESIGN.md')
  const version = designMd ? /designlang@([\w.-]+)/.exec(read(designMd))?.[1] : undefined
  const ref = normalize(
    {
      tokens: at('-design-tokens.json') ? json(at('-design-tokens.json')) : undefined,
      motion: at('-motion-tokens.json') ? json(at('-motion-tokens.json')) : undefined,
      css: at('-variables.css') ? read(at('-variables.css')) : undefined,
      roles: opt.roles ? json(opt.roles) : undefined,
      community: opt.community ? json(opt.community) : undefined,
      docs: opt.docs ? json(opt.docs) : undefined,
    },
    { url: opt.url, fetchedAt: new Date().toISOString(), tool: { name: 'designlang', version: version ?? 'unknown' } },
  )
  write(opt.out, ref)
  console.log([...summarizeReference(ref), `wrote ${opt.out}`].join('\n'))
} else if (cmd === 'diff') {
  if (!opt.tokens || !opt.reference || !opt.map) fail('diff needs --tokens, --reference and --map')
  let tree
  try {
    tree = readCssTree(opt.tokens)
  } catch (e) {
    fail(`cannot read ${e.path ?? opt.tokens.join(', ')} (${e.code ?? e.message})`)
  }
  let block
  try {
    block = opt.block ? new RegExp(opt.block) : null
  } catch (e) {
    fail(`--block is not a regular expression (${e.message})`)
  }
  const project = {}
  for (const { css } of tree) {
    Object.assign(project, block ? cssTokens(css, block) : { ...cssTokens(css, /:root\s*\{([^}]*)\}/), ...cssTokens(css, /@theme[^{]*\{([^}]*)\}/) })
  }
  const rows = tokenDiff(project, json(opt.reference), json(opt.map))
  write(opt.out, rows)
  const n = (s) => rows.filter((r) => r.status === s).length
  const off = rows.filter((r) => r.status !== 'equal')
  console.log(
    [
      `equal ${n('equal')} · near ${n('near')} · different ${n('different')} · missing ${n('missing')} · unresolved ${n('unresolved')}`,
      ...lines(
        off,
        (r) =>
          r.status === 'unresolved'
            ? `unresolved ${r.token} → ${r.refId}: ${r.project} needs ${r.missing}${r.cycle ? ' (cycle)' : ''}`
            : `${r.status} ${r.token} → ${r.refId}: ${r.project ?? '(none)'} vs ${r.reference ?? '(none)'}${r.delta ? ` (${r.delta})` : ''}`,
        opt.out,
      ),
    ].join('\n'),
  )
} else if (cmd === 'drift') {
  if (pos.length < 2) fail('drift needs <before.json> <after.json>')
  const changes = driftDiff(json(pos[0]), json(pos[1]))
  write(opt.out, changes)
  const n = (s) => changes.filter((c) => c.change === s).length
  console.log(
    [
      `added ${n('added')} · removed ${n('removed')} · changed ${n('changed')}`,
      ...lines(changes, (c) => `${c.change} ${c.id}${c.from !== undefined ? ` ${c.from}` : ''}${c.to !== undefined ? ` → ${c.to}` : ''}`, opt.out),
    ].join('\n'),
  )
} else {
  fail(cmd ? `unknown command ${cmd}` : 'no command')
}
