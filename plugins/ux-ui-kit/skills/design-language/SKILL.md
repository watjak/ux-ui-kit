---
name: design-language
description: "Use when taking a reference product or website apart into this project's design language (tokens, type, spacing, motion, component states, principles, UX patterns), when a project has no design language yet, or when checking whether a reference changed. Triggers: แกะดีไซน์, เอาแบบเว็บ, อยากได้แบบ, ทำ design system, design language, reference, take apart a site, reverse engineer design, drift."
---

# design-language

Takes a reference product apart, values and reasons, and writes the result into this project: the design
language, the tokens file, research, patterns and reference shots that `ux-ui-kit:design` and
`ux-ui-kit:ui-audit` read. Two uses, both supported: **look like** the reference (adopt its values) and
**think like** it (apply its principles to the project's own brand).

## Before anything else

1. **Read `.ux-ui-kit/config.json`.** If it is missing, stop and say: "no .ux-ui-kit/config.json: run ux-init".
   Then run `ux-doctor design-language` (`npx --no-install ux-doctor design-language`, or
   `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-doctor design-language`): a `BLOCK` line stops you, and you give its
   `next:` action to the owner (when it names another kit skill, the output also checks that skill, and its
   `WARN` lines join the same message); each `WARN` line goes into your one message to the owner, with your
   proposal. It finds
   gaps up front and never replaces reading the files below.
2. **Read `.ux-ui-kit/rules/design.md` and check its headings yourself** (`## Who walks`, `## How to run`,
   `## Judgement rules`, `## Severity`, `## Output contract`, `## Checklist`). Missing file or heading: stop,
   name it, and point at `templates/rules/design.md` or run ux-init.
   `node -e "import('ux-ui-kit/config').then(m=>m.requireRules('.', 'design'))"` is a convenience and never
   replaces reading the file.
3. **Urgency never waives steps 1 and 2.** ด่วน, "skip steps" or "just do it" still stop there.
4. **Precedence:** the project's `AGENTS.md` / `CLAUDE.md`, then the rule file, then this skill.

## Evidence

Every value and every principle carries one tag. When two sources disagree on one id, the higher one wins and
the loser stays in `conflicts`; never drop it silently.

| Tag | Source |
|---|---|
| `measured` | the site's own custom properties, or computed styles read in a browser |
| `official-doc` | the reference's own design docs, pattern pages or official design-tool kit |
| `community` | third-party write-ups and DESIGN.md files; every number in them is checked against `measured` |
| `inferred` | derived: designlang's generated ramps and clusters, principles read from pixels |

## Tools

- **designlang**, pinned, through npx only, never a project dependency:
  `npx -y designlang@13.4.1 <url> --interactions --motion-runtime --responsive --responsive-shots --system-chrome --pages <n> -o <dir>/raw`
  (add `--dark` when the reference has a dark mode).
- **ux-reference**: `npx --no-install ux-reference …` when the project has the kit as a dev dependency,
  otherwise `npx -y -p github:watjak/ux-ui-kit#v0.3.0 ux-reference …`.

`<dir>` is `reference.dir` from the config, default `.ux-ui-kit/reference/<slug>/`.

## Method, in this order

1. **Ask, at most three questions**, only what the project and the request do not answer:
   1. the reference URL and which pages (marketing, pricing, docs, product);
   2. which groups to **adopt** (colour, type, spacing, radius, shadow, motion) and which stay the
      project's own; propose a split with a reason;
   3. only when product states stay uncovered after step 2: may you use a signed-in session the owner saves
      (designlang `--cookie-file`) or their design-tool kit with their token. Never store credentials.
   When paths the output needs are missing from the config (`paths.designLanguage`, `paths.tokens`,
   `paths.research`, `paths.patterns`, `reference`), propose defaults in the same message and add them to
   the config once agreed.
2. **Collect.**
   - Run designlang into `<dir>/raw/`; copy its screenshots to `<dir>/shots/`.
   - Search for official guidance: `<product> design system`, `<product> UI guidelines`, `<product> patterns
     empty state loading error`. Read the pages; prefer their plain-text or `.md` versions.
   - Look for a community DESIGN.md of the reference; take its principles as a draft, never its numbers.
3. **Normalise.**
   - Write `<dir>/roles.json`: role → id, choosing ids from the site's own variable names (text colour →
     `ink`, page background → `canvas`, primary action, focus ring, hairline, error, success).
   - Write `<dir>/community.json` (role → value) and `<dir>/docs.json` (`{ id, group, value, ref }`) when
     those sources exist.
   - Run `ux-reference normalize <dir>/raw --url <url> --out <dir>/reference.json --roles <dir>/roles.json`
     (plus `--community`, `--docs`). Read every conflict and flag it prints: settle each in the design
     language with one line of reason, or list it as open. Flags are never fixed silently.
   - On a re-run, first copy the old file aside and run `ux-reference drift <old> <new>`; report the
     changes before writing anything.
