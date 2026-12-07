import assert from "node:assert/strict"
import { test } from "node:test"
import { withoutFrontmatter } from "./articleMarkdown"

test("copies the original body, preserving Markdown, whitespace, and later dividers", () => {
  const body = '\n# Title\n\n[[A note]] and **bold**  \n\n---\n\n```js\nconst x = "</script>"\n```\n'
  assert.equal(withoutFrontmatter('---\ncopy: true\ntitle: Private metadata\n---\n' + body), body)
})

test("handles BOM, CRLF, and YAML end markers", () => {
  assert.equal(withoutFrontmatter('\uFEFF---\r\ncopy: true\r\n...\r\nBody\r\n'), 'Body\r\n')
})

test("leaves articles without leading frontmatter untouched", () => {
  for (const body of ['# Heading\n\n---\ntext\n---\n', '---\nNo closing delimiter', '']) {
    assert.equal(withoutFrontmatter(body), body)
  }
})
