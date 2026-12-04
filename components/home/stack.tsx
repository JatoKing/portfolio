"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { STACK } from "./content";

const ALL = STACK.flatMap(l => l.tools);
const byName = new Map(ALL.map(t => [t.name, t]));
/** How many places a tool's card shows before "Show more". */
const SUMMARY = 2;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The stack as a system. Six layers in the order a request travels through them, each tool a
 * joint. Nothing is wired until a tool is chosen: then wires run out from it to every tool it
 * shipped with, each partner lighting up as its wire arrives, while the card above the board
 * turns over to say what the tool is, what it was built with and where it shipped.
 *
 * One piece of state, `selected`, drives all of it. The card shows a lagging copy (`shown`) so
 * the old content can leave before the new arrives; the wires and the partners' highlights are
 * drawn imperatively from `selected`, so rapid switching never stacks timelines or stale wires.
 */
export function Stack() {
  const root = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const wires = useRef<SVGSVGElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const lastHeight = useRef(0);
  const out = useRef<gsap.core.Tween | null>(null);
  const shownRef = useRef<string | null>(null);
  useEffect(() => { shownRef.current = shown; }, [shown]);

  const pick = (name: string) => setSelected(s => (s === name ? null : name));

  /* ── The card: the old content leaves, then the new one arrives ─────────── */

  useEffect(() => {
    const el = card.current;
    out.current?.kill();
    // Already showing it (first render, or a quick switch back): nothing to turn over.
    if (selected === shownRef.current) return;
    if (!el || reduced()) { setShown(selected); setMore(false); return; }
    lastHeight.current = el.offsetHeight;
    out.current = gsap.to(el.querySelectorAll("[data-turn]"), {
      autoAlpha: 0, y: -10, duration: 0.14, ease: "power2.in", overwrite: true,
      onComplete: () => { setShown(selected); setMore(false); },
    });
  }, [selected]);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el || reduced()) return;
    // Height eases from the old content's to the new one's, so the board below never jumps.
    const to = el.offsetHeight;
    if (lastHeight.current && Math.abs(to - lastHeight.current) > 2) {
      gsap.fromTo(el, { height: lastHeight.current }, { height: to, duration: 0.35, ease: "power3.out", clearProps: "height" });
    }
    const tl = gsap.timeline();
    tl.fromTo(el.querySelectorAll("[data-turn]"), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.045 })
      .fromTo(el.querySelector(".sk__name"), { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "expo.out" }, 0);
    return () => { tl.kill(); };
  }, [shown]);

  /* ── The wires: drawn out from the chosen tool, nothing else ever shown ──── */

  useEffect(() => {
    const b = board.current, svg = wires.current;
    if (!b || !svg) return;
    let tl: gsap.core.Timeline | null = null;

    const draw = (animate: boolean) => {
      tl?.kill();
      const box = b.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      svg.setAttribute("width", String(box.width));
      svg.setAttribute("height", String(box.height));

      // Old wires draw back into their origin and go.
      const old = Array.from(svg.querySelectorAll("path"));
      if (animate && old.length && !reduced()) gsap.to(old, { strokeDashoffset: 1, duration: 0.2, ease: "power2.in", onComplete: () => old.forEach(p => p.remove()) });
      else old.forEach(p => p.remove());

      const nodes = Array.from(b.querySelectorAll<HTMLButtonElement>(".sk__node"));
      nodes.forEach(n => n.classList.remove("is-linked"));
      b.classList.toggle("has-sel", !!selected);
      if (!selected) return;

      const tool = byName.get(selected)!;
      const from = b.querySelector<HTMLElement>(`[data-tool="${CSS.escape(selected)}"]`);
      if (!from) return;
      const at = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { l: r.left - box.left, r: r.right - box.left, y: r.top - box.top + r.height / 2 };
      };
      const A = at(from);
      const wired = getComputedStyle(svg).display !== "none";

      const targets = tool.partners.map(name => {
        const t = byName.get(name)!;
        const el = b.querySelector<HTMLButtonElement>(`[data-tool="${CSS.escape(name)}"]`)!;
        const B = at(el);
        let d: string;
        if (t.layer > tool.layer) {
          // To the right: out of the label's end, into the partner's joint.
          const x1 = A.r + 8, x2 = B.l - 8, k = Math.max(36, (x2 - x1) * 0.5);
          d = `M${x1},${A.y} C${x1 + k},${A.y} ${x2 - k},${B.y} ${x2},${B.y}`;
        } else if (t.layer < tool.layer) {
          // To the left: out of the joint, into the partner label's end.
          const x1 = A.l - 8, x2 = B.r + 8, k = Math.max(36, (x1 - x2) * 0.5);
          d = `M${x1},${A.y} C${x1 - k},${A.y} ${x2 + k},${B.y} ${x2},${B.y}`;
        } else {
          // Same layer: a bracket out into the gutter on the left, clear of every label.
          const x = Math.min(A.l, B.l) - 8, bow = 22 + Math.min(40, Math.abs(B.y - A.y) * 0.12);
          d = `M${A.l - 8},${A.y} C${x - bow},${A.y} ${x - bow},${B.y} ${B.l - 8},${B.y}`;
        }
        return { el, d, dist: Math.hypot(B.l - A.l, B.y - A.y) };
      }).sort((p, q) => p.dist - q.dist);

      const instant = !animate || reduced();
      tl = gsap.timeline();
      targets.forEach((t, i) => {
        if (!wired) {
          // No room for wires (narrow screens): the partners light up in turn instead.
          if (instant) t.el.classList.add("is-linked");
          else tl!.call(() => t.el.classList.add("is-linked"), [], 0.06 + i * 0.03);
          return;
        }
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", t.d);
        path.setAttribute("pathLength", "1");
        path.style.strokeDasharray = "1";
        path.style.strokeDashoffset = instant ? "0" : "1";
        svg.appendChild(path);
        if (instant) { t.el.classList.add("is-linked"); return; }
        tl!.to(path, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out" }, 0.08 + i * 0.035)
          .call(() => t.el.classList.add("is-linked"), [], 0.08 + i * 0.035 + 0.42);
      });
    };

    draw(true);
    // Re-laid out (resize, fonts, the card above changing height): redraw in place, no animation.
    let w = b.offsetWidth, h = b.offsetHeight;
    const ro = new ResizeObserver(() => {
      if (b.offsetWidth === w && b.offsetHeight === h) return;
      w = b.offsetWidth; h = b.offsetHeight;
      draw(false);
    });
    ro.observe(b);
    return () => { ro.disconnect(); tl?.kill(); };
  }, [selected]);

  // Escape inside the section clears the choice.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    el.addEventListener("keydown", key);
    return () => el.removeEventListener("keydown", key);
  }, []);

  useScrollScene(root, ({ reduce }, el) => {
    if (reduce) return;
    gsap.from(el.querySelectorAll(".sk__head > *"), { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, immediateRender: false, scrollTrigger: { trigger: el, start: "top bottom", once: true } });
    // The layers set themselves left to right, like a request passing through them.
    gsap.from(el.querySelectorAll(".sk__layer"), { y: 50, autoAlpha: 0, duration: 0.9, ease: "expo.out", stagger: 0.09, immediateRender: false, scrollTrigger: { trigger: board.current, start: "top bottom", once: true } });
  });

  const tool = shown ? byName.get(shown)! : null;
  const uses = tool ? (more ? tool.uses : tool.uses.slice(0, SUMMARY)) : [];

  return (
    <section ref={root} id="stack" className="sk" data-theme="dark" aria-labelledby="sk-title">
      <header className="sk__head">
        <h2 id="sk-title">One system, end to end.</h2>
        <p>Every tool here has shipped. Pick one to see what it was built with and where.</p>
      </header>

      <div ref={card} id="sk-card" className={`sk__card ${tool ? "is-on" : "is-idle"}`} aria-live="polite">
        {tool ? (
          <>
            <div key={`main-${tool.name}`} className="sk__card-main">
              <p className="sk__kicker" data-turn>{STACK[tool.layer].label} layer</p>
              <p className="sk__name" data-turn>{tool.name}</p>
              <div className="sk__partners" data-turn>
                <p className="sk__label">{tool.partners.length ? `Shipped with ${tool.partners.length} other tool${tool.partners.length === 1 ? "" : "s"}` : "Part of the everyday kit"}</p>
                {tool.partners.length ? (
                  <ul>
                    {tool.partners.map(p => (
                      <li key={p}><button type="button" onClick={() => setSelected(p)}>{p}</button></li>
                    ))}
                  </ul>
                ) : (
                  <p className="sk__quiet">Not named in any one project.</p>
                )}
              </div>
            </div>
            <div key={`side-${tool.name}`} className="sk__card-side">
              <p className="sk__label" data-turn>Where it shipped</p>
              {tool.uses.length ? (
                <ul className="sk__uses">
                  {uses.map(u => (
                    <li key={u.where + u.detail} data-turn>
                      <strong>{u.href ? <Link href={u.href}>{u.where}</Link> : u.where}</strong>
                      <span className={more ? "" : "is-clamped"}>{u.detail}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="sk__quiet" data-turn>Used across the work rather than named in a single project.</p>
              )}
              <p className="sk__card-actions" data-turn>
                {tool.uses.length > SUMMARY && (
                  <button type="button" aria-expanded={more} onClick={() => setMore(m => !m)}>
                    {more ? "Show less" : `Show ${tool.uses.length - SUMMARY} more`}
                  </button>
                )}
                <button type="button" onClick={() => setSelected(null)}>Clear selection</button>
              </p>
            </div>
          </>
        ) : (
          <div key="idle" className="sk__idle" data-turn>
            <span className="sk__idle-mark" aria-hidden><i /><i /><i /></span>
            <p>Select a technology to explore how it connects with the rest of the ecosystem.</p>
            <p className="sk__quiet">{ALL.length} tools across {STACK.length} layers, every one of them shipped.</p>
          </div>
        )}
      </div>

      <div ref={board} className="sk__board">
        <svg ref={wires} className="sk__wires" aria-hidden />
        {STACK.map(layer => (
          <div key={layer.label} className="sk__layer" role="group" aria-labelledby={`layer-${layer.label}`}>
            <h3 id={`layer-${layer.label}`}>{layer.label}</h3>
            <ul>
              {layer.tools.map(t => (
                <li key={t.name}>
                  <button
                    type="button"
                    className="sk__node"
                    data-tool={t.name}
                    aria-pressed={selected === t.name}
                    aria-controls="sk-card"
                    onClick={() => pick(t.name)}
                  >
                    <span className="sk__joint" aria-hidden />{t.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
