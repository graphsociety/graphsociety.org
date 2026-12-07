import { FilePath, QUARTZ, joinSegments } from "../../util/path"
import { QuartzEmitterPlugin } from "../types"
import fs from "fs"
import { glob, toPosixPath } from "../../util/glob"
import { globby } from "globby"
import { dirname } from "path"

export const Static: QuartzEmitterPlugin = () => ({
  name: "Static",
  async *emit({ argv, cfg }) {
    const staticPath = joinSegments(QUARTZ, "static")
    // Static files are found with .gitignore applied, except static/papers/: the PDFs there are
    // too large for git, so they are gitignored but must still be published.
    const fps = [
      ...new Set([
        ...(await glob("**", staticPath, cfg.configuration.ignorePatterns)),
        ...(
          await globby("papers/**", {
            cwd: staticPath,
            ignore: cfg.configuration.ignorePatterns,
            gitignore: false,
          })
        ).map((fp) => toPosixPath(fp) as FilePath),
      ]),
    ]
    const outputStaticPath = joinSegments(argv.output, "static")
    await fs.promises.mkdir(outputStaticPath, { recursive: true })
    for (const fp of fps) {
      const src = joinSegments(staticPath, fp) as FilePath
      const dest = joinSegments(outputStaticPath, fp) as FilePath
      await fs.promises.mkdir(dirname(dest), { recursive: true })
      await fs.promises.copyFile(src, dest)
      yield dest
    }
  },
  async *partialEmit() {},
})
