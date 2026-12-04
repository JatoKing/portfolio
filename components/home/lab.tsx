"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { goTo } from "./nav";

/* ── 1. A bridge of joints: drag it and it holds together ──────────────────── */

type P = { x: number; y: number; px: number; py: number; pinned: boolean };

/**
 * Verlet physics, the plain way: points keep their momentum, sticks keep their length, the
 * two end joints are anchored. Drag any joint and the structure answers as a whole.
 */
function Bridge() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reset = useRef<() => void>(() => {});

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(cv);
    const ink = css.getPropertyValue("--ink").trim() || "#ecebe7";
    const accent = css.getPropertyValue("--accent").trim() || "#ff5a1f";
    let W = 0, H = 0, dpr = 1, raf = 0, running = false, visible = false;
    let pts: P[] = [], sticks: [number, number, number][] = [];
    let drag = -1;

    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const n = 11, span = W * 0.84, x0 = (W - span) / 2, y0 = H * 0.42, deck = Math.min(46, H * 0.16);
      pts = []; sticks = [];
      // Two rows of joints, a deck and a chord, braced like a truss.
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
        const x = x0 + (span * i) / (n - 1), y = y0 + r * deck;
        pts.push({ x, y, px: x, py: y, pinned: i === 0 || i === n - 1 });
      }
      const len = (a: number, b: number) => Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y);
      const link = (a: number, b: number) => sticks.push([a, b, len(a, b)]);
      // Cross-braced, so it holds its shape and only gives where it is pulled.
      for (let i = 0; i < n - 1; i++) { link(i, i + 1); link(n + i, n + i + 1); link(i, n + i + 1); link(i + 1, n + i); }
      for (let i = 0; i < n; i++) link(i, n + i);
    };
    reset.current = () => { build(); draw(); };

    const step = () => {
      for (const p of pts) {
        if (p.pinned) continue;
        const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 0.12;
      }
      for (let k = 0; k < 16; k++) {
        for (const [a, b, l] of sticks) {
          const A = pts[a], B = pts[b];
          const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, diff = (d - l) / d / 2;
          if (!A.pinned && a !== drag) { A.x += dx * diff; A.y += dy * diff; }
          if (!B.pinned && b !== drag) { B.x -= dx * diff; B.y -= dy * diff; }
        }
        for (const p of pts) { p.x = Math.min(W - 6, Math.max(6, p.x)); p.y = Math.min(H - 6, Math.max(6, p.y)); }
      }
    };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const [a, b] of sticks) { ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); }
      ctx.stroke();
      ctx.globalAlpha = 1;
      pts.forEach((p, k) => {
        const s = k === drag ? 12 : p.pinned ? 10 : 7;
        ctx.fillStyle = k === drag || p.pinned ? accent : ink;
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      });
    };
    const loop = () => { step(); draw(); raf = requestAnimationFrame(loop); };
    const start = () => { if (!running && visible && !reduce) { running = true; raf = requestAnimationFrame(loop); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    const local = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      const l = local(e);
      let best = -1, bd = 36;
      pts.forEach((p, k) => { const d = Math.hypot(p.x - l.x, p.y - l.y); if (d < bd && !p.pinned) { bd = d; best = k; } });
      if (best < 0) return;
      drag = best;
      cv.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      if (drag < 0) return;
      const l = local(e);
      const p = pts[drag];
      p.x = l.x; p.y = l.y;
      if (reduce) { for (let i = 0; i < 40; i++) step(); draw(); }
    };
    const up = () => { drag = -1; if (reduce) draw(); };

    build(); draw();
    const ro = new ResizeObserver(() => { build(); draw(); });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); });
    io.observe(cv);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    return () => {
      stop(); ro.disconnect(); io.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="lb__canvas lb__canvas--drag" role="img" aria-label="A truss bridge of joints that can be dragged with the pointer or a finger" />
      <p className="lb__how">Drag any joint. The orange ends are anchored; the rest gives and springs back. <button type="button" onClick={() => reset.current()}>Rebuild the bridge</button></p>
    </>
  );
}

