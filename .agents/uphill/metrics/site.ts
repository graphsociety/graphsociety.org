/**
 * Builds the production site, times the build, and reads the output the way a browser parses it
 * before the first paint. Writes the `build`, `footprint`, and `content` categories, with one
 * item per page.
 *
 * The build goes to `.uphill/site`, not `public/`, so the dev server stays untouched. Sizes are
 * gzip at level 6, the compression a stock web server applies to text. Scripts that pages import
 * at run time are measured by lighthouse.ts, which sees every request.
 *
 * @module
 */

import * as fs from "node:fs"
import * as path from "node:path"

import { buildSite, type Line, pages, resolve, walk, write } from "./shared.ts"

const site = ".uphill/site"
const lines: Line[] = []

// The author's surface: one `quartz build` of every note, as deploy.sh runs it.
const build = buildSite(site)
lines.push({ metric: "build-time", value: `${build.milliseconds.toFixed(1)}ms` })
lines.push({ metric: "build-memory", value: `${build.maxRss}B` })

const gzipSizes = new Map<string, number>()
/** Gzip bytes of a file in the built site. */
function gzipSize(file: string): number {
  const known = gzipSizes.get(file)
  if (known !== undefined) return known
  const size = Bun.gzipSync(fs.readFileSync(path.join(site, file)), { level: 6 }).byteLength
  gzipSizes.set(file, size)
  return size
}

/** What one page asks for before its first paint, and what it links to. */
type Page = {
  /** A stub that only redirects, such as an alias. It has no content of its own. */
  redirect: boolean
  /** Local files that block the first render: stylesheets and classic scripts in `<head>`. */
  readonly blockingLocal: Set<string>
  /** Blocking stylesheets and scripts on other origins, such as a font service. */
  readonly blockingRemote: Set<string>
  /** `href`s of `<a>` elements. */
  readonly anchors: Set<string>
  /** Every `id` and `name` in the page, for fragment links. */
  readonly ids: Set<string>
}

const base = "https://site.invalid"

/** The URL a page is served at: Quartz drops `.html`, and `index.html` is its directory. */
function pageUrl(page: string): URL {
  const slug = page.replace(/\.html$/, "").replace(/(^|\/)index$/, "$1")
  return new URL(`/${slug}`, base)
}

/** Decodes the entities that appear in attribute values. lol-html leaves them encoded. */
function decode(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}

/** Reads a page with Bun's HTML parser. */
async function read(page: string): Promise<Page> {
  const result: Page = {
    redirect: false,
    blockingLocal: new Set(),
    blockingRemote: new Set(),
    anchors: new Set(),
    ids: new Set(),
  }
  const block = (reference: string | null): void => {
    if (!reference || reference.startsWith("data:")) return
    const url = new URL(decode(reference), pageUrl(page))
    if (url.origin !== base) return void result.blockingRemote.add(url.href)
    const local = resolve(site, url.pathname)
    if (local) result.blockingLocal.add(local)
  }
  const attribute = (element: HTMLRewriterTypes.Element, name: string): string | null => {
    const value = element.getAttribute(name)
    return value === null ? null : decode(value)
  }

  // A redirect stub puts its refresh inside <noscript>, which the parser reads as text, so match
  // the source, as lighthouse.ts does.
  const source = fs.readFileSync(path.join(site, page), "utf8")
  result.redirect = /http-equiv="refresh"/i.test(source)

  await new HTMLRewriter()
    // A stylesheet blocks rendering unless its media never matches the screen.
    .on("head link[rel~=stylesheet]", {
      element: (element) => {
        const media = element.getAttribute("media")
        if (media !== "print" && !element.hasAttribute("disabled"))
          block(element.getAttribute("href"))
      },
    })
    // A classic script in <head> without async or defer stops the parser until it runs.
    .on("head script[src]", {
      element: (element) => {
        const module = element.getAttribute("type") === "module"
        const deferred = element.hasAttribute("async") || element.hasAttribute("defer")
        if (!module && !deferred) block(element.getAttribute("src"))
      },
    })
    .on("a[href]", { element: (element) => void result.anchors.add(attribute(element, "href")!) })
    .on("[id]", { element: (element) => void result.ids.add(attribute(element, "id")!) })
    .on("a[name]", { element: (element) => void result.ids.add(attribute(element, "name")!) })
    .transform(new Response(source))
    .text()
  return result
}

/** The links on a page whose page or fragment the built site does not have. */
function brokenLinks(page: string, parsed: ReadonlyMap<string, Page>): string[] {
  const broken: string[] = []
  for (const href of parsed.get(page)!.anchors) {
    if (/^(mailto|tel|javascript):/i.test(href)) continue
    const url = new URL(href, pageUrl(page))
    if (url.origin !== base) continue
    const target = resolve(site, url.pathname)
    if (!target) {
      broken.push(href)
      continue
    }
    // An empty fragment and `#top` scroll to the top of any document (HTML's "indicated part").
    const fragment = decodeURIComponent(url.hash.slice(1))
    if (!fragment || fragment.toLowerCase() === "top") continue
    const ids = parsed.get(target)?.ids
    if (ids && !ids.has(fragment)) broken.push(href)
  }
  return broken
}

const all = pages(site)
const parsed = new Map<string, Page>()
for (const page of all) parsed.set(page, await read(page))

for (const page of all) {
  const info = parsed.get(page)!

  // An unwritten note is still a 404 for a reader, whatever the Obsidian vault shows.
  const broken = brokenLinks(page, parsed)
  lines.push(
    broken.length === 0
      ? { metric: "links", item: page, value: "pass" }
      : {
          metric: "links",
          item: page,
          value: "fail",
          note: `${broken.length} broken: ${broken.join(", ")}`,
        },
  )

  if (info.redirect) continue
  const html = gzipSize(page)
  const local = [...info.blockingLocal].sort((a, b) => gzipSize(b) - gzipSize(a))
  const critical = html + local.reduce((sum, file) => sum + gzipSize(file), 0)

  lines.push({ metric: "html-size", item: page, value: `${html}B` })
  lines.push({
    metric: "critical-size",
    item: page,
    value: `${critical}B`,
    note: `HTML ${html} B and ${local.length} blocking files; largest ${local
      .slice(0, 3)
      .map((file) => `${file} ${gzipSize(file)} B`)
      .join(", ")}`,
  })
  lines.push({
    metric: "render-blocking",
    item: page,
    value: `${local.length + info.blockingRemote.size}`,
    note: `${local.length} local and ${info.blockingRemote.size} remote ${[...info.blockingRemote]
      .map((url) => new URL(url).host)
      .join(", ")}`,
  })
}

// What a deploy uploads, by top-level entry, with `static/` one level deeper. A tripwire: the
// baseline records each size, so a large file that joins the deploy shows in review.
const deploy = new Map<string, number>()
for (const file of walk(site)) {
  const parts = file.split("/")
  const key =
    parts.length === 1
      ? "(site root)"
      : parts[0] === "static" && parts.length > 2
        ? `static/${parts[1]}`
        : parts[0]!
  deploy.set(key, (deploy.get(key) ?? 0) + fs.statSync(path.join(site, file)).size)
}
for (const [key, size] of [...deploy].sort((a, b) => b[1] - a[1]))
  lines.push({ metric: "deploy-size", item: key, value: `${size}B` })

write(lines)
