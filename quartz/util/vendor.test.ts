import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { selfHostVendored, VENDORED_URLS } from "./vendor"

const staticDir = path.join(import.meta.dirname, "..", "static")
const cdnUrl = /https:\/\/(?:cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)\/[^\s"'`)]+/g

test("rewrites vendored CDN URLs to root-relative self-hosted paths", () => {
  const css = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"
  assert.equal(
    selfHostVendored(`<link href="${css}">`, "graphsociety.org"),
    '<link href="/static/vendor/katex-0.16.11/katex.min.css">',
  )
  assert.equal(
    selfHostVendored(css, "example.com/site"),
    "/site/static/vendor/katex-0.16.11/katex.min.css",
  )
  assert.equal(selfHostVendored("no urls", "graphsociety.org"), "no urls")
})

// Each URL a plugin loads at runtime must be vendored; otherwise a plugin update has moved
// to a new release, which belongs in quartz/static/vendor and VENDORED_URLS.
for (const plugin of ["@quartz-community/latex", "@quartz-community/graph"]) {
  test(`${plugin} loads only vendored libraries`, () => {
    const source = readFileSync(fileURLToPath(import.meta.resolve(plugin)), "utf8")
    const urls = new Set(source.match(cdnUrl) ?? [])
    assert.ok(urls.size > 0, `expected ${plugin} to reference its CDN libraries`)
    for (const url of urls) {
      const rewritten = selfHostVendored(url, "graphsociety.org")
      assert.notEqual(rewritten, url, `${url} is not vendored`)
      assert.ok(
        existsSync(path.join(staticDir, "..", rewritten.replace(/^\//, ""))),
        `${url} → ${rewritten} is missing`,
      )
    }
  })
}

test("each vendored path exists", () => {
  for (const [, local] of VENDORED_URLS) {
    assert.ok(existsSync(path.join(staticDir, "..", local)), local)
  }
})
