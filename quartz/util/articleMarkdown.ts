/** Remove only a leading YAML frontmatter block; preserve the Markdown body verbatim. */
export function withoutFrontmatter(source: string): string {
  return source.replace(/^\uFEFF?---[\t ]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[\t ]*(?:\r?\n|$)/, "")
}
