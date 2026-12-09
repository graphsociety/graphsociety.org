/**
 * Self-hosted copies of the libraries that community plugins load from CDNs. The plugins
 * hardcode their URLs, so the build rewrites them in emitted pages and scripts to the copies in
 * quartz/static/vendor, which keep each release's file names and bytes (the graph plugin checks
 * d3 and pixi.js against their SRI hashes). vendor.test.ts fails when a plugin update changes
 * a URL, so a new version is copied in rather than silently fetched from the CDN again.
 */
export const VENDORED_URLS: ReadonlyArray<readonly [cdn: string, local: string]> = [
  // @quartz-community/latex: stylesheet, its fonts (relative to it), and copy-tex.
  ["https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/", "static/vendor/katex-0.16.11/"],
  // @quartz-community/graph
  ["https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js", "static/vendor/d3-7.9.2/d3.min.js"],
  [
    "https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js",
    "static/vendor/pixi.js-8.23.0/pixi.min.js",
  ],
]

/**
 * Rewrites vendored CDN URLs in `text` to root-relative paths under the site's base path
 * (`/` for graphsociety.org), which resolve the same from every page and from module scripts.
 */
export function selfHostVendored(text: string, baseUrl: string | undefined): string {
  if (!text.includes("https://cdn")) return text
  const base = new URL(`https://${baseUrl ?? "example.com"}`).pathname.replace(/\/?$/, "/")
  for (const [cdn, local] of VENDORED_URLS) {
    text = text.replaceAll(cdn, base + local)
  }
  return text
}
