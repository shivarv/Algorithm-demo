import './style.css';
import './bg.js';

// Top-level topics. Each opens its own hub or demo page.
const TOPICS = [
  {
    href: './trees/',
    title: 'Trees',
    tagline: 'BFS · DFS · Inorder · Preorder · Postorder',
    description:
      'Start from a sample array, watch it become a binary tree, then follow each traversal one step at a time. The queue (BFS), stack (DFS) or call stack (recursive traversals) is shown live next to the tree, along with the output so far.',
    tags: ['Binary tree', 'Queue', 'Stack', 'Recursion'],
    art: treeArt,
    accent: '#ffb020',
  },
  {
    href: './graphs/',
    title: 'Graphs',
    tagline: 'Cycle detection in 3D',
    description:
      "Tarjan's strongly connected components on a real import graph, and DFS back-edge detection with white / gray / black colouring, both drawn in 3D with three.js.",
    tags: ['Tarjan', 'SCC', 'DFS', 'three.js'],
    art: graphArt,
    accent: '#ff3b5c',
  },
];

function treeArt() {
  // complete tree of 7; nodes light up in BFS order, level by level
  const P = [[200, 34], [120, 96], [280, 96], [75, 162], [165, 162], [235, 162], [325, 162]];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
  const r = 15;
  const line = ([x1, y1], [x2, y2]) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), k = r / L;
    return `<line class="e" x1="${x1 + dx * k}" y1="${y1 + dy * k}" x2="${x2 - dx * k}" y2="${y2 - dy * k}"/>`;
  };
  return `<svg viewBox="0 0 400 220" class="tree">
    ${edges.map(([a, b]) => line(P[a], P[b])).join('')}
    ${P.map(([x, y], i) => `<circle class="n bfs" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${0.3 + i * 0.45}s"/>`).join('')}
    ${P.map(([x, y], i) => `<text class="nl" x="${x}" y="${y + 4}">${i + 1}</text>`).join('')}
    <text x="200" y="208" class="cap">BFS: 1 2 3 4 5 6 7</text>
  </svg>`;
}

function graphArt() {
  const P = { a: [80, 70], b: [150, 45], c: [130, 120], d: [250, 70], e: [300, 130], f: [215, 160], g: [330, 50] };
  const r = 11;
  const line = (u, v, cls = '') => {
    const [x1, y1] = P[u], [x2, y2] = P[v];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), k = (r + 2) / L;
    return `<line class="e ${cls}" x1="${x1 + dx * k}" y1="${y1 + dy * k}" x2="${x2 - dx * k}" y2="${y2 - dy * k}"/>`;
  };
  return `<svg viewBox="0 0 400 220" class="graph">
    ${line('a', 'b', 'hot')}${line('b', 'c', 'hot')}${line('c', 'a', 'hot')}
    ${line('b', 'd')}${line('d', 'e')}${line('e', 'f')}${line('c', 'f')}${line('d', 'g')}
    ${['a', 'b', 'c'].map((k, i) => `<circle class="n hot" cx="${P[k][0]}" cy="${P[k][1]}" r="${r}" style="animation-delay:${i * 0.2}s"/>`).join('')}
    ${['d', 'e', 'f', 'g'].map((k) => `<circle class="n cool" cx="${P[k][0]}" cy="${P[k][1]}" r="${r}"/>`).join('')}
    <text x="200" y="208" class="cap">cycle a → b → c → a</text>
  </svg>`;
}

document.getElementById('cards').innerHTML = TOPICS.map(
  (d, i) => `
  <a class="card topic" href="${d.href}" style="--accent:${d.accent}; animation-delay:${0.1 + i * 0.12}s">
    <div class="art">${d.art()}</div>
    <div class="body">
      <h2>${d.title}</h2>
      <div class="tagline">${d.tagline}</div>
      <p>${d.description}</p>
      <div class="tags">${d.tags.map((t) => `<span>${t}</span>`).join('')}</div>
      <div class="open">Open ${d.title.toLowerCase()} <b>→</b></div>
    </div>
  </a>`,
).join('');