/* ── 2. One word, two axes ────────────────────────────────────────────────── */

/** The page's own variable typeface, driven by two sliders or by the pointer across the stage. */
function Axes() {
  const [w, setW] = useState(100);
  const [g, setG] = useState(500);
  const stage = useRef<HTMLDivElement>(null);
  const follow = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = stage.current!.getBoundingClientRect();
    setW(Math.round(62 + ((e.clientX - r.left) / r.width) * 63));
    setG(Math.round(100 + (1 - (e.clientY - r.top) / r.height) * 800));
  };
  return (
    <>
      <div ref={stage} className="lb__type" onPointerMove={follow}>
        <span style={{ fontVariationSettings: `"wdth" ${w}`, fontWeight: g }}>build</span>
      </div>
      <div className="lb__sliders">
        <label>Width <input type="range" min={62} max={125} value={w} onChange={e => setW(+e.target.value)} /></label>
        <label>Weight <input type="range" min={100} max={900} step={10} value={g} onChange={e => setG(+e.target.value)} /></label>
      </div>
      <p className="lb__how">Move across the word, or use the sliders. <code>{`font-variation-settings: "wdth" ${w}; font-weight: ${g};`}</code></p>
    </>
  );
}

/* ── 3. Tiles that make a pattern ─────────────────────────────────────────── */

/**
 * Truchet tiles: one tile with two quarter arcs, rotated per cell. Click a tile to turn it;
 * shuffle for a new pattern. Lines always meet at the edges, so any layout is a whole drawing.
 */
function Tiles() {
  const N = 8;
  const [turns, setTurns] = useState<number[]>(() => Array.from({ length: N * N }, (_, k) => ((k * 7 + 3) % 5) % 2));
  const shuffle = () => setTurns(t => t.map(() => (Math.random() < 0.5 ? 0 : 1)));
  return (
    <>
      <div className="lb__tiles" role="group" aria-label="Pattern tiles">
        {turns.map((t, k) => (
          <button key={k} type="button" className={t ? "is-turned" : ""} aria-label={`Tile ${k + 1}, turn it`} onClick={() => setTurns(all => all.map((v, i) => (i === k ? 1 - v : v)))}>
            <svg viewBox="0 0 40 40" aria-hidden><path d="M20,0 A20,20 0 0 0 0,20 M40,20 A20,20 0 0 0 20,40" /></svg>
          </button>
        ))}
      </div>
      <p className="lb__how">Click any tile to turn it. <button type="button" onClick={shuffle}>Shuffle the pattern</button></p>
    </>
  );
}

/**
 * The lab: three small working experiments, each one a single idea from the rest of the page
 * taken apart. Optional by design: a link at the top skips straight to the contact.
 */
export function Lab() {
  const root = useRef<HTMLElement>(null);
  useScrollScene(root, ({ reduce }, el) => {
    if (reduce) return;
    gsap.from(el.querySelectorAll(".lb__head > *"), { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, immediateRender: false, scrollTrigger: { trigger: el, start: "top bottom", once: true } });
    gsap.from(el.querySelectorAll(".lb__cell"), { clipPath: "inset(100% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut", stagger: 0.12, immediateRender: false, scrollTrigger: { trigger: el.querySelector(".lb__grid"), start: "top bottom", once: true } });
  });
  return (
    <section ref={root} id="lab" className="lb" data-theme="dark" aria-labelledby="lb-title">
      <header className="lb__head">
        <h2 id="lb-title">The lab</h2>
        <p>Three small working pieces from the bench. Play, or <a href="#contact" onClick={e => goTo("contact", e)}>skip to contact</a>.</p>
      </header>
      <div className="lb__grid">
        <article className="lb__cell lb__cell--bridge">
          <h3>A structure that holds</h3>
          <Bridge />
        </article>
        <article className="lb__cell lb__cell--axes">
          <h3>One word, two axes</h3>
          <Axes />
        </article>
        <article className="lb__cell lb__cell--tiles">
          <h3>Tiles into a pattern</h3>
          <Tiles />
        </article>
      </div>
    </section>
  );
}
