# Repository Guidelines

Follow the [Uphill rules](.agents/uphill/rules.md), which `uphill rules --write` rewrites from each metric's description: @.agents/uphill/rules.md

## Project Structure

This repository runs graphsociety.org on Quartz 5. Site settings and plugin configuration live in `quartz.config.yaml`; `quartz.lock.json` records plugin versions. In `quartz/`, look in `components/` for Preact UI, `plugins/` and `processors/` for build behavior, `styles/graphsociety/` for site styling, and `static/` for assets. The generated site goes to `public/`.

`content/` is the Markdown and attachment submodule. `graphcraft/` is the local Quartz plugin submodule; its implementation lives in `src/` and its tests in `test/`. Read `DESIGN.md` before changing the site's appearance.

## Build and Develop

Use Node 22 or later and npm 10.9.2 or later. From the repository root:

- `git submodule update --init --recursive` checks out the pinned content and plugin.
- `SHARP_IGNORE_GLOBAL_LIBVIPS=1 npm ci` installs site dependencies. Run `npm --prefix graphcraft ci` before working on the plugin.
- `npm start` watches Graphcraft and serves the site on port 6565. Use `npm run quartz -- build --serve` to serve the site without rebuilding the plugin.
- `npm --prefix graphcraft run build` rebuilds the plugin bundle. `./deploy.sh --build-only` generates the site without SSH or uploading.

## Style and Testing

Follow root Prettier settings: two-space indentation, no semicolons, trailing commas, and a 100-character print width. Match nearby names for TypeScript utilities and Preact components. `npm run check` runs TypeScript and Prettier checks; Graphcraft has its own settings and an ESLint check.

Run `npm test` for Quartz's Node test suite. Keep tests beside the relevant code as `*.test.ts` or `*.test.js`. Run `npm --prefix graphcraft run check` for plugin type checking, ESLint, formatting, and Vitest. Add Graphcraft regression tests under `graphcraft/test/` as `*.test.ts`.

