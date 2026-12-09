/**
 * Audits each page of the production build with Lighthouse, then loads it once more to read its
 * JavaScript heap. Writes the `performance`, `accessibility`, `best-practices`, and `seo`
 * categories, with one item per page or per page and audit.
 *
 * Lighthouse runs its default mobile configuration: simulated throttling over a 150 ms, 1.6 Mbps
 * network and a 4 times slower CPU. Its lab metrics are the ones its performance score weighs.
 * The local server sends files uncompressed, so sizes count local text files at gzip level 6, as a
 * stock web server sends them, and remote responses at the bytes Chrome received.
 *
 * @module
 */

import * as fs from "node:fs"
import * as path from "node:path"

import * as ChromeLauncher from "chrome-launcher"
import lighthouse from "lighthouse"
import puppeteer from "puppeteer-core"

import { buildSite, type Line, pages, resolve, serve, write } from "./shared.ts"

const site = ".uphill/lighthouse-site"
const lines: Line[] = []

buildSite(site)

/** Pages that only redirect have no content to audit. */
const audited = pages(site).filter(
  (page) => !/http-equiv="refresh"/i.test(fs.readFileSync(path.join(site, page), "utf8")),
)

/** Lab metrics, by Lighthouse audit, and the metric line each one becomes. */
const labMetrics = {
  "first-contentful-paint": "ms",
  "largest-contentful-paint": "ms",
  "speed-index": "ms",
  "total-blocking-time": "ms",
  "cumulative-layout-shift": "",
} as const

const textTypes = /\.(html|css|js|mjs|json|svg|xml|txt|map)$/i

/** Bytes a stock server sends for a local file: gzip for text, the file itself otherwise. */
function localBytes(file: string): number {
  const bytes = fs.readFileSync(path.join(site, file))
  return textTypes.test(file) ? Bun.gzipSync(bytes, { level: 6 }).byteLength : bytes.byteLength
}

/** One row of Lighthouse's `network-requests` table. */
type Request = {
  readonly url: string
  readonly resourceType?: string
  readonly transferSize?: number
  readonly statusCode?: number
}

/** A table row's node, such as the element behind an audit failure. */
type Node = { readonly selector?: string; readonly nodeLabel?: string }

const server = serve(site)
const origin = `http://localhost:${server.port}`
const chrome = await ChromeLauncher.launch({
  chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
})

