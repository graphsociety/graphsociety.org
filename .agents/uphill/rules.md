# Rules

Uphill writes these rules from each metric's `description`. Write code that meets them. `uphill` scores each metric against its target, and `uphill --compare HEAD --compact` lists what a change made worse.

## Build

The Quartz build of the whole site, as deploy.sh runs it.

- Keep the build fast. Do no work per build that does not depend on the notes. At most 250 ms.
- Keep the build's peak memory small. Stream or drop data that later passes do not read. At most 100 MB.

## Footprint

What each page sends before its first paint, read from the production build.

- Keep each page's HTML small. Do not inline large SVG figures or data. Load them after the first paint. At most 7 kB.
- Make everything a page needs for its first paint fit in 14 kB gzipped. Inline or merge the critical CSS, and load the rest of the CSS and every script without blocking the first render. At most 14 kB.
- Block the first render on at most one request. Merge component stylesheets, self-host the fonts, and add `defer` or `type="module"` to each script in <head>. At most 1.
- Ship only files a page links to. Explain each new large file in the deploy.

## Content

Whether readers can follow every link on the site.

- Link only to notes and headings that the site publishes. Write the note, or remove the link, before deploying.

## Performance

Lighthouse lab metrics and the resources behind them, for each page on a mobile profile.

- Paint the first text after one round trip. Remove render-blocking CSS, scripts, and font requests. At most 900 ms.
- Paint each page's largest text or figure within 1 s on a mobile profile. Render it from the HTML, not from a script or a late font. At most 1 s.
- Show the page's content in the first round trips. Do not hide content until scripts or fonts load. At most 1.2 s.
- Keep every task on the main thread under 50 ms. Split long work, and run it after the first paint. At most 50 ms.
- Reserve the space of each figure, graph, and late font, so nothing moves after the first paint. At most 0.01.
- Keep a page's main-thread work under 500 ms. Run graph layouts and figures only when they come into view. At most 500 ms.
- Keep each page under 300 elements. Draw repeated marks in one SVG path or a canvas, not one element each. At most 300.
- Load each page in about 10 requests. Bundle scripts and stylesheets, and import a feature's code only on pages that use it. At most 10.
- Keep each page under 150 kB. Subset and self-host the fonts, and load only the scripts the page uses. At most 150 kB.
- Keep each page's scripts under 30 kB gzipped. Import the graph, chat, and search only where they run. At most 30 kB.
- Serve every font, script, and stylesheet from graphsociety.org. Do not load from font services or CDNs.
- Keep each page's JavaScript heap under 1.5 MB. Release graph and chat state when the reader leaves them. At most 1.5 MB.

## Accessibility

Each Lighthouse accessibility audit with weight, for each page.

- Make each page pass every Lighthouse accessibility audit. Meet WCAG contrast in both themes, give each page one `main` landmark, and give every control a label and a 24 px target.

## Best Practices

Each Lighthouse best-practices audit with weight, for each page.

- Make each page pass every Lighthouse best-practices audit. Log no errors to the console.

## SEO

Each Lighthouse SEO audit with weight, for each page.

- Make each page pass every Lighthouse SEO audit.

## Correctness

Type errors and lint problems in the site and in Graphcraft.

- Fix every type error. Run `npx tsc --noEmit` at the root and in graphcraft/.
- Fix every ESLint problem in Graphcraft, warnings included. Pair each `addEventListener` with `window.addCleanup()`, and avoid `any` and empty blocks.

## Style

Prettier formatting of every file Prettier reads.

- Format every file with Prettier and the configuration nearest it (`npx prettier --write`).

## Testing

Whether each test passes, in the site's suite and Graphcraft's.

- Keep every test passing. Fix the code or the test. Do not skip it.
