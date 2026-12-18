import './style.css';
import { TRAVERSALS, parseArray, makeSteps, pseudocode } from './traversals.js';

const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const S = {
  kind: 'bfs',
  arr: [],
  tree: null,
  steps: [],
  i: 0,
  playing: true,
  timer: null,
  stepMs: 1000,
  els: null, // svg node / edge elements by id
};

// ---------- tabs ----------
const kinds = Object.keys(TRAVERSALS);
$('tabs').innerHTML = kinds
  .map((k) => `<button role="tab" data-k="${k}">${TRAVERSALS[k].name}</button>`)
  .join('');
$('tabs').addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.k;
  if (k && k !== S.kind) {
    history.pushState(null, '', TREE_ROOT + k + '/');
    selectKind(k, true);
  }
});

// URLs: <site>/tree/ opens on BFS; <site>/tree/<kind>/ opens that tab.
// The build writes a copy of this page at tree/<kind>/index.html for each kind.
function kindFromPath() {
  const last = location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop();
  return kinds.includes(last) ? last : null;
}
const TREE_ROOT = (() => {
  const p = location.pathname.replace(/index\.html$/, '');
  const k = kindFromPath();
  return (k ? p.replace(new RegExp(k + '/?$'), '') : p).replace(/\/?$/, '/');
})();
$('home').href = TREE_ROOT + '../';
addEventListener('popstate', () => selectKind(kindFromPath() || 'bfs', true));

function selectKind(k, loadSample) {
  S.kind = k;
  for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.k === k);
  const t = TRAVERSALS[k];
  $('blurb').innerHTML = `<b>${t.full}.</b> ${t.blurb}`;
  $('dsName').textContent = t.ds;
  $('dsHint').textContent = `(${t.dsHint})`;
  if (loadSample) $('arr').value = t.sample;
  start();
}

// ---------- build + run ----------
function start() {
  S.arr = parseArray($('arr').value);
  const { tree, steps } = makeSteps(S.kind, S.arr);
  S.tree = tree;
  S.steps = steps;
  S.i = 0;
  drawTree();
  drawStrip();
  $('code').innerHTML = pseudocode(S.kind)
    .map((l, i) => `<span data-l="${i}">${esc(l)}</span>`)
    .join('\n');
  render(true);
  setPlaying(true);
}

function stepDelay(step) {
  if (!step) return S.stepMs;
  if (step.phase === 'build') return Math.min(550, S.stepMs * 0.55); // tree builds a bit faster
  if (step.phase === 'ready') return S.stepMs * 1.6; // pause on the finished tree
  return S.stepMs;
}

function schedule() {
  clearTimeout(S.timer);
  if (!S.playing) return;
  S.timer = setTimeout(() => {
    if (S.i < S.steps.length - 1) {
      S.i++;
      render(true);
      schedule();
    } else setPlaying(false);
  }, stepDelay(S.steps[S.i]));
}

function setPlaying(p) {
  if (p && S.i >= S.steps.length - 1) {
    S.i = 0;
    render(false);
  }
  S.playing = p;
  $('play').textContent = p ? '❚❚ Pause' : '▶ Play';
  schedule();
}

function go(i) {
  const next = Math.max(0, Math.min(S.steps.length - 1, i));
  const forward = next === S.i + 1;
  S.i = next;
  render(forward);
  schedule(); // restart the timer so the new step gets its full time
}

// ---------- tree drawing ----------
const GX = 58, GY = 82, R = 21, PAD = 34;

