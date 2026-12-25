// SMP v2 OffscreenCanvas Web Worker — 100% Authentic SMP 6-Mode Math Background (Zero Main-Thread Jank)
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

const FORMULA_ITEMS = [
  { type: 'text', text: 'y = sin x', size: 22, depth: 1.0 },
  { type: 'text', text: '∫ dx / sin²x = -cot x + C', size: 20, depth: 0.75 },
  { type: 'text', text: 'ζ(s) = ∑ 1 / nˢ', size: 22, depth: 0.9 },
  { type: 'text', text: 'S = πr²', size: 21, depth: 0.85 },
  { type: 'text', text: 'sin α = 1 / √(1 + cot²α)', size: 17, depth: 0.65 },
  { type: 'text', text: '∫ dx / (a² + x²) = (1/a) arctan(x/a)', size: 18, depth: 0.55 },
  { type: 'text', text: 'φ(pᵏ) = pᵏ⁻¹(p - 1)', size: 18, depth: 0.8 },
  { type: 'text', text: 'V = ⅓ πr²h', size: 20, depth: 0.7 },
  { type: 'circle', r: 28, depth: 0.9 },
  { type: 'triangle', size: 48, depth: 0.85 },
  { type: 'sine', w: 90, h: 36, depth: 0.95 },
  { type: 'parallelogram', w: 68, h: 36, depth: 0.6 },
];

