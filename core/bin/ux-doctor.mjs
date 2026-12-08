#!/usr/bin/env node
// Lists what each kit skill needs from the project and is missing, before the skill runs.
// Usage: ux-doctor [skill ...] [--dir <project>]
// Exit 0: nothing blocks (warnings may remain). Exit 1: a skill is blocked. Exit 2: usage error.
import { SKILLS, doctor, formatDoctor, isDir } from '../doctor.mjs'

const USAGE = `usage: ux-doctor [${SKILLS.join('|')} ...] [--dir <project>]`
const args = process.argv.slice(2)
let dir = '.'
const skills = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir') dir = args[++i]
  else if (args[i] === '-h' || args[i] === '--help') {
    console.log(USAGE)
    process.exit(0)
  } else skills.push(args[i])
}
const unknown = skills.filter((s) => !SKILLS.includes(s))
if (!dir || unknown.length || !isDir(dir)) {
  console.error(unknown.length ? `ux-doctor: unknown skill ${unknown.join(', ')}; ${USAGE}` : `ux-doctor: ${dir ?? ''} is not a folder; ${USAGE}`)
  process.exit(2)
}
const wanted = skills.length ? skills : SKILLS
const results = wanted.map((s) => doctor(dir, s))
// A skill blocked on another kit skill: report that one too, so its questions join the same message.
for (const r of [...results]) {
  const m = /^run ux-ui-kit:(\S+)$/.exec(r.next ?? '')
  if (m && SKILLS.includes(m[1]) && !results.some((x) => x.skill === m[1])) results.push(doctor(dir, m[1]))
}
process.stdout.write(formatDoctor(results))
process.exit(results.some((r) => r.status === 'blocked') ? 1 : 0)
