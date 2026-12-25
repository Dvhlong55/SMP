// SMP v2 OffscreenCanvas Web Worker — Zero Main-Thread UI Jank (60-120fps)
let canvas = null;
let ctx = null;
let W = 0;
let H = 0;
let DPR = 1;
let mode = 'constellation';
let theme = 'parchment';
let isLowPerf = false;
let isPaused = false;
let particles = [];
let lastDraw = 0;
let rafId = null;

function getPalette() {
  if (theme === 'dark') {
    return {
      dot: 'rgba(92, 225, 230, 0.45)',
      line: 'rgba(92, 225, 230, 0.12)',
      grid: 'rgba(92, 225, 230, 0.06)',
    };
  }
  if (theme === 'parchment') {
    return {
      dot: 'rgba(171, 51, 52, 0.34)',
      line: 'rgba(171, 51, 52, 0.09)',
      grid: 'rgba(139, 98, 52, 0.07)',
    };
  }
  return {
    dot: 'rgba(0, 158, 179, 0.35)',
    line: 'rgba(0, 158, 179, 0.09)',
    grid: 'rgba(15, 23, 42, 0.05)',
  };
}

function resizeCanvas(w, h, dpr, lowPerf) {
  W = w;
  H = h;
  isLowPerf = !!lowPerf;
  DPR = isLowPerf ? 1 : Math.min(dpr || 1, 2);
  if (!canvas) return;
  canvas.width = Math.max(1, Math.floor(W * DPR));
  canvas.height = Math.max(1, Math.floor(H * DPR));
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  spawn();
}

function spawn() {
  particles = [];
  const count = isLowPerf
    ? Math.max(12, Math.min(20, Math.floor((W * H) / 55000)))
    : Math.max(22, Math.min(42, Math.floor((W * H) / 38000)));
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      r: 1.6 + Math.random() * 1.6,
    });
  }
}

function drawFrame(ts) {
  rafId = requestAnimationFrame(drawFrame);
  if (!ctx || isPaused || mode === 'off') return;
  if (isLowPerf && ts - lastDraw < 33) return; // 30fps battery-friendly cap on touch/iPad
  lastDraw = ts;

  ctx.clearRect(0, 0, W, H);
  const pal = getPalette();

  if (mode === 'grid') {
    const step = 44;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
    return;
  }

  // Default: Constellation
  const maxDist = isLowPerf ? 125 : 155;
  const maxDistSq = maxDist * maxDist;
  ctx.lineWidth = 1;
  ctx.strokeStyle = pal.line;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;
  }

  ctx.beginPath();
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < maxDistSq) {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
    }
  }
  ctx.stroke();

  ctx.fillStyle = pal.dot;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

self.onmessage = (e) => {
  const msg = e.data || {};
  if (msg.type === 'init') {
    canvas = msg.canvas;
    ctx = canvas.getContext('2d');
    mode = msg.mode || 'constellation';
    theme = msg.theme || 'parchment';
    resizeCanvas(msg.width, msg.height, msg.dpr, msg.isLowPerf);
    if (!rafId) rafId = requestAnimationFrame(drawFrame);
  } else if (msg.type === 'resize') {
    resizeCanvas(msg.width, msg.height, msg.dpr, msg.isLowPerf);
  } else if (msg.type === 'config') {
    if (msg.mode) mode = msg.mode;
    if (msg.theme) theme = msg.theme;
    if (mode === 'off' && ctx) ctx.clearRect(0, 0, W, H);
  } else if (msg.type === 'pause') {
    isPaused = !!msg.paused;
  }
};