try {
  const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}` })
  for (const page of audited) {
    const url = `${origin}/${page.replace(/\.html$/, "").replace(/(^|\/)index$/, "$1")}`
    const result = await lighthouse(url, {
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      port: chrome.port,
    })
    const report = result?.lhr
    if (!report || report.runtimeError)
      throw new Error(
        `${page}: ${report?.runtimeError?.message ?? "Lighthouse returned no report"}`,
      )
    const audit = (id: string) => {
      const found = report.audits[id]
      if (!found) throw new Error(`${page}: Lighthouse has no audit ${id}`)
      if (found.scoreDisplayMode === "error")
        throw new Error(`${page} ${id}: ${found.errorMessage}`)
      return found
    }

    // Lighthouse 13 names the LCP element in its LCP breakdown insight, as a `node` item.
    const lcpElement = (
      (audit("lcp-breakdown-insight").details as { items?: ({ type?: string } & Node)[] })?.items ??
      []
    ).find((item) => item.type === "node")
    for (const [id, unit] of Object.entries(labMetrics)) {
      const value = audit(id).numericValue ?? 0
      lines.push({
        metric: id,
        item: page,
        value: unit ? `${value.toFixed(1)}${unit}` : value.toFixed(4),
        note:
          id === "largest-contentful-paint" && lcpElement
            ? `LCP element ${lcpElement.selector ?? lcpElement.nodeLabel}`
            : undefined,
      })
    }

    // Where the main thread's time goes: script evaluation, style and layout, parsing.
    const breakdown = audit("mainthread-work-breakdown")
    const groups = (
      (breakdown.details as { items?: { groupLabel?: string; duration: number }[] })?.items ?? []
    )
      .slice(0, 3)
      .map((group) => `${group.groupLabel} ${Math.round(group.duration)} ms`)
    lines.push({
      metric: "main-thread-time",
      item: page,
      value: `${(breakdown.numericValue ?? 0).toFixed(1)}ms`,
      note: groups.join(", "),
    })
    // Lighthouse 13 reports the element count in its DOM size insight.
    lines.push({
      metric: "dom-size",
      item: page,
      value: `${audit("dom-size-insight").numericValue ?? 0}`,
    })

    // Every request the page made, including the scripts it imports at run time.
    const requests = (
      (audit("network-requests").details as { items?: Request[] })?.items ?? []
    ).filter((request) => !request.url.startsWith("data:"))
    const sized = requests.map((request) => {
      const parsed = new URL(request.url)
      const local = parsed.origin === origin ? resolve(site, parsed.pathname) : undefined
      return {
        url: local ?? `${parsed.host}${parsed.pathname}`,
        remote: parsed.origin !== origin,
        type: request.resourceType ?? "Other",
        bytes: local ? localBytes(local) : (request.transferSize ?? 0),
      }
    })
    const scripts = sized
      .filter((request) => request.type === "Script")
      .sort((a, b) => b.bytes - a.bytes)
    const heaviest = [...sized].sort((a, b) => b.bytes - a.bytes)
    const remote = [
      ...new Set(
        sized
          .filter((request) => request.remote)
          .map((request) => new URL(`https://${request.url}`).host),
      ),
    ]
    const total = (list: readonly { bytes: number }[]) =>
      list.reduce((sum, request) => sum + request.bytes, 0)

    lines.push({ metric: "requests", item: page, value: `${requests.length}` })
    lines.push({
      metric: "page-weight",
      item: page,
      value: `${total(sized)}B`,
      note: `heaviest ${heaviest
        .slice(0, 3)
        .map((request) => `${request.url} ${request.bytes} B`)
        .join(", ")}`,
    })
    lines.push({
      metric: "script-size",
      item: page,
      value: `${total(scripts)}B`,
      note: `${scripts.length} scripts; largest ${scripts
        .slice(0, 3)
        .map((request) => `${request.url} ${request.bytes} B`)
        .join(", ")}`,
    })
    lines.push(
      remote.length === 0
        ? { metric: "third-party", item: page, value: "pass" }
        : { metric: "third-party", item: page, value: "fail", note: remote.join(", ") },
    )

    // Live JavaScript heap once the page settles, after a full garbage collection.
    const tab = await browser.newPage()
    try {
      await tab.goto(url, { waitUntil: "networkidle2", timeout: 60_000 })
      const session = await tab.createCDPSession()
      await session.send("HeapProfiler.collectGarbage")
      const heap = await session.send("Runtime.getHeapUsage")
      lines.push({ metric: "js-heap", item: page, value: `${heap.usedSize}B` })
    } finally {
      await tab.close()
    }

    // Each audit that counts toward a category score. An audit passes at 0.9, as Lighthouse
    // colors it green. The note names the audit's first failing element.
    for (const category of ["accessibility", "best-practices", "seo"]) {
      for (const reference of report.categories[category]!.auditRefs) {
        if (reference.weight === 0) continue
        const found = audit(reference.id)
        const item = `${page} ${reference.id}`
        if (found.score === null) {
          lines.push({ metric: category, item, value: "skip" })
          continue
        }
        const nodes = (
          found.details?.type === "table" ? ((found.details.items ?? []) as { node?: Node }[]) : []
        ).flatMap((row) => (row.node?.selector ? [row.node.selector] : []))
        const reason = [
          found.title,
          found.displayValue,
          nodes[0],
          nodes.length > 1 ? `and ${nodes.length - 1} more` : "",
        ]
          .filter(Boolean)
          .join(". ")
        lines.push(
          found.score >= 0.9
            ? { metric: category, item, value: "pass" }
            : { metric: category, item, value: "fail", note: reason },
        )
      }
    }
  }
  await browser.disconnect()
} finally {
  chrome.kill()
  await server.stop(true)
}

write(lines)
