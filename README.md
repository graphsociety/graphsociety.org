<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/graph-society-dark.svg">
    <img src=".github/assets/graph-society.svg" width="960" alt="graphsociety.org — source for the Graph Society website. Novelty, nanotech, and nonsense: the three stages of speculative engineering.">
  </picture>
</p>

# [graphsociety.org](https://graphsociety.org/)

> Strange systems for strange times.

---

The static-site Quartz 5 framework for <https://graphsociety.org/>. 

## Introduction

Write articles under `content/` *(you can use <https://obsidian.md> if you'd like)*. The current landing page uses the local `quartz-pagecraft` plugin. See [pagecraft here](pagecraft/README.md).

## Development



```bash
git clone https://github.com/graphsociety/graphsociety.org.git

# using ssh?
# git clone --recurse-submodules git@github.com:graphsociety/graphsociety.org.git

SHARP_IGNORE_GLOBAL_LIBVIPS=1 npm i
# starts the plugin and static site dev server:
npm start
# or serve only the static site:
# npx quartz build --serve
```







The [design system is here](./DESIGN.md). Read the design guidelines before starting on changes that alter the Quartz 5 websites appearance. The development server is usually already on, in the event it isn't you can start it with:



For testing the <https://graphsociety.org/chat/> page you can clone `apron-go-server` from <https://apron.chat/> and run via:

```bash
# git clone https://github.com/apron-chat/apron-server-go.git
# cd apron-server-go/
go run ./cmd/aprond --email.enable --email.sender log --addr 0.0.0.0:8787 --allow-any-origin
```


## Deploying to [graphsociety.org](https://graphsociety.org)

- Full experience: `./deploy.sh`
- Build locally without SSH or uploading: `./deploy.sh --build-only`
- No colors, no confetti: `NO_COLOR=1 ./deploy.sh`
- No confetti: `NO_CONFETTI=1 ./deploy.sh`

Production deploys require a clean checkout with both the `graphcraft/` and `content/` submodules cloned.
When changing the Quartz 5 `graphcraft` plugin ensure you commit the updated bundle in the submodule and then update the parent repository's submodule pin *before deploying*.

