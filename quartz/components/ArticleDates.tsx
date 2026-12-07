import { QuartzComponent, QuartzComponentProps } from "./types"

function formatDateTime(date: Date, locale: string): string {
  return date.toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "numeric",
    minute: "2-digit",
  })
}

export default function ArticleDates(): QuartzComponent {
  function ArticleDateMetadata({ cfg, fileData, displayClass }: QuartzComponentProps) {
    if (!fileData.text) return null

    const locale = cfg.locale || "en-US"
    const created = fileData.dates?.created
    const modified = fileData.dates?.modified
    const wordCount = fileData.text.trim().split(/\s+/u).filter(Boolean).length
    const minutes = Math.max(1, Math.ceil(wordCount / 200))

    return (
      <p class={[displayClass, "content-meta", "article-dates"].filter(Boolean).join(" ")}>
        {created && (
          <span class="article-date article-created">
            <span class="article-date-label">Created at</span>{" "}
            <time datetime={created.toISOString()}>{formatDateTime(created, locale)}</time>
          </span>
        )}
        {modified && (
          <span class="article-date article-updated">
            <span class="article-date-label">Updated at</span>{" "}
            <time datetime={modified.toISOString()}>{formatDateTime(modified, locale)}</time>
          </span>
        )}
        <span class="article-readtime">{minutes === 1 ? "1 min read" : `${minutes} min read`}</span>
      </p>
    )
  }

  ArticleDateMetadata.css = `
    .content-meta.article-dates {
      display: flex;
      flex-wrap: wrap;
      gap: 0.3rem 0.85rem;
      margin-top: 0;
      color: var(--darkgray);
    }

    .article-date-label {
      font-weight: 600;
      color: var(--dark);
    }
  `

  return ArticleDateMetadata
}
