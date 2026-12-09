/**
 * Runs the project's own checks with machine-readable output, and writes one check per source
 * file or test. Writes the `correctness`, `style`, and `testing` categories.
 *
 * The site and Graphcraft keep their own configurations, as `npm run check` and
 * `npm --prefix graphcraft run check` run them: tsc for each, ESLint for Graphcraft, Prettier with
 * the nearest configuration and ignore files, Node's test runner for the site, and Vitest for
 * Graphcraft. Item paths start at the project root.
 *
 * @module
 */

import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"

import { type Line, run, write } from "./shared.ts"

const root = process.cwd()
const lines: Line[] = []

/** A package whose checks the script runs: the site at the root, and the Graphcraft submodule. */
type Package = { readonly directory: string; readonly prefix: string }
const site: Package = { directory: root, prefix: "" }
const graphcraft: Package = { directory: path.join(root, "graphcraft"), prefix: "graphcraft/" }

/** A tool from the package's own `node_modules/.bin`. */
const bin = (pkg: Package, name: string): string =>
  path.join(pkg.directory, "node_modules/.bin", name)

/** Writes one check per item: a pass, or a fail with the first problems as its note. */
function checks(
  metric: string,
  items: Iterable<string>,
  problems: ReadonlyMap<string, string[]>,
): void {
  for (const item of [...new Set(items)].sort()) {
    const found = problems.get(item)
    lines.push(
      found && found.length > 0
        ? {
            metric,
            item,
            value: "fail",
            note: `${found.length} ${found.length === 1 ? "problem" : "problems"}: ${found.slice(0, 3).join("; ")}`,
          }
        : { metric, item, value: "pass" },
    )
  }
}

/** Groups problems by item. */
function collect(): Map<string, string[]> & { add: (item: string, problem: string) => void } {
  const map = new Map<string, string[]>() as Map<string, string[]> & {
    add: (item: string, problem: string) => void
  }
  map.add = (item, problem) => {
    const list = map.get(item) ?? []
    list.push(problem)
    map.set(item, list)
  }
  return map
}

/**
 * Whether the package's TypeScript program type-checks, from `tsc --noEmit`. One item per
 * program, not per file: a single type error then halves the score instead of hiding among
 * hundreds of passing files. The note names each failing file, line, and error.
 */
function types(pkg: Package, item: string): void {
  const result = run([bin(pkg, "tsc"), "--noEmit", "--pretty", "false"], { cwd: pkg.directory })
  const errors = [...result.stdout.matchAll(/^(.+?)\((\d+),\d+\): error (TS\d+): (.+)$/gm)].map(
    (match) =>
      `${pkg.prefix}${path.relative(pkg.directory, path.resolve(pkg.directory, match[1]!))}:${match[2]} ${match[3]} ${match[4]}`,
  )
  if (result.exitCode !== 0 && errors.length === 0)
    throw new Error(
      `tsc in ${pkg.directory} failed without diagnostics:\n${result.stdout}${result.stderr}`,
    )
  checks("types", [item], new Map(errors.length > 0 ? [[item, errors]] : []))
}

/** ESLint problems in each file Graphcraft lints, with its own configuration and no warnings. */
function lint(pkg: Package): void {
  const result = run([bin(pkg, "eslint"), ".", "--format", "json"], { cwd: pkg.directory })
  const start = result.stdout.indexOf("[")
  if (start === -1) throw new Error(`eslint printed no report:\n${result.stderr}`)
  const report = JSON.parse(result.stdout.slice(start)) as {
    filePath: string
    messages: { ruleId: string | null; line?: number; message: string }[]
  }[]
  const problems = collect()
  for (const file of report)
    for (const message of file.messages)
      problems.add(
        pkg.prefix + path.relative(pkg.directory, file.filePath),
        `line ${message.line ?? 0} ${message.message} (${message.ruleId ?? "parser"})`,
      )
  checks(
    "lint",
    report.map((file) => pkg.prefix + path.relative(pkg.directory, file.filePath)),
    problems,
  )
}

/** Whether each file Prettier handles is formatted, with the nearest configuration. */
async function formatted(pkg: Package, files: readonly string[]): Promise<void> {
  const prettier = (await import(
    path.join(pkg.directory, "node_modules/prettier/index.mjs")
  )) as typeof import("prettier")
  // The ignore files Prettier's CLI reads by default, from the directory it runs in.
  const ignorePath = [".gitignore", ".prettierignore"]
    .map((name) => path.join(pkg.directory, name))
    .filter((file) => fs.existsSync(file))
  const items: string[] = []
  const problems = collect()
  for (const file of files) {
    const absolute = path.join(pkg.directory, file)
    if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) continue
    const info = await prettier.getFileInfo(absolute, { ignorePath, resolveConfig: true })
    if (info.ignored || !info.inferredParser) continue
    const item = pkg.prefix + file
    items.push(item)
    const options = (await prettier.resolveConfig(absolute)) ?? {}
    const source = fs.readFileSync(absolute, "utf8")
    const ok = await prettier
      .check(source, { ...options, filepath: absolute })
      .catch((error: Error) => (problems.add(item, error.message.split("\n")[0]!), true))
    if (!ok) problems.add(item, "differs from Prettier's output. Run `npx prettier --write` on it")
  }
  checks("formatted", items, problems)
}