4. **Write the project's files.** Update section by section; never overwrite a file without asking.
   - **Design language** (`paths.designLanguage`): colour roles with their tag; type scale; spacing; radius;
     shadow; motion (durations, easings, what moves and why); how components look in every state (hover,
     focus, active, disabled, loading, error, empty; which parts exist is `ux-ui-kit:components`); page patterns; banned words and looks; substitutes; and a
     **Principles** section where each principle cites its evidence and says why it works.
   - **Tokens** (`paths.tokens`) in the project's stack (`:root` custom properties, or a Tailwind v4
     `@theme` block when the project uses one): adopted groups only, project-owned names that never carry
     the reference's brand name.
   - **Research** (`paths.research`): one teardown entry per principle, with an id in the project's style.
   - **Patterns** (`paths.patterns`): each candidate pattern with its evidence id and the note "to be
     confirmed by this project's walk for its personas"; a reference pattern is a candidate, not a rule.
   - **`<dir>/map.json`**: project token name → reference id, adopted tokens only.
5. **Check.**
   - `ux-reference diff --tokens <paths.tokens> --reference <dir>/reference.json --map <dir>/map.json`
     prints only `equal` for adopted tokens. It follows local `@import "./x.css"` and resolves `var()` chains,
     so pass the file that pulls the base tokens in (or several `--tokens` files). An `unresolved` row names a
     custom property no file read sets: fix the chain or add the file, never count it as a difference.
   - Contrast on the written tokens: text 4.5:1, marks 3:1, every theme (`checkPairs` from `ux-ui-kit/contrast`).
   - Every value in the design language has a tag; no `inferred` value is written as `measured`.
6. **Report** (in the config's `language`): first line, what the project now has and the one next action.
   Then what was adopted and what stayed the project's own; each conflict and how it was settled; what is
   only `inferred`; which product states are still uncovered; candidate HIG rules as "Rules to add"
   (next free id, page, one line). The HIG itself is not edited here. The next action is usually
   `ux-ui-kit:components`.

## What never enters the project

- The reference's logos, photographs, illustrations, icon sets, marketing copy and font files. Values (hex,
  px, ms, curves) may. A proprietary font gets a named substitute.
- Screenshots of a third-party reference: they stay in the ignored `<dir>/raw/` and `<dir>/shots/`, and
  `.gitignore` lists both. Shots of the owner's own product may be committed.
- A value or principle with no tag, and a pattern applied without the project's personas.

## Checklist

- [ ] Config and `.ux-ui-kit/rules/design.md` read; at most three questions asked
- [ ] designlang run at the pinned version; official docs searched; community draft checked against `measured`
- [ ] `reference.json`, `roles.json`, `map.json` written; every conflict and flag settled or listed
- [ ] Design language, tokens, research, patterns written; adopted tokens diff as `equal`; contrast passes
- [ ] No reference assets committed; `raw/` and `shots/` ignored
- [ ] Report opens with what the project now has and one next action
