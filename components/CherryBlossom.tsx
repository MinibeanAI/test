
import React, { useEffect, useRef, useCallback } from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Vec2 { x: number; y: number }

interface Branch {
  start: Vec2;
  end: Vec2;
  cp1: Vec2;
  cp2: Vec2;
  thickness: number;
  children: Branch[];
  depth: number;
}

interface Petal {
  // Bezier path anchor points (world space)
  p0: Vec2;   // start
  p1: Vec2;   // ctrl 1
  p2: Vec2;   // ctrl 2
  p3: Vec2;   // end

  t: number;          // progress 0→1 along the bezier
  speed: number;
  size: number;
  angle: number;
  spin: number;
  opacity: number;
  color: string;
  phase: 'attached' | 'drifting' | 'falling';
  attachTimer: number;  // seconds to stay attached
  wobble: number;       // sin wobble frequency
  wobbleAmp: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const PETAL_COLORS = [
  '#FFB7C5', '#FFC0CB', '#FFD1DC', '#FF9EBC',
  '#FBAED2', '#F4A7B9', '#FDE8EE', '#F9C6D0',
];

const WIND_BASE = 0.3;    // base horizontal drift
const GRAVITY   = 0.12;   // downward pull on falling petals
const MAX_PETALS = 180;

// ─── Bezier helpers ───────────────────────────────────────────────────────────

function bezierPoint(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x,
    y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y,
  };
}

function bezierTangent(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 3*(mt*mt*(p1.x-p0.x) + 2*mt*t*(p2.x-p1.x) + t*t*(p3.x-p2.x)),
    y: 3*(mt*mt*(p1.y-p0.y) + 2*mt*t*(p2.y-p1.y) + t*t*(p3.y-p2.y)),
  };
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// ─── Tree generation ──────────────────────────────────────────────────────────

function generateBranch(
  start: Vec2, angle: number, length: number,
  thickness: number, depth: number, maxDepth: number
): Branch {
  const end: Vec2 = {
    x: start.x + Math.sin(angle) * length,
    y: start.y - Math.cos(angle) * length,
  };
  // Control points for the branch curve
  const cp1: Vec2 = {
    x: start.x + Math.sin(angle + rand(-0.2, 0.2)) * length * 0.35,
    y: start.y - Math.cos(angle + rand(-0.2, 0.2)) * length * 0.35,
  };
  const cp2: Vec2 = {
    x: end.x + Math.sin(angle + rand(-0.25, 0.25)) * length * 0.25,
    y: end.y + Math.cos(angle + rand(-0.25, 0.25)) * length * 0.25,
  };

  const children: Branch[] = [];
  if (depth < maxDepth) {
    const numChildren = depth < 2 ? 2 : rand(0, 1) > 0.35 ? 2 : 1;
    const spreadAngle = rand(0.35, 0.7);
    for (let i = 0; i < numChildren; i++) {
      const childAngle = angle + (i === 0 ? -spreadAngle : spreadAngle) * rand(0.8, 1.2);
      const childLength = length * rand(0.55, 0.72);
      const childThickness = thickness * 0.62;
      children.push(generateBranch(end, childAngle, childLength, childThickness, depth + 1, maxDepth));
    }
  }

  return { start, end, cp1, cp2, thickness, children, depth };
}

// ─── Petal spawning ───────────────────────────────────────────────────────────

function spawnPetal(branches: Branch[], w: number, h: number): Petal {
  // Pick a random tip branch
  const tips: Branch[] = [];
  const collectTips = (b: Branch) => {
    if (b.children.length === 0 || b.depth >= 4) tips.push(b);
    b.children.forEach(collectTips);
  };
  branches.forEach(collectTips);

  const branch = tips[Math.floor(Math.random() * tips.length)];

  // Start near a random point on the branch
  const tStart = rand(0.5, 1.0);
  const attachPt = bezierPoint(branch.start, branch.cp1, branch.cp2, branch.end, tStart);

  // Slight attachment wobble
  const p0: Vec2 = { x: attachPt.x + rand(-6, 6), y: attachPt.y + rand(-6, 6) };

  // Drift bezier — the petal blows away in a flowing S-curve
  const windX = rand(80, 220);
  const cp1Offset = { x: rand(20, 80), y: rand(-60, -20) };
  const cp2Offset = { x: rand(60, 150), y: rand(40, 120) };

  const p1: Vec2 = { x: p0.x + cp1Offset.x, y: p0.y + cp1Offset.y };
  const p2: Vec2 = { x: p0.x + cp2Offset.x, y: p0.y + cp2Offset.y };
  const p3: Vec2 = { x: p0.x + windX, y: p0.y + rand(h * 0.3, h * 0.65) };

  return {
    p0, p1, p2, p3,
    t: 0,
    speed: rand(0.003, 0.009),
    size: rand(5, 10),
    angle: rand(0, Math.PI * 2),
    spin: rand(-0.04, 0.04),
    opacity: 1,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    phase: 'attached',
    attachTimer: rand(0.8, 3.5),
    wobble: rand(1.5, 4),
    wobbleAmp: rand(4, 14),
  };
}

