# Algorithm Demos

Step-by-step visualisations of tree traversals and graph cycle detection. Static site, no backend.

**Live site:** https://shivarv.github.io/Algorithm-demo/

| Path | Demo |
| --- | --- |
| `/` | Topic chooser: Trees or Graphs |
| `/tree/` | Tree traversals: BFS, DFS, inorder, preorder, postorder; each tab has its own address, e.g. `/tree/inorder/`. Array → tree, then one step per second with the queue / stack / call stack shown live (vanilla SVG) |
| `/graphs/` | List of the graph demos below |
| `/sccs-demo/` | Tarjan's SCC: circular dependencies in a React import graph (React + three.js) |
| `/dfs-cycle-detection/` | DFS cycle detection: edge-list or random graph, back edges, cycles in red, rest in green (vanilla three.js) |

## Develop
```bash
npm install
npm run dev      # http://localhost:5173/  (pages at /tree/, /graphs/, /sccs-demo/, /dfs-cycle-detection/)
npm run build    # static site in dist/
```
Pushing to `main` deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`).

## Layout
- `index.html`, `src/home/chooser.js`: topic chooser
- `graphs/index.html`, `src/home/graphs.js`: graph demo list (`DEMOS`); `src/home/bg.js` + `style.css` are shared by both hubs
- `tree/index.html`, `src/tree/`: tree traversals (`traversals.js` builds the steps, `main.js` renders them). The build copies the page to `tree/<kind>/index.html` for each traversal (see `treeRoutes` in `vite.config.js`)
- `sccs-demo/index.html`, `src/sccs-demo/`: SCC demo
- `dfs-cycle-detection/index.html`, `src/dfs-cycle-detection/`: DFS demo

To add a demo: create `<name>/index.html` + `src/<name>/`, add it to `build.rollupOptions.input` in `vite.config.js`, and add a card to `DEMOS` in `src/home/graphs.js` (or a topic to `TOPICS` in `src/home/chooser.js`).
