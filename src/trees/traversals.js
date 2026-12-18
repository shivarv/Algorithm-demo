// Builds a binary tree from an array and turns each traversal into a list of
// snapshots (one per step) that the view renders. Pure functions, no DOM.

// Array layout is heap style: the children of index i are at 2i+1 and 2i+2.
// null (or an empty slot) means "no node here".
export function parseArray(text) {
  const parts = text
    .replace(/^\s*\[|\]\s*$/g, '')
    .split(/[\s,]+/)
    .filter((t) => t.length);
  return parts.map((t) => (/^(null|none|nil|_|#)$/i.test(t) ? null : t.replace(/^['"]|['"]$/g, '')));
}

export function buildTree(arr) {
  const nodes = [];
  const byIndex = new Map();
  arr.forEach((v, i) => {
    if (v === null) return;
    if (i > 0 && !byIndex.has((i - 1) >> 1)) return; // parent missing: unreachable
    const n = { id: i, value: v, left: null, right: null, depth: Math.floor(Math.log2(i + 1)) };
    byIndex.set(i, n);
    nodes.push(n);
    if (i > 0) {
      const p = byIndex.get((i - 1) >> 1);
      if (i % 2 === 1) p.left = n;
      else p.right = n;
    }
  });
  const root = byIndex.get(0) || null;
  // x = inorder position: compact, never overlaps
  let k = 0;
  (function walk(n) {
    if (!n) return;
    walk(n.left);
    n.x = k++;
    walk(n.right);
  })(root);
  const skipped = arr.filter((v, i) => v !== null && !byIndex.has(i)).length;
  return { root, nodes, byIndex, skipped };
}

// Snapshot fields:
//   shown     how many nodes (in array order) are drawn
//   arrIdx    array cell to highlight while building
//   cur       node being worked on
//   visited   ids already output, in order
//   ds        queue / stack / call stack contents (bottom/front first)
//   visit     id output at this step
//   dsIn      id just added to ds; dsOut id just removed
//   edge      [parentId, childId] to highlight
//   line      pseudocode line to highlight
//   msg       explanation (HTML)
//   phase     'build' | 'ready' | 'run' | 'done'

function buildSteps(tree, arr) {
  const steps = [];
  const shownIds = [];
  arr.forEach((v, i) => {
    if (v === null) {
      steps.push({ phase: 'build', shown: shownIds.length, arrIdx: i, msg: `Index <b>${i}</b> is <code>null</code>: no node here.` });
      return;
    }
    const n = tree.byIndex.get(i);
    if (!n) {
      steps.push({ phase: 'build', shown: shownIds.length, arrIdx: i, msg: `Index <b>${i}</b> (${v}) has no parent node, so it is skipped.` });
      return;
    }
    shownIds.push(i);
    const p = (i - 1) >> 1;
    steps.push({
      phase: 'build',
      shown: shownIds.length,
      arrIdx: i,
      cur: i,
      edge: i > 0 ? [p, i] : null,
      msg:
        i === 0
          ? `Index <b>0</b> → <b>${v}</b> is the root.`
          : `Index <b>${i}</b> → <b>${v}</b> is the ${i % 2 ? 'left' : 'right'} child of index ${p} (<b>${tree.byIndex.get(p).value}</b>), since ${i} = 2·${p} + ${i % 2 ? 1 : 2}.`,
    });
  });
  return steps;
}

const PSEUDO = {
  bfs: [
    'queue ← [root]',
    'while queue not empty:',
    '  node ← dequeue()',
    '  visit(node)',
    '  if node.left:  enqueue(node.left)',
    '  if node.right: enqueue(node.right)',
  ],
  dfs: [
    'stack ← [root]',
    'while stack not empty:',
    '  node ← pop()',
    '  visit(node)',
    '  if node.right: push(node.right)',
    '  if node.left:  push(node.left)',
  ],
  inorder: ['inorder(node):', '  if node is null: return', '  inorder(node.left)', '  visit(node)', '  inorder(node.right)'],
  preorder: ['preorder(node):', '  if node is null: return', '  visit(node)', '  preorder(node.left)', '  preorder(node.right)'],
  postorder: ['postorder(node):', '  if node is null: return', '  postorder(node.left)', '  postorder(node.right)', '  visit(node)'],
};

export const TRAVERSALS = {
  bfs: {
    name: 'BFS',
    full: 'Breadth-first search (level order)',
    ds: 'Queue',
    dsHint: 'front → back',
    sample: '10, 6, 15, 3, 8, 12, 20, null, 4, 7, null, null, 13',
    blurb: 'Visit the tree level by level, left to right. A <b>queue</b> (first in, first out) holds the nodes waiting their turn.',
  },
  dfs: {
    name: 'DFS',
    full: 'Depth-first search (iterative, with a stack)',
    ds: 'Stack',
    dsHint: 'bottom → top',
    sample: 'A, B, C, D, E, F, G, null, H',
    blurb: 'Go as deep as possible before backing up. A <b>stack</b> (last in, first out) holds the nodes still to explore. Pushing right before left makes the left side come out first, so the order matches preorder.',
  },
  inorder: {
    name: 'Inorder',
    full: 'Inorder: left → node → right',
    ds: 'Call stack',
    dsHint: 'bottom → top',
    sample: '50, 30, 70, 20, 40, 60, 80, null, 25, 35',
    blurb: 'Visit the left subtree, then the node, then the right subtree. The sample is a binary search tree, so inorder prints the values <b>in sorted order</b>.',
  },
  preorder: {
    name: 'Preorder',
    full: 'Preorder: node → left → right',
    ds: 'Call stack',
    dsHint: 'bottom → top',
    sample: '1, 2, 3, 4, 5, null, 6, null, null, 7, 8',
    blurb: 'Visit the node first, then its left subtree, then its right subtree. Useful for copying or serialising a tree: parents always come before their children.',
  },
  postorder: {
    name: 'Postorder',
    full: 'Postorder: left → right → node',
    ds: 'Call stack',
    dsHint: 'bottom → top',
    sample: '*, +, -, 3, 4, 8, 2',
    blurb: 'Visit both subtrees before the node. The sample is an expression tree for (3 + 4) * (8 − 2): postorder gives it in <b>reverse Polish notation</b>, children before the operator that uses them.',
  },
};

export function pseudocode(kind) {
  return PSEUDO[kind];
}

export function makeSteps(kind, arr) {
  const tree = buildTree(arr);
  const steps = buildSteps(tree, arr);
  const total = tree.nodes.length;
  const val = (id) => `<b>${tree.byIndex.get(id).value}</b>`;
  const visited = [];
  let ds = [];
  const push = (s) =>
    steps.push({ phase: 'run', shown: total, visited: [...visited], ds: [...ds], ...s });

  steps.push({ phase: 'ready', shown: total, visited: [], ds: [], msg: `The tree is ready: ${total} node${total === 1 ? '' : 's'}. Now the ${TRAVERSALS[kind].name} traversal starts.` });

  if (!tree.root) {
    steps.push({ phase: 'done', shown: 0, visited: [], ds: [], msg: 'The tree is empty, so there is nothing to visit.' });
    return { tree, steps };
  }

  if (kind === 'bfs' || kind === 'dfs') {
    const isQ = kind === 'bfs';
    const put = isQ ? 'enqueue' : 'push';
    ds = [0];
    push({ dsIn: 0, cur: 0, line: 0, msg: `Start: ${put} the root ${val(0)}.` });
    while (ds.length) {
      const id = isQ ? ds.shift() : ds.pop();
      const n = tree.byIndex.get(id);
      push({ cur: id, dsOut: id, line: 2, msg: `${isQ ? 'Dequeue' : 'Pop'} ${val(id)} from the ${isQ ? 'front of the queue' : 'top of the stack'}.` });
      visited.push(id);
      push({ cur: id, visit: id, line: 3, msg: `Visit ${val(id)}. Output so far: ${visited.map((v) => tree.byIndex.get(v).value).join(' ')}` });
      const kids = isQ ? [n.left, n.right] : [n.right, n.left];
      for (const c of kids) {
        if (!c) continue;
        ds.push(c.id);
        const side = c === n.left ? 'left' : 'right';
        push({
          cur: id,
          dsIn: c.id,
          edge: [id, c.id],
          line: isQ ? (side === 'left' ? 4 : 5) : side === 'right' ? 4 : 5,
          msg: `${isQ ? 'Enqueue' : 'Push'} ${side} child ${val(c.id)}${isQ ? ' at the back' : ' on top'}.`,
        });
      }
      if (!n.left && !n.right) push({ cur: id, line: 1, msg: `${val(id)} is a leaf: nothing to ${put}.${ds.length ? '' : ` The ${isQ ? 'queue' : 'stack'} is empty, so we stop.`}` });
    }
  } else {
    // recursive traversals: ds is the call stack of node ids
    const fn = kind;
    const L = { pre: kind === 'preorder' ? 2 : null, in: kind === 'inorder' ? 3 : null, post: kind === 'postorder' ? 4 : null };
    const visitLine = L.pre ?? L.in ?? L.post;
    const leftLine = kind === 'preorder' ? 3 : 2;
    const rightLine = kind === 'postorder' ? 3 : 4;
    const visit = (n) => {
      visited.push(n.id);
      push({ cur: n.id, visit: n.id, line: visitLine, msg: `Visit ${val(n.id)}. Output so far: ${visited.map((v) => tree.byIndex.get(v).value).join(' ')}` });
    };
    const rec = (n, parent) => {
      ds.push(n.id);
      push({ cur: n.id, dsIn: n.id, edge: parent != null ? [parent, n.id] : null, line: 0, msg: `Call <code>${fn}(${tree.byIndex.get(n.id).value})</code>.` });
      if (kind === 'preorder') visit(n);
      if (n.left) rec(n.left, n.id);
      else push({ cur: n.id, line: leftLine, msg: `${val(n.id)} has no left child: <code>${fn}(null)</code> returns right away.` });
      if (kind === 'inorder') visit(n);
      if (n.right) rec(n.right, n.id);
      else push({ cur: n.id, line: rightLine, msg: `${val(n.id)} has no right child: <code>${fn}(null)</code> returns right away.` });
      if (kind === 'postorder') visit(n);
      ds.pop();
      const back = parent != null ? ` Back in <code>${fn}(${tree.byIndex.get(parent).value})</code>.` : '';
      push({ cur: parent ?? undefined, dsOut: n.id, line: 0, msg: `<code>${fn}(${tree.byIndex.get(n.id).value})</code> returns.${back}` });
    };
    rec(tree.root, null);
  }

  steps.push({
    phase: 'done',
    shown: total,
    visited: [...visited],
    ds: [],
    msg: `Done! ${TRAVERSALS[kind].name} order: <b>${visited.map((v) => tree.byIndex.get(v).value).join(' → ')}</b>`,
  });
  return { tree, steps };
}
