/*
 * The lattice: the page's signature. A grid of joints, the points where two parts of a system
 * meet. It is drawn on a 2D canvas and lives in two places:
 *
 *   bench     (the first screen) Joints rest on a grid. The pointer is a tool: joints near it
 *             lift toward it and wire themselves together, so moving across the screen sketches
 *             a structure. A click or tap pins a joint, and pinned joints stay wired to each
 *             other: the visitor builds something. As the screen scrolls away, every joint
 *             slides into one line, the line the next sections draw on.
 *   assemble  (the ending) Joints start scattered and lock into a finished grid as the last
 *             section arrives: the build is done.
 *
 * Only transforms what it must: one canvas, one loop, paused whenever the canvas is off
 * screen or the tab is hidden, a single still frame under reduced motion.
 */

export type LatticeMode = "bench" | "assemble";

type Joint = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; sx: number; sy: number; lift: number };

export type Lattice = {
  /** Scroll-linked progress: bench → collapse into a line (0..1); assemble → scattered to whole (0..1). */
  setProgress: (p: number) => void;
  /** Remove every pinned joint. */
  clearPins: () => void;
  pinCount: () => number;
  dispose: () => void;
};

const rnd = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export function createLattice(canvas: HTMLCanvasElement, opts: {
  mode: LatticeMode;
  ink: string;
  accent: string;
  /** Grid pitch in CSS px. */
  pitch?: number;
  onPins?: (n: number) => void;
}): Lattice {
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pitch = opts.pitch ?? 46;
  let W = 0, H = 0, dpr = 1;
  let joints: Joint[] = [];
  let cols = 0;
  const pins = new Set<number>();
  let progress = 0;
  const pointer = { x: -9999, y: -9999, on: false };
  let raf = 0, running = false, visible = false;
  const t0 = performance.now();

  const layout = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    cols = Math.max(4, Math.floor(W / pitch));
    const rows = Math.max(4, Math.floor(H / pitch));
    const ox = (W - (cols - 1) * pitch) / 2, oy = (H - (rows - 1) * pitch) / 2;
    const r = rnd(7);
    joints = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const hx = ox + i * pitch, hy = oy + j * pitch;
      // Where a joint waits before the build: anywhere on the canvas.
      const sx = r() * W, sy = r() * H;
      joints.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, sx, sy, lift: 0 });
    }
    pins.clear();
    opts.onPins?.(0);
  };

  /** Where a joint wants to be at the current progress. */
  const target = (p: Joint, k: number) => {
    if (opts.mode === "bench") {
      // Collapse: every joint slides into one horizontal line along the foot of the canvas.
      const e = progress * progress * (3 - 2 * progress);
      const lx = (k / joints.length) * W, ly = H - 2;
      return { x: p.hx + (lx - p.hx) * e, y: p.hy + (ly - p.hy) * e };
    }
    const e = 1 - Math.pow(1 - progress, 3);
    return { x: p.sx + (p.hx - p.sx) * e, y: p.sy + (p.hy - p.sy) * e };
  };

  const reach = () => Math.min(220, Math.max(140, W * 0.12));

  const step = (dt: number) => {
    const R = reach();
    const pull = opts.mode === "bench" ? 1 - progress : 1;
    for (let k = 0; k < joints.length; k++) {
      const p = joints[k];
      const t = target(p, k);
      let ax = (t.x - p.x) * 60, ay = (t.y - p.y) * 60;
      let lift = 0;
      if (pointer.on && pull > 0) {
        const dx = pointer.x - p.x, dy = pointer.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          lift = (1 - d / R) * pull;
          // Drawn toward the tool, gently: a joint never jumps onto the pointer.
          ax += dx * lift * 26;
          ay += dy * lift * 26;
        }
      }
      if (pins.has(k)) lift = Math.max(lift, 0.6);
      p.lift += (lift - p.lift) * Math.min(1, dt * 10);
      p.vx = (p.vx + ax * dt) * Math.pow(0.0009, dt);
      p.vy = (p.vy + ay * dt) * Math.pow(0.0009, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  };

  const draw = (time: number) => {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Wiring: joints near the tool connect to their near neighbours; pins connect to each other.
    ctx.lineWidth = 1;
    ctx.strokeStyle = opts.ink;
    const near = joints.map((p, k) => ({ p, k })).filter(({ p }) => p.lift > 0.04);
    for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) {
      const A = near[a].p, B = near[b].p;
      const d = Math.hypot(A.x - B.x, A.y - B.y);
      if (d > pitch * 1.6) continue;
      ctx.globalAlpha = Math.min(A.lift, B.lift) * 0.9;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    }
    if (pins.size > 1) {
      const list = [...pins].map(k => joints[k]);
      ctx.strokeStyle = opts.accent;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.9;
      for (let a = 0; a < list.length; a++) {
        // Each pin wires to its two nearest pins: a structure, not a tangle.
        const others = list.filter((_, b) => b !== a).sort((m, n) => Math.hypot(m.x - list[a].x, m.y - list[a].y) - Math.hypot(n.x - list[a].x, n.y - list[a].y)).slice(0, 2);
        for (const o of others) { ctx.beginPath(); ctx.moveTo(list[a].x, list[a].y); ctx.lineTo(o.x, o.y); ctx.stroke(); }
      }
    }

    // Assembled: as the joints lock home, the grid between them is drawn in, the structure finished.
    if (opts.mode === "assemble" && progress > 0.5) {
      const a = Math.pow((progress - 0.5) / 0.5, 2) * 0.35;
      ctx.globalAlpha = a;
      ctx.strokeStyle = opts.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k < joints.length; k++) {
        const p = joints[k];
        const right = (k + 1) % cols !== 0 ? joints[k + 1] : null;
        const down = joints[k + cols];
        if (right) { ctx.moveTo(p.x, p.y); ctx.lineTo(right.x, right.y); }
        if (down) { ctx.moveTo(p.x, p.y); ctx.lineTo(down.x, down.y); }
      }
      ctx.stroke();
    }

    // Joints: small squares, larger and brighter as they lift; pins in the accent.
    for (let k = 0; k < joints.length; k++) {
      const p = joints[k];
      const pinned = pins.has(k);
      const breathe = reduce ? 0 : Math.sin(time / 900 + p.hx * 0.02 + p.hy * 0.03) * 0.15;
      const s = pinned ? 7 : 2 + p.lift * 4 + breathe;
      ctx.globalAlpha = pinned ? 1 : 0.28 + p.lift * 0.72;
      ctx.fillStyle = pinned ? opts.accent : opts.ink;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(now - t0);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduce || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const still = () => {
    // Reduced motion: joints at their targets, one frame.
    joints.forEach((p, k) => { const t = target(p, k); p.x = t.x; p.y = t.y; });
    draw(0);
  };

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
  };
  const move = (e: PointerEvent) => {
    const l = local(e);
    pointer.x = l.x; pointer.y = l.y; pointer.on = l.inside;
  };
  const leave = () => { pointer.on = false; };
  const tap = (e: PointerEvent) => {
    if (opts.mode !== "bench" || progress > 0.3) return;
    // Interactive controls on top of the canvas keep their own clicks.
    if ((e.target as HTMLElement)?.closest("a, button, input, summary, [data-no-pin]")) return;
    const l = local(e);
    if (!l.inside) return;
    let best = -1, bd = Infinity;
    joints.forEach((p, k) => { const d = Math.hypot(p.x - l.x, p.y - l.y); if (d < bd) { bd = d; best = k; } });
    if (best < 0 || bd > pitch) return;
    if (pins.has(best)) pins.delete(best); else pins.add(best);
    opts.onPins?.(pins.size);
    if (reduce) still();
  };

  layout();
  const ro = new ResizeObserver(() => { layout(); if (reduce) still(); });
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start(); else stop();
  });
  io.observe(canvas);
  const vis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", vis);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", tap);
  document.documentElement.addEventListener("pointerleave", leave);
  if (reduce) still();

  return {
    setProgress: p => {
      progress = Math.min(1, Math.max(0, p));
      if (reduce) still();
    },
    clearPins: () => {
      pins.clear();
      opts.onPins?.(0);
      if (reduce) still();
    },
    pinCount: () => pins.size,
    dispose: () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", tap);
      document.documentElement.removeEventListener("pointerleave", leave);
    },
  };
}
