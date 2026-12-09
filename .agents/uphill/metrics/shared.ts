/**
 * Helpers that the metric scripts share: the site build, a static server for the built site,
 * metric lines, and child processes. Scripts run from the project root, as Uphill runs them.
 *
 * @module
 */

import * as fs from "node:fs"
import * as path from "node:path"

/** One metric line: `metric [item] value [target <value>] [note <text>]`. */
export type Line = {
  readonly metric: string
  readonly item?: string | undefined
  readonly value: string
  readonly target?: string | undefined
  readonly note?: string | undefined
}

/** Quotes a field for a metric line, escaping `"` and `\`. Collapses whitespace in notes. */
export function quote(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim()
  return `"${flat.replace(/[\\"]/g, (character) => `\\${character}`)}"`
}

/** Appends the lines to the file at `$UPHILL_METRICS`. */
export function write(lines: readonly Line[]): void {
  const file = process.env.UPHILL_METRICS
  if (!file) throw new Error("UPHILL_METRICS is not set. Run this script through `uphill`.")
  const text = lines
    .map((line) =>
      [
        line.metric,
        line.item === undefined ? "" : quote(line.item),
        line.value,
        line.target === undefined ? "" : `target ${line.target}`,
        line.note === undefined || line.note === "" ? "" : `note ${quote(line.note.slice(0, 300))}`,
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join("\n")
  fs.appendFileSync(file, `${text}\n`)
}

/** The result of a child process. */
export type Run = {
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
  /** Wall time in milliseconds. */
  readonly milliseconds: number
  /** Peak resident set size of the process tree's largest process, in bytes. */
  readonly maxRss: number
}

/** Runs a command and returns its output. Throws when `check` is set and the command fails. */
export function run(
  command: readonly string[],
  options: { readonly cwd?: string; readonly check?: boolean } = {},
): Run {
  const start = Bun.nanoseconds()
  const result = Bun.spawnSync([...command], {
    cwd: options.cwd,
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    stderr: "pipe",
    stdout: "pipe",
  })
  const milliseconds = (Bun.nanoseconds() - start) / 1e6
  const outcome = {
    exitCode: result.exitCode ?? 1,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
    milliseconds,
    maxRss: result.resourceUsage?.maxRSS ?? 0,
  }
  if (options.check && outcome.exitCode !== 0) {
    process.stderr.write(outcome.stdout.slice(-4000))
    process.stderr.write(outcome.stderr.slice(-4000))
    throw new Error(`${command.join(" ")} exited with status ${outcome.exitCode}`)
  }
  return outcome
}

/**
 * Builds the production site into `output` with the Graphcraft bundle in the checkout, as
 * `deploy.sh` does. The dev server's `public/` stays untouched, so its live-reload script never
 * reaches a measurement.
 */
export function buildSite(output: string): Run {
  fs.rmSync(output, { force: true, recursive: true })
  return run(["node", "./quartz/bootstrap-cli.mjs", "build", "--output", output], { check: true })
}

/** Lists every file under `directory`, as paths relative to it, sorted. */
export function walk(directory: string): string[] {
  const files: string[] = []
  const visit = (relative: string): void => {
    for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes: true })) {
      const child = relative ? `${relative}/${entry.name}` : entry.name
      if (entry.isDirectory()) visit(child)
      else if (entry.isFile()) files.push(child)
    }
  }
  visit("")
  return files.sort()
}

/** The HTML pages of a built site, as paths relative to it. */
export function pages(site: string): string[] {
  return walk(site).filter((file) => file.endsWith(".html"))
}

/**
 * Resolves a URL path on the built site to a file, the way the production server does: Quartz
 * links pages without `.html`, and a directory serves its `index.html`.
 */
export function resolve(site: string, pathname: string): string | undefined {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, "")
  const candidates =
    clean.endsWith("/") || clean === ""
      ? [`${clean}index.html`]
      : [clean, `${clean}.html`, `${clean}/index.html`]
  for (const candidate of candidates) {
    const file = path.join(site, candidate)
    if (!file.startsWith(path.resolve(site)) && !file.startsWith(site)) continue
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return candidate
  }
  return undefined
}

/** Serves a built site on a free local port, with `404.html` for missing paths. */
export function serve(site: string): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    port: 0,
    fetch: (request) => {
      const file = resolve(site, new URL(request.url).pathname)
      if (file) return new Response(Bun.file(path.join(site, file)))
      const missing = path.join(site, "404.html")
      return fs.existsSync(missing)
        ? new Response(Bun.file(missing), { status: 404 })
        : new Response("Not found", { status: 404 })
    },
  })
}