// ─── Draw helpers ─────────────────────────────────────────────────────────────

function drawTree(ctx: CanvasRenderingContext2D, branch: Branch, time: number) {
  const sway = Math.sin(time * 0.6 + branch.depth * 0.8) * 0.003 * (branch.depth + 1);

  ctx.beginPath();
  ctx.moveTo(branch.start.x, branch.start.y);
  ctx.bezierCurveTo(
    branch.cp1.x + sway * 10, branch.cp1.y,
    branch.cp2.x + sway * 15, branch.cp2.y,
    branch.end.x + sway * 20,  branch.end.y,
  );
  ctx.lineWidth = Math.max(branch.thickness, 0.6);
  ctx.strokeStyle = branch.depth < 2
    ? `hsl(25, 40%, ${22 + branch.depth * 5}%)`
    : `hsl(20, 35%, ${30 + branch.depth * 4}%)`;
  ctx.stroke();

  branch.children.forEach(c => drawTree(ctx, c, time));
}

function drawPetal(ctx: CanvasRenderingContext2D, pos: Vec2, angle: number, size: number, color: string, opacity: number) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(angle);
  ctx.globalAlpha = opacity;

  // Draw a 5-petal flower shape
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * size * 0.45,
      Math.sin(a) * size * 0.45,
      size * 0.38, size * 0.22,
      a, 0, Math.PI * 2,
    );
    ctx.fillStyle = color;
    ctx.fill();
  }
  // Center
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF0A0';
  ctx.fill();

  ctx.restore();
}

// ─── Component ────────────────────────────────────────────────────────────────