/** The files Git knows in a package: tracked, and untracked but not ignored. */
function gitFiles(pkg: Package): string[] {
  const listed = run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: pkg.directory,
    check: true,
  })
  return [...new Set(listed.stdout.split("\0").filter(Boolean))]
}

/** Each test of the site's suite, run as `npm test` runs it, with a reporter of one JSON line each. */
function nodeTests(): void {
  const reporter = path.join(import.meta.dir, "node-test-reporter.mjs")
  const result = run([
    "node",
    "--import",
    "tsx",
    "--test",
    `--test-reporter=${reporter}`,
    "--test-reporter-destination=stdout",
    "quartz/**/*.test.{js,ts}",
  ])
  const tests = result.stdout
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map(
      (line) =>
        JSON.parse(line) as {
          file?: string
          name: string
          passed: boolean
          skipped: boolean
          message?: string
        },
    )
  if (tests.length === 0)
    throw new Error(`node --test reported no tests:\n${result.stderr.slice(-2000)}`)
  // Node also reports each file as a test of its own. Keep that report only for a file without
  // other tests, such as one that fails to load.
  const wrapper = (test: (typeof tests)[number]): boolean =>
    test.name === test.file || test.name === path.relative(root, test.file ?? "")
  const withTests = new Set(tests.filter((test) => !wrapper(test)).map((test) => test.file))
  const seen = new Map<string, number>()
  for (const test of tests) {
    const file = path.relative(root, test.file ?? "")
    if (wrapper(test) && withTests.has(test.file)) continue
    // Tests in different suites can share a name. Number the repeats so each item is unique.
    const name = wrapper(test) ? file : `${file} > ${test.name}`
    if (wrapper(test) && seen.has(name)) continue
    const count = (seen.get(name) ?? 0) + 1
    seen.set(name, count)
    const item = count === 1 ? name : `${name} (${count})`
    lines.push(
      test.skipped
        ? { metric: "tests", item, value: "skip" }
        : test.passed
          ? { metric: "tests", item, value: "pass" }
          : { metric: "tests", item, value: "fail", note: test.message },
    )
  }
}

/** Each Vitest test of Graphcraft, from its JSON reporter. */
function vitestTests(pkg: Package): void {
  const output = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "uphill-vitest-")), "report.json")
  run([bin(pkg, "vitest"), "run", "--reporter=json", `--outputFile=${output}`], {
    cwd: pkg.directory,
  })
  if (!fs.existsSync(output)) throw new Error("vitest wrote no report")
  const report = JSON.parse(fs.readFileSync(output, "utf8")) as {
    testResults: {
      name: string
      message?: string
      assertionResults: { fullName: string; status: string; failureMessages: string[] }[]
    }[]
  }
  fs.rmSync(path.dirname(output), { force: true, recursive: true })
  for (const file of report.testResults) {
    const relative = pkg.prefix + path.relative(pkg.directory, file.name)
    // A file that fails to load has no tests to list, so the file itself fails.
    if (file.assertionResults.length === 0 && file.message)
      lines.push({
        metric: "tests",
        item: relative,
        value: "fail",
        note: file.message.split("\n")[0],
      })
    for (const test of file.assertionResults) {
      const item = `${relative} > ${test.fullName}`
      lines.push(
        test.status === "passed"
          ? { metric: "tests", item, value: "pass" }
          : test.status === "failed"
            ? {
                metric: "tests",
                item,
                value: "fail",
                note: test.failureMessages[0]?.split("\n")[0],
              }
            : { metric: "tests", item, value: "skip" },
      )
    }
  }
}

types(site, "site")
types(graphcraft, "graphcraft")
lint(graphcraft)
// The site's files include the content submodule, as `npx prettier . --check` reads it.
const contentFiles = gitFiles({ directory: path.join(root, "content"), prefix: "" }).map(
  (file) => `content/${file}`,
)
await formatted(site, [...gitFiles(site), ...contentFiles])
await formatted(graphcraft, gitFiles(graphcraft))
nodeTests()
vitestTests(graphcraft)

write(lines)
