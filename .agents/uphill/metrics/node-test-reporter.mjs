/**
 * A reporter for `node --test` that writes one JSON line per test that is not a suite, with its
 * file, name, outcome, and the first line of its error. code.ts reads these lines.
 *
 * @module
 */

export default async function* reporter(source) {
  for await (const event of source) {
    if (event.type !== "test:pass" && event.type !== "test:fail") continue
    const { data } = event
    if (data.details?.type === "suite") continue
    const error = data.details?.error
    const cause = error?.cause ?? error
    yield `${JSON.stringify({
      file: data.file,
      name: data.name,
      passed: event.type === "test:pass",
      skipped: Boolean(data.skip || data.todo),
      message: cause ? String(cause.message ?? cause).split("\n")[0] : undefined,
    })}\n`
  }
}
