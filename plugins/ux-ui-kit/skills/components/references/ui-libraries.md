# UI libraries: where the theme, the parts and the gallery go

Read the row for the config's `uiLibrary` before steps 2, 4, 6 and 7 of `ux-ui-kit:components`. A library not
listed here: read its current theming docs first (the project's docs tool, else the library's site), then
follow the same five questions. Each entry names the version and the pages it was checked against; when the
project's major version differs, check those pages again before writing.

The five questions, per library:

1. **Detect**: which dependency names it, and how to read the major version.
2. **Theme**: where the design language's colours go, light and dark.
3. **Sizes and defaults**: where control height, radius and default variants go (the touch floor lives here).
4. **Parts**: where use as is parts come from, and what wrap means in this library.
5. **Gallery**: how a route renders every state.

## Nuxt UI (`@nuxt/ui`, v4)

Checked against ui.nuxt.com docs: theme/design-system, theme/css-variables, theme/components, installation/nuxt
and installation/vue (2026-12).

- **Detect**: `@nuxt/ui` in `dependencies`; Nuxt app when `nuxt` is there too, else Vue with Vite.
- **Theme**: colour *names* in `app.config.ts` under `ui.colors` (`primary`, `secondary`, `neutral`, …; only
  colours the theme defines). Exact shades and black or white go in the main CSS file after
  `@import "tailwindcss"; @import "@nuxt/ui";`: `:root { --ui-primary: … }` and `.dark { --ui-primary: … }`,
  for example `var(--ui-color-primary-700)` in light and `-200` in dark. Map the design language's colour
  roles to these variables; a role with no `--ui-*` variable is a project custom property.
- **Sizes and defaults**: `theme.defaultVariants` (`{ color, size }`) in `nuxt.config.ts` (`ui` key) or in
  `vite.config.ts` (`ui({ theme: … })`) for Vue; it replaces only defaults that are exactly `primary` or
  `md`. Per component slots, variants, compound variants and default variants: `app.config.ts` `ui.<component>`,
  merged onto the defaults. A mobile surface with a higher touch floor gets a larger size there, or a wrap.
- **Parts**: `U*` components are use as is. Wrap is a project component in `app/components/` (Nuxt
  auto-imports it, so its name carries `componentPrefix`) that renders one `U*` part and adds words or
  behaviour.
- **Gallery**: a page in `app/pages/` (Nuxt) or a router route (Vue). The app needs `<UApp>` at its root for
  toasts, tooltips and overlays.

## shadcn/ui (`components.json`, Tailwind v4)

Checked against github.com/shadcn-ui/ui docs: theming, installation/manual, components-json and the
customization skill (2026-12).

- **Detect**: a `components.json` at the project root; its `aliases.ui` is where parts are installed
  (default `@/components/ui`). There is no runtime package version: the parts are source files in the repo.
- **Theme**: the global CSS file (`app/globals.css` or `src/styles/globals.css`): semantic variables in
  `:root` and `.dark` (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted`,
  `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`, …), exposed to Tailwind through
  `@theme inline { --color-primary: var(--primary); … }`. Map the design language's roles to these names; a
  role shadcn lacks (a status colour) is added as a new variable in all three places.
- **Sizes and defaults**: inside each part's own file, in its `cva` variants (`size`, `variant`) and
  `defaultVariants`. Radius steps derive from `--radius`.
- **Parts**: the parts are copied into the project, so an installed part (`aliases.ui`) keeps its shadcn
  name and stays **use as is** even when its file is edited for the theme, sizes or a new `cva` variant; the
  row's reason lists each edit (`edited: h-11 md:h-8 for the touch floor`). **Wrap** is only a project
  component in `aliases.components` (`paths.components`) that renders one part and adds words or behaviour;
  it carries `componentPrefix`. Install parts with the shadcn CLI, never by hand; when `components.json` or
  `lib/utils` is missing, shadcn is not set up: name it as an owner question and do not write stand-ins.
  Re-running `shadcn add` for an edited part overwrites the edits: the reason column is the list to re-apply.
- **Server components**: with `"rsc": true` in `components.json`, a gallery or part that uses state,
  effects or event handlers starts with `"use client"`.
- **Gallery**: a route in the project's router (`app/gallery/page.tsx` in a Next.js app router project).

## MUI (`@mui/material`, v9)

Checked against github.com/mui/material-ui v9.2.0 docs: customization/palette, customization/density and the
material-ui-styling guide (2026-12).

- **Detect**: `@mui/material` in `dependencies`; major version from it.
- **Theme**: one `createTheme({ colorSchemes: { light: { palette: … }, dark: { palette: … } } })` passed to
  `ThemeProvider`. Map the design language's roles to `palette.primary.main`, `secondary`, `error`, `warning`,
  `info`, `success`, `background`, `text`, `divider`.
- **Sizes and defaults**: `createTheme({ components: { MuiButton: { defaultProps, styleOverrides,
  variants } } })`. `defaultProps.size` sets density; check the measured height of each size against the
  surface's touch floor before choosing it.
- **Parts**: `Mui*` components are use as is. A look change that applies everywhere goes in the theme's
  `components`; **wrap** is a project component around one MUI part that adds words or behaviour. The theme
  is not tree-shaken, so a one-off look is a wrap, not a theme entry.
- **Gallery**: a route in the project's router, inside the same `ThemeProvider` the app uses.

## Vuetify (`vuetify`, v4)

Checked against github.com/vuetifyjs/vuetify v4.2.4 docs: features/theme, features/global-configuration,
features/aliasing (2026-12).

- **Detect**: `vuetify` in `dependencies` (with Nuxt, often through `vuetify-nuxt-module`).
- **Theme**: the plugin file (`src/plugins/vuetify.{js,ts}`): `createVuetify({ theme: { defaultTheme,
  themes: { <name>: { dark, colors: { background, surface, primary, secondary, error, info, success,
  warning, … }, variables: { 'border-color', 'hover-opacity', 'focus-opacity', … } } } } })`. One theme
  object per entry in the config's `themes`; `defaultTheme: 'system'` follows the device.
- **Sizes and defaults**: `createVuetify({ defaults: { global: …, VBtn: { … } } })`; nested defaults
  (`VSelect: { VChip: … }`) need v4.2 or later.
- **Parts**: `V*` components are use as is. **Wrap** for a look only is an alias: `aliases: { AppButtonQuiet:
  VBtn }` plus its own entry in `defaults`; a wrap that adds words or behaviour is a project component.
- **Gallery**: a route in the project's router, inside `<v-app>`.

## `none`

Every part is build. Theme values are the design language's tokens file (`paths.tokens`) read directly;
sizes and defaults live in each part. The gallery is a route in the project's router, or a static page that
loads the tokens file when the project has no router.