function drawTree() {
  const svg = $('tree');
  svg.innerHTML = '';
  const { nodes } = S.tree;
  const maxX = Math.max(0, ...nodes.map((n) => n.x));
  const maxD = Math.max(0, ...nodes.map((n) => n.depth));
  const W = maxX * GX + PAD * 2, H = maxD * GY + PAD * 2 + 14;
  svg.setAttribute('viewBox', `0 0 ${Math.max(W, 200)} ${H}`);
  const off = W < 200 ? (200 - W) / 2 : 0;
  const pos = (n) => [off + PAD + n.x * GX, PAD + 8 + n.depth * GY];

  const gE = document.createElementNS(SVGNS, 'g');
  const gN = document.createElementNS(SVGNS, 'g');
  svg.append(gE, gN);
  const els = { node: new Map(), edge: new Map() };
  for (const n of nodes) {
    for (const c of [n.left, n.right]) {
      if (!c) continue;
      const [x1, y1] = pos(n), [x2, y2] = pos(c);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), k = R / L;
      const line = document.createElementNS(SVGNS, 'line');
      Object.entries({ x1: x1 + dx * k, y1: y1 + dy * k, x2: x2 - dx * k, y2: y2 - dy * k }).forEach(([a, v]) => line.setAttribute(a, v));
      line.setAttribute('class', 'edge');
      line.style.setProperty('--len', L - 2 * R);
      gE.append(line);
      els.edge.set(c.id, line);
    }
    const [x, y] = pos(n);
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'node');
    g.setAttribute('transform', `translate(${x} ${y})`);
    const label = String(n.value);
    const fs = label.length > 3 ? 11 : label.length > 2 ? 13 : 16;
    g.innerHTML = `<circle class="halo" r="${R + 7}"/><circle class="body" r="${R}"/>
      <text class="val" dy="${fs * 0.36}" style="font-size:${fs}px">${esc(label.length > 5 ? label.slice(0, 5) + '…' : label)}</text>
      <g class="badge" transform="translate(${R * 0.78} ${-R * 0.78})"><circle r="9"/><text dy="3.6"></text></g>
      <text class="idx" dy="${R + 15}">[${n.id}]</text>`;
    gN.append(g);
    els.node.set(n.id, g);
  }
  S.els = els;
}

function drawStrip() {
  $('arrStrip').innerHTML = S.arr
    .map((v, i) => `<div class="cell${v === null ? ' nil' : ''}" data-i="${i}"><b>${v === null ? 'null' : esc(v)}</b><small>${i}</small></div>`)
    .join('');
}

// ---------- render one snapshot ----------
function render(animate) {
  const st = S.steps[S.i];
  const { tree } = S;
  const visited = st.visited || [];
  const order = new Map(visited.map((id, k) => [id, k + 1]));
  const inDs = new Set(st.ds || []);
  const shownIds = new Set(tree.nodes.slice(0, st.shown).map((n) => n.id));
  const building = st.phase === 'build';

  for (const n of tree.nodes) {
    const g = S.els.node.get(n.id);
    const cls = ['node'];
    if (!shownIds.has(n.id)) cls.push('hidden');
    else if (order.has(n.id)) cls.push('done');
    else if (inDs.has(n.id)) cls.push('wait');
    if (st.cur === n.id) cls.push('cur');
    if (animate && (st.dsIn === n.id || st.visit === n.id || (building && st.cur === n.id))) cls.push('pop');
    g.setAttribute('class', cls.join(' '));
    g.querySelector('.badge text').textContent = order.get(n.id) || '';
  }
  for (const [childId, line] of S.els.edge) {
    const parentId = (childId - 1) >> 1;
    const cls = ['edge'];
    if (!shownIds.has(childId)) cls.push('hidden');
    else if (building && st.cur === childId && animate) cls.push('grow');
    if (order.has(childId) || inDs.has(childId)) cls.push('lit');
    if (st.edge && st.edge[1] === childId && st.edge[0] === parentId) cls.push('hot');
    line.setAttribute('class', cls.join(' '));
  }

  // array strip
  const lastBuilt = building ? st.arrIdx : S.arr.length;
  for (const c of $('arrStrip').children) {
    const i = +c.dataset.i;
    c.classList.toggle('pending', i > lastBuilt);
    c.classList.toggle('hl', building ? i === st.arrIdx : st.cur === i);
    c.classList.toggle('done', !building && order.has(i));
  }

  // side panel
  const t = TRAVERSALS[S.kind];
  $('phase').textContent =
    building ? 'Step 1 · Building the tree from the array'
    : st.phase === 'ready' ? 'Tree built'
    : st.phase === 'done' ? `${t.name} complete`
    : `Step 2 · ${t.name} traversal`;
  $('msg').innerHTML = st.msg;
  if (animate) {
    $('msg').classList.remove('flash');
    void $('msg').offsetWidth;
    $('msg').classList.add('flash');
  }
  renderDs(st, animate);
  $('out').innerHTML = visited.length
    ? visited
        .map((id, k) => `<span class="chip${animate && st.visit === id ? ' enter' : ''}"><small>${k + 1}</small>${esc(tree.byIndex.get(id).value)}</span>`)
        .join('')
    : `<span class="empty">${building ? 'Building the tree first…' : 'Nothing visited yet'}</span>`;
  for (const l of $('code').children) l.classList.toggle('on', +l.dataset.l === st.line && st.phase === 'run');

  $('counter').textContent = `${S.i + 1} / ${S.steps.length}`;
  $('prev').disabled = $('restart').disabled = S.i === 0;
  $('next').disabled = $('skip').disabled = S.i === S.steps.length - 1;
}