function getThemeColors() {
  switch (theme) {
    case 'dark':
      return {
        fg: 'rgba(226, 242, 255, 0.36)',
        accent: 'rgba(92, 225, 230, 0.5)',
        soft: 'rgba(92, 225, 230, 0.14)',
        grid: 'rgba(92, 225, 230, 0.08)',
      };
    case 'midnight':
      return {
        fg: 'rgba(230, 236, 245, 0.32)',
        accent: 'rgba(240, 192, 64, 0.45)',
        soft: 'rgba(240, 192, 64, 0.14)',
        grid: 'rgba(240, 192, 64, 0.07)',
      };
    case 'espresso':
      return {
        fg: 'rgba(240, 230, 216, 0.3)',
        accent: 'rgba(212, 91, 92, 0.44)',
        soft: 'rgba(212, 91, 92, 0.14)',
        grid: 'rgba(212, 91, 92, 0.08)',
      };
    case 'parchment':
      return {
        fg: 'rgba(140, 45, 45, 0.25)',
        accent: 'rgba(171, 51, 52, 0.35)',
        soft: 'rgba(171, 51, 52, 0.10)',
        grid: 'rgba(140, 45, 45, 0.08)',
      };
    case 'oxford':
      return {
        fg: 'rgba(20, 39, 71, 0.24)',
        accent: 'rgba(29, 78, 216, 0.34)',
        soft: 'rgba(29, 78, 216, 0.10)',
        grid: 'rgba(20, 39, 71, 0.07)',
      };
    case 'botanical':
      return {
        fg: 'rgba(22, 40, 32, 0.24)',
        accent: 'rgba(31, 110, 82, 0.35)',
        soft: 'rgba(31, 110, 82, 0.10)',
        grid: 'rgba(22, 40, 32, 0.07)',
      };
    case 'monochrome':
      return {
        fg: 'rgba(17, 17, 17, 0.22)',
        accent: 'rgba(17, 17, 17, 0.34)',
        soft: 'rgba(17, 17, 17, 0.09)',
        grid: 'rgba(17, 17, 17, 0.06)',
      };
    default: // light
      return {
        fg: 'rgba(0, 110, 130, 0.28)',
        accent: 'rgba(0, 158, 179, 0.38)',
        soft: 'rgba(0, 158, 179, 0.10)',
        grid: 'rgba(0, 110, 130, 0.08)',
      };
  }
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
  if (mode === 'constellation') {
    const count = isLowPerf
      ? Math.max(12, Math.min(22, Math.floor((W * H) / 52000)))
      : Math.max(24, Math.min(48, Math.floor((W * H) / 36000)));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.8 + Math.random() * 1.8,
      });
    }
    return;
  }
  const count = Math.max(14, Math.min(26, Math.floor(W / 65)));
  for (let i = 0; i < count; i++) {
    const tpl = FORMULA_ITEMS[i % FORMULA_ITEMS.length];
    particles.push({
      tpl,
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.28 * tpl.depth,
      vy: (-0.15 - Math.random() * 0.25) * tpl.depth,
      rot: (Math.random() - 0.5) * 0.22,
      vrot: (Math.random() - 0.5) * 0.0008,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function drawFrame(ts) {
  rafId = requestAnimationFrame(drawFrame);
  if (!ctx || isPaused || mode === 'off') return;
  if (isLowPerf && ts - lastDraw < 33) return;
  lastDraw = ts;

  ctx.clearRect(0, 0, W, H);
  const { fg, accent, soft, grid } = getThemeColors();

  // 1. Grid + 3 animated sine waves (exact SMP v1)
  if (mode === 'grid') {
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    const step = 48;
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

    const waves = [
      { y: H * 0.35, amp: 46, freq: 0.006, speed: 0.0009, alpha: 0.65 },
      { y: H * 0.62, amp: 60, freq: 0.0045, speed: -0.0007, alpha: 0.5 },
      { y: H * 0.78, amp: 32, freq: 0.009, speed: 0.0012, alpha: 0.45 },
    ];
    for (let wIdx = 0; wIdx < waves.length; wIdx++) {
      const w = waves[wIdx];
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = w.alpha;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 6) {
        const y = w.y + Math.sin(x * w.freq + ts * w.speed) * w.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // 2. Constellation (default SMP v1)
  if (mode === 'constellation') {
    const maxD = 155;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > W) a.vx *= -1;
      if (a.y < 0 || a.y > H) a.vy *= -1;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < maxD) {
          ctx.strokeStyle = soft;
          ctx.globalAlpha = (1 - d / maxD) * 0.9;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    return;
  }

  // 3. Orbit (5 concentric orbital rings + revolving nodes)
  if (mode === 'orbit') {
    const cx = W * 0.72;
    const cy = H * 0.42;
    const radii = [90, 155, 230, 315, 410];
    ctx.save();
    for (let idx = 0; idx < radii.length; idx++) {
      const r = radii[idx];
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const ang = ts * (0.00025 + idx * 0.00009) * (idx % 2 === 0 ? 1 : -1) + idx * 1.1;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(px, py, 3.2 + (idx % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 4. Dots (radial sine wave ripple across dot matrix)
  if (mode === 'dots') {
    const gap = 38;
    const cx = W * 0.5;
    const cy = H * 0.5;
    ctx.fillStyle = fg;
    for (let x = gap / 2; x < W; x += gap) {
      for (let y = gap / 2; y < H; y += gap) {
        const dist = Math.hypot(x - cx, y - cy);
        const wave = 0.5 + 0.5 * Math.sin(dist * 0.012 - ts * 0.0018);
        ctx.globalAlpha = 0.12 + 0.42 * wave;
        ctx.beginPath();
        ctx.arc(x, y, 1.3 + 1.1 * wave, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return;
  }

  // 5. Horizon (3D perspective vanishing grid)
  if (mode === 'horizon') {
    const vx = W * 0.5;
    const vy = H * 0.46;
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    const rays = 18;
    for (let i = -rays; i <= rays; i++) {
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + i * (W / 14), H + 40);
    }
    ctx.stroke();

    const offset = (ts * 0.028) % 60;
    ctx.strokeStyle = soft;
    for (let k = 1; k <= 12; k++) {
      const p = (k * 60 + offset) / 720;
      const y = vy + p * p * (H - vy + 60);
      ctx.globalAlpha = 0.25 + 0.65 * p;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.lineTo(W, vy);
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }

  // 6. Formulas (floating mathematical expressions & geometry)
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.tpl) continue;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vrot;
    if (p.y < -80) p.y = H + 80;
    if (p.x < -140) p.x = W + 140;
    if (p.x > W + 140) p.x = -140;

    const pulse = 0.72 + 0.28 * Math.sin(ts * 0.001 + p.phase);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = pulse * p.tpl.depth;
    ctx.strokeStyle = fg;
    ctx.fillStyle = fg;
    ctx.lineWidth = 1.4;

    if (p.tpl.type === 'text') {
      ctx.font = 'italic 500 ' + p.tpl.size + 'px "JetBrains Mono", monospace';
      ctx.fillText(p.tpl.text, 0, 0);
    } else if (p.tpl.type === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.tpl.r, 0, Math.PI * 2);
      ctx.moveTo(0, 0);
      ctx.lineTo(p.tpl.r, 0);
      ctx.stroke();
    } else if (p.tpl.type === 'triangle') {
      const s = p.tpl.size;
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, s * 0.4);
      ctx.lineTo(s * 0.6, s * 0.4);
      ctx.lineTo(s * 0.1, -s * 0.55);
      ctx.closePath();
      ctx.stroke();
    } else if (p.tpl.type === 'sine') {
      ctx.beginPath();
      ctx.moveTo(-p.tpl.w / 2, 0);
      ctx.lineTo(p.tpl.w / 2, 0);
      ctx.moveTo(0, p.tpl.h / 2);
      ctx.lineTo(0, -p.tpl.h / 2);
      ctx.stroke();
      ctx.beginPath();
      for (let x = -p.tpl.w / 2; x <= p.tpl.w / 2; x += 4) {
        const y = -Math.sin((x / p.tpl.w) * Math.PI * 2) * (p.tpl.h * 0.38);
        if (x === -p.tpl.w / 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (p.tpl.type === 'parallelogram') {
      const pw = p.tpl.w;
      const ph = p.tpl.h;
      ctx.beginPath();
      ctx.moveTo(-pw * 0.4, ph * 0.4);
      ctx.lineTo(pw * 0.35, ph * 0.4);
      ctx.lineTo(pw * 0.5, -ph * 0.4);
      ctx.lineTo(-pw * 0.25, -ph * 0.4);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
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
    const modeChanged = msg.mode && msg.mode !== mode;
    if (msg.mode) mode = msg.mode;
    if (msg.theme) theme = msg.theme;
    if (mode === 'off' && ctx) {
      ctx.clearRect(0, 0, W, H);
    } else if (modeChanged) {
      spawn();
    }
  } else if (msg.type === 'pause') {
    isPaused = !!msg.paused;
  }
};
