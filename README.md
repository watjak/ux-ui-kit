# ux-ui-kit

A Claude Code plugin for UX and UI audits and design, plus a dependency-free ESM core package (`ux-ui-kit`) that skills and project tests share. Project folder: `.ux-ui-kit/`.

## Install

Checked against the Claude Code plugin docs (via ctx7, `/websites/code_claude`):

- `.claude-plugin/marketplace.json` requires `name`, `owner` and `plugins`. Each plugin entry requires `name` and `source` (a path from the marketplace root).
- `plugins/ux-ui-kit/.claude-plugin/plugin.json` holds the plugin manifest; `name` is its key field. Skills go at the plugin root, not inside `.claude-plugin/`.

Claude Code (inside a session):

```
/plugin marketplace add watjak/ux-ui-kit
/plugin install ux-ui-kit@ux-ui-kit
```

Codex reads the skill files from a local clone at `~/Works/ux-ui-kit`.

Project tests use the core as a dev dependency in `package.json`:

```json
"devDependencies": {
  "ux-ui-kit": "github:watjak/ux-ui-kit#v0.3.0"
}
```

The repo is public, so both install routes (the plugin marketplace and the npm dependency) work without
GitHub credentials: `npm ci` fetches the tag over HTTPS with no SSH key or token, locally and in CI.

The core needs Node 22 or newer. `playwright-core` is an optional peer dependency; `walk` needs only a
Playwright page, and its types no longer import the package.

## What's inside

- **Skills** (`plugins/ux-ui-kit/skills/`): `ux-audit` (walk tasks as personas), `ui-audit` (measured look
  review), `design` (make a screen from the task), `ux-gate` (check a PR body for UX evidence), `design-language` (take a
  reference product apart into the project's design language), `ux-init` (lite: config and rule files), `components` (plan shared parts, map them to the UI library,
  draw every state, build the gallery).
- **Core** (subpath exports, each also on the root export except `walk`): `ux-ui-kit/tasks`, `/sync`,
  `/walk`, `/ratchet`, `/contrast`, `/config`, `/measure`, `/reference`, `/doctor`, and `/package.json`.
- **Bins:** `ux-budgets <runs-file>` prints the run log written when `UX_UI_KIT_RUNS` is set. `ux-reference`
  normalises a reference product's design values and diffs project tokens against them.
  `ux-doctor [skill ...]` lists what each skill needs from the project and is missing: `BLOCK` lines stop the
  skill, `WARN` lines go to the owner in one message (exit 1 when a skill is blocked).
- **Adapters** (`plugins/ux-ui-kit/adapters/`): how a project wires the core to its runner
  (`electron-playwright`, `web-playwright`). Read `adapters/README.md` for what has run on a real app.
- **Templates** (`plugins/ux-ui-kit/templates/rules/`): the rule files a project copies to `.ux-ui-kit/rules/`.

## Test

```sh
npm test
```