function renderDs(st, animate) {
  const box = $('ds');
  const kind = S.kind;
  const isQ = kind === 'bfs';
  const isCall = !['bfs', 'dfs'].includes(kind);
  box.className = 'ds ' + (isQ ? 'queue' : 'stack');
  const v = (id) => esc(S.tree.byIndex.get(id).value);
  const label = (id) => (isCall ? `<code>${kind}(${v(id)})</code>` : v(id));
  const ds = st.ds || [];
  if (st.phase === 'build' || st.phase === 'ready') {
    box.innerHTML = `<span class="empty">${isQ ? 'Queue' : isCall ? 'Call stack' : 'Stack'} fills once the traversal starts</span>`;
    return;
  }
  let items = ds.map((id, k) => {
    const isNew = animate && id === st.dsIn && k === ds.length - 1;
    const end = isQ ? (k === 0 ? 'front' : k === ds.length - 1 ? 'back' : '') : k === ds.length - 1 ? 'top' : '';
    return `<div class="item${isNew ? ' enter' : ''}${ds.length === 1 ? ' only' : ''}">${label(id)}${end ? `<em>${end}</em>` : ''}</div>`;
  });
  if (animate && st.dsOut != null) {
    const ghost = `<div class="item leave">${label(st.dsOut)}</div>`;
    if (isQ) items.unshift(ghost);
    else items.push(ghost);
  }
  if (!items.length) items = [`<span class="empty">empty</span>`];
  box.innerHTML = items.join('');
}

// ---------- random tree (a BST of depth ≤ 3, so it fits on screen) ----------
function randomArray() {
  const n = 6 + Math.floor(Math.random() * 7);
  const arr = [];
  const vals = new Set();
  let tries = 0;
  while (vals.size < n && tries++ < 400) {
    const v = 1 + Math.floor(Math.random() * 99);
    if (vals.has(v)) continue;
    let i = 0;
    while (arr[i] != null) i = v < arr[i] ? 2 * i + 1 : 2 * i + 2;
    if (i > 14) continue; // deeper than 4 levels
    arr[i] = v;
    vals.add(v);
  }
  const out = Array.from({ length: arr.length }, (_, i) => (arr[i] == null ? 'null' : arr[i]));
  return out.join(', ');
}

// ---------- controls ----------
$('build').onclick = start;
$('sample').onclick = () => {
  $('arr').value = TRAVERSALS[S.kind].sample;
  start();
};
$('random').onclick = () => {
  $('arr').value = randomArray();
  start();
};
$('arr').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') start();
});
$('play').onclick = () => setPlaying(!S.playing);
$('prev').onclick = () => go(S.i - 1);
$('next').onclick = () => go(S.i + 1);
$('restart').onclick = () => go(0);
$('skip').onclick = () => {
  setPlaying(false);
  go(S.steps.length - 1);
};
$('speed').oninput = (e) => {
  S.stepMs = +e.target.value;
  $('speedVal').textContent = (S.stepMs / 1000).toFixed(1) + ' s';
};
addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (e.key === ' ') {
    e.preventDefault();
    setPlaying(!S.playing);
  } else if (e.key === 'ArrowRight') go(S.i + 1);
  else if (e.key === 'ArrowLeft') go(S.i - 1);
});

// old links used #bfs etc.: move them to the path form
const fromHash = location.hash.slice(1);
if (kinds.includes(fromHash)) history.replaceState(null, '', TREE_ROOT + fromHash + '/');
selectKind(kindFromPath() || 'bfs', true);
