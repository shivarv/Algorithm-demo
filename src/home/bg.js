// Drifting-graph canvas behind the hub pages. Needs <canvas id="bg">.
const cv = document.getElementById('bg');
const ctx = cv.getContext('2d');
let W, H, pts;
function resize() {
  const dpr = Math.min(devicePixelRatio, 2);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.round(Math.min(90, (W * H) / 16000));
  pts = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
    hot: Math.random() < 0.12,
  }));
}
addEventListener('resize', resize);
resize();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame() {
  ctx.clearRect(0, 0, W, H);
  for (const p of pts) {
    if (!reduce) {
      p.x += p.vx;
      p.y += p.vy;
    }
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;
  }
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 140) {
        const hot = a.hot && b.hot;
        ctx.strokeStyle = hot ? `rgba(255,59,92,${0.5 * (1 - d / 140)})` : `rgba(109,139,255,${0.22 * (1 - d / 140)})`;
        ctx.lineWidth = hot ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  for (const p of pts) {
    ctx.fillStyle = p.hot ? '#ff3b5c' : '#6d8bff';
    ctx.globalAlpha = p.hot ? 0.9 : 0.55;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.hot ? 2.6 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!reduce) requestAnimationFrame(frame);
}
frame();
