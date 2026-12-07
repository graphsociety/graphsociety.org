<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/graph-society-dark.svg">
    <img src=".github/assets/graph-society.svg" width="960" alt="graphsociety.org -- source for the Graph Society website. Novelty, nanotech, and nonsense: the three stages of speculative engineering.">
  </picture>
</p>

# [graphsociety.org](https://graphsociety.org/)

The Quartz 5 static-site framework powering <https://graphsociety.org/>. 

## Introduction

We invite you to write articles under the `content/` submodule *(you can use <https://obsidian.md> if you'd like)*. The current landing page uses the local [`quartz-graphcraft`](https://github.com/graphsociety/quartz-graphcraft) plugin.

## Development

```bash
# using ssh?
# git clone --recurse-submodules git@github.com:graphsociety/graphsociety.org.git

git clone --recurse-submodules https://github.com/graphsociety/graphsociety.org.git
cd graphsociety.org/
SHARP_IGNORE_GLOBAL_LIBVIPS=1 npm i

# Serve the the plugin and static site:
npm start
# or serve only the static site:
npx quartz build --serve
```


The [design system is here](./DESIGN.md). Read these guidelines before starting on work that would alter our websites appearance.

For testing the <http://localhost:6565/chat/> page you can clone [`apron-server-go`](https://github.com/apron-chat/apron-server-go) from <https://apron.chat/> and run via:

```bash
# git clone https://github.com/apron-chat/apron-server-go.git
# cd apron-server-go/
go run ./cmd/aprond --email.enable --email.sender log --addr 0.0.0.0:8787 --allow-any-origin
# afterwards click the top left of the sidebar on the http://localhost:6565/chat page,
# update your apron WS URL to point to this apron server
```

## Deploying to [graphsociety.org](https://graphsociety.org)
- Full experience: `./deploy.sh`
- Build locally without SSH or uploading: `./deploy.sh --build-only`
- No colors, no confetti: `NO_COLOR=1 ./deploy.sh`
- No confetti: `NO_CONFETTI=1 ./deploy.sh`

Production deploys require a clean checkout with both the `graphcraft/` and `content/` submodules cloned.
When changing the Quartz 5 `graphcraft/` plugin ensure you commit the updated bundle in the submodule and then update the parent repository's submodule pin *before deploying*.

---
 
<p align="center"><sub>STRANGE SYSTEMS DEPARTMENT • <i>Do NOT let the network escape.</i></sub></p>
