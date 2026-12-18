import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { TRAVERSALS } from './src/tree/traversals.js';

// Multi-page site:
//   /                      -> topic chooser (Trees / Graphs)
//   /tree/                 -> tree traversals, opens on BFS
//   /tree/<kind>/          -> same page on one tab: bfs, dfs, inorder, preorder, postorder
//   /graphs/               -> hub listing the graph demos
//   /sccs-demo/            -> Tarjan's SCC dependency-cycle demo (React)
//   /dfs-cycle-detection/  -> DFS cycle detection in 3D (vanilla three.js)
// base './' = relative asset paths, so dist/ works at https://<user>.github.io/<any-repo-name>/
const root = dirname(fileURLToPath(import.meta.url));
const KINDS = Object.keys(TRAVERSALS);

// GitHub Pages only serves real files, so /tree/<kind>/ needs its own index.html.
// Each is a copy of tree/index.html with its relative paths one level deeper.
// /trees/ (the old address) redirects to /tree/.
function treeRoutes() {
  const kindPath = new RegExp(`^(.*?/tree/)(${KINDS.join('|')})/?(\\?.*)?$`);
  return {
    name: 'tree-routes',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const m = req.url.match(kindPath);
        if (m) req.url = m[1] + 'index.html';
        next();
      });
    },
    writeBundle(opts) {
      const out = opts.dir;
      const html = readFileSync(resolve(out, 'tree/index.html'), 'utf8');
      const deeper = html.replace(/(src|href)="\.\.\//g, '$1="../../');
      for (const k of KINDS) {
        mkdirSync(resolve(out, 'tree', k), { recursive: true });
        writeFileSync(resolve(out, 'tree', k, 'index.html'), deeper);
      }
      mkdirSync(resolve(out, 'trees'), { recursive: true });
      writeFileSync(
        resolve(out, 'trees/index.html'),
        `<!doctype html><meta charset="utf-8"><title>Moved</title>
<script>var h=location.hash.slice(1);location.replace('../tree/'+(h?h+'/':''));</script>
<a href="../tree/">Tree traversals have moved here</a>`,
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), treeRoutes()],
  build: {
    chunkSizeWarningLimit: 700, // three.js is ~510 kB and shared by both demos
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        graphs: resolve(root, 'graphs/index.html'),
        tree: resolve(root, 'tree/index.html'),
        sccs: resolve(root, 'sccs-demo/index.html'),
        dfs: resolve(root, 'dfs-cycle-detection/index.html'),
      },
    },
  },
});
