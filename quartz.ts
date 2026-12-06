import type { ExplorerOptions } from "@quartz-community/explorer"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import ArticleDates from "./quartz/components/ArticleDates"
import { componentRegistry } from "./quartz/components/registry"
import { QuartzComponent } from "./quartz/components/types"
import { write } from "./quartz/plugins/emitters/helpers"
import type { FullSlug } from "./quartz/util/path"
// Registers the client scripts for the `graphsociety` page frame.
import "./quartz/components/GraphSocietyShell"

const articleDates = ArticleDates()

function replaceContentMeta(
  components: QuartzComponent[] | undefined,
): QuartzComponent[] | undefined {
  if (!components || components.length < 3) return components

  // beforeBody is ordered by configured priority: breadcrumbs, title, metadata, tags.
  return components.map((component, index) => (index === 2 ? articleDates : component))
}

function useArticleDates(layoutConfig: Awaited<ReturnType<typeof loadQuartzLayout>>) {
  layoutConfig.defaults.beforeBody = replaceContentMeta(layoutConfig.defaults.beforeBody)
  for (const pageLayout of Object.values(layoutConfig.byPageType)) {
    pageLayout.beforeBody = replaceContentMeta(pageLayout.beforeBody)
  }
}

const sortExplorer: NonNullable<ExplorerOptions["sortFn"]> = (a, b) => {
  // Explorer serialises this callback for the browser, so keep its inputs here.
  const pins = ["about", "skill-tree", "changelog"]
  const rank = (node: typeof a) => {
    const index = node.isFolder ? -1 : pins.indexOf(node.slugSegment ?? "")
    return index < 0 ? pins.length : index
  }
  const priority = rank(a) - rank(b)
  if (priority !== 0) return priority
  if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
  return (a.displayName || "").localeCompare(b.displayName || "", undefined, {
    numeric: true,
    sensitivity: "base",
  })
}
componentRegistry.setOptionOverrides("explorer", { sortFn: sortExplorer })

const config = await loadQuartzConfig(undefined, useArticleDates)
// The old route carried room and forum state in its hash. A plain meta refresh drops it.
config.plugins.emitters.push({
  name: "ChatCompatibilityRedirect",
  async *emit(ctx, content) {
    const slugs = content.map(([, file]) => file.data.slug)
    if (!slugs.includes("chat" as FullSlug) || slugs.includes("communications" as FullSlug)) return

    yield write({
      ctx,
      slug: "communications" as FullSlug,
      ext: ".html",
      content: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Chat</title>
<link rel="canonical" href="./chat">
<meta name="robots" content="noindex">
<script>location.replace("./chat" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=./chat"></noscript>
</head>
<body><a href="./chat">Open Chat</a></body>
</html>`,
    })
  },
})
export default config
export const layout = await loadQuartzLayout()
