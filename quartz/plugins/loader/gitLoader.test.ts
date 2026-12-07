import test from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { toPluginImportUrl } from "./gitLoader"

test("plugin imports load rebuilt copy in the same process", async () => {
  const directory = mkdtempSync(path.join(tmpdir(), "quartz-plugin-reload-"))
  const entry = path.join(directory, "plugin bundle.mjs")
  try {
    writeFileSync(entry, 'export default "old copy"')
    const originalUrl = toPluginImportUrl(entry)
    const original = await import(originalUrl)
    assert.equal(original.default, "old copy")
    assert.equal(await import(toPluginImportUrl(entry)), original)

    writeFileSync(entry, 'export default "new copy"')
    const rebuiltUrl = toPluginImportUrl(entry)
    assert.notEqual(rebuiltUrl, originalUrl)
    assert.equal((await import(rebuiltUrl)).default, "new copy")
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test("package specifiers remain unchanged", () => {
  assert.equal(toPluginImportUrl("@quartz-community/search"), "@quartz-community/search")
})
