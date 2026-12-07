# ux-ui-kit

A private Claude Code plugin for UX and UI audits and design, plus a dependency-free ESM core package (`ux-ui-kit`) that skills and project tests share. Project folder: `.ux-ui-kit/`.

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
  "ux-ui-kit": "github:watjak/ux-ui-kit#v0.1.2"
}
```

The repo is private, so both install routes (the plugin marketplace and the npm dependency) need GitHub
access to `watjak/ux-ui-kit`. Locally that is your `gh` or SSH login; CI needs a deploy key or a token that
can read the repo.

The core needs Node 22 or newer. `playwright-core` is an optional peer dependency; `walk` needs only a
Playwright page, and its types no longer import the package.

## What's inside

- **Skills** (`plugins/ux-ui-kit/skills/`): `ux-audit` (walk tasks as personas), `ui-audit` (measured look
  review), `design` (make a screen from the task), `ux-gate` (check a PR body for UX evidence).
- **Core** (subpath exports, each also on the root export except `walk`): `ux-ui-kit/tasks`, `/sync`,
  `/walk`, `/ratchet`, `/contrast`, `/config`, `/measure`, and `/package.json`.
- **Bin:** `ux-budgets <runs-file>` prints the run log written when `UX_UI_KIT_RUNS` is set.
- **Adapters** (`plugins/ux-ui-kit/adapters/`): how a project wires the core to its runner
  (`electron-playwright`, `web-playwright`). Read `adapters/README.md` for what has run on a real app.
- **Templates** (`plugins/ux-ui-kit/templates/rules/`): the rule files a project copies to `.ux-ui-kit/rules/`.

## Test

```sh
npm test
```