const CherryBlossom: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    branches: Branch[];
    petals: Petal[];
    lastTime: number;
    animId: number;
  }>({ branches: [], petals: [], lastTime: 0, animId: 0 });

  const initTree = useCallback((w: number, h: number) => {
    const trunk: Branch = generateBranch(
      { x: w * 0.42, y: h },
      rand(-0.08, 0.08),
      h * 0.38,
      14,
      0, 5,
    );
    // Second main trunk
    const trunk2: Branch = generateBranch(
      { x: w * 0.42, y: h },
      rand(0.12, 0.22),
      h * 0.28,
      10,
      0, 4,
    );
    stateRef.current.branches = [trunk, trunk2];
    stateRef.current.petals = [];
    // Pre-seed petals
    for (let i = 0; i < 60; i++) {
      const p = spawnPetal(stateRef.current.branches, w, h);
      // Scatter initial progress so they're not all at t=0
      p.attachTimer = rand(0, 3.5);
      if (Math.random() > 0.5) {
        p.phase = 'drifting';
        p.t = rand(0, 0.6);
      }
      stateRef.current.petals.push(p);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      initTree(canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let elapsed = 0;

    const tick = (ts: number) => {
      const dt = Math.min((ts - stateRef.current.lastTime) / 1000, 0.05);
      stateRef.current.lastTime = ts;
      elapsed += dt;

      const { width: W, height: H } = canvas;
      const { branches, petals } = stateRef.current;

      // ── Clear ──
      ctx.clearRect(0, 0, W, H);

      // ── Background gradient ──
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0,   '#e8f4fc');
      bg.addColorStop(0.5, '#f9eef5');
      bg.addColorStop(1,   '#f0e8d0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // ── Ground line ──
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(W, H);
      ctx.strokeStyle = 'rgba(160,120,80,0.15)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // ── Tree ──
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      branches.forEach(b => drawTree(ctx, b, elapsed));

      // ── Spawn new petals ──
      if (petals.length < MAX_PETALS && Math.random() < 0.18) {
        petals.push(spawnPetal(branches, W, H));
      }

      // ── Update & draw petals ──
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];

        if (p.phase === 'attached') {
          // Slight bob while attached
          p.attachTimer -= dt;
          if (p.attachTimer <= 0) p.phase = 'drifting';

          const bob = Math.sin(elapsed * p.wobble * 3) * 2;
          const pos: Vec2 = { x: p.p0.x + bob * 0.5, y: p.p0.y + bob };
          drawPetal(ctx, pos, p.angle + Math.sin(elapsed * 1.5) * 0.2, p.size, p.color, p.opacity);

        } else if (p.phase === 'drifting') {
          p.t += p.speed * (1 + Math.sin(elapsed * p.wobble) * 0.3);
          p.angle += p.spin;

          if (p.t >= 1) {
            // Transition to falling after bezier ends
            p.phase = 'falling';
            const endPt = bezierPoint(p.p0, p.p1, p.p2, p.p3, 1);
            p.p0 = endPt;
            p.t = 0;
          } else {
            const pos = bezierPoint(p.p0, p.p1, p.p2, p.p3, p.t);
            // Wobble perpendicular to path
            const tan = bezierTangent(p.p0, p.p1, p.p2, p.p3, p.t);
            const len = Math.sqrt(tan.x*tan.x + tan.y*tan.y) || 1;
            const perp = { x: -tan.y / len, y: tan.x / len };
            const w = Math.sin(elapsed * p.wobble) * p.wobbleAmp * p.t;
            const finalPos: Vec2 = { x: pos.x + perp.x * w, y: pos.y + perp.y * w };

            drawPetal(ctx, finalPos, p.angle, p.size, p.color, p.opacity);
          }

        } else {
          // falling phase — simple gravity + wind
          p.p0.x += WIND_BASE + Math.sin(elapsed * p.wobble) * 0.8;
          p.p0.y += GRAVITY + Math.abs(Math.sin(elapsed * p.wobble * 0.7)) * 0.4;
          p.angle += p.spin * 0.6;

          if (p.p0.y > H + 20 || p.p0.x > W + 30) {
            petals.splice(i, 1);
            continue;
          }

          // Fade near ground
          const fadeStart = H * 0.85;
          if (p.p0.y > fadeStart) {
            p.opacity = Math.max(0, 1 - (p.p0.y - fadeStart) / (H * 0.15));
          }

          drawPetal(ctx, p.p0, p.angle, p.size, p.color, p.opacity);
        }
      }

      // ── Floating blossom clusters on branches ──
      const drawCluster = (b: Branch) => {
        if (b.depth >= 3) {
          const sway = Math.sin(elapsed * 0.6 + b.depth * 0.8) * 0.003 * (b.depth + 1);
          // Draw 3-6 static blossoms near the branch tip
          const numBlossoms = 3 + Math.floor(b.depth * 0.5);
          for (let k = 0; k < numBlossoms; k++) {
            const t = rand(0.6, 1.0);
            const pt = bezierPoint(b.start, b.cp1, b.cp2, b.end, t);
            const ox = Math.sin(elapsed * 1.2 + k) * 1.5;
            const oy = Math.cos(elapsed * 0.9 + k) * 1.5;
            const col = PETAL_COLORS[k % PETAL_COLORS.length];
            drawPetal(
              ctx,
              { x: pt.x + sway * 20 + ox + rand(-8, 8), y: pt.y + oy + rand(-5, 5) },
              rand(0, Math.PI * 2),
              rand(4, 8),
              col, 0.85 + Math.sin(elapsed + k) * 0.1,
            );
          }
        }
        b.children.forEach(drawCluster);
      };
      branches.forEach(drawCluster);

      stateRef.current.animId = requestAnimationFrame(tick);
    };

    stateRef.current.animId = requestAnimationFrame(ts => {
      stateRef.current.lastTime = ts;
      stateRef.current.animId = requestAnimationFrame(tick);
    });

    return () => {
      cancelAnimationFrame(stateRef.current.animId);
      window.removeEventListener('resize', resize);
    };
  }, [initTree]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
};

export default CherryBlossom;
