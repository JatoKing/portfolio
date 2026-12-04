"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { email } from "./content";
import { createLattice, type Lattice } from "./lattice";
import { goTo } from "./nav";

/** The time in Putrajaya, for this visit. */
function useLocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return time;
}

const WORDS = ["Izzat", "Imran"];

/**
 * The workbench. The lattice fills the screen behind the name; the pointer shapes it and a
 * click pins a joint into a structure of the visitor's own. The name is set in a variable
 * face whose letters widen as the pointer passes, so the type reacts to the same tool.
 * Leaving, the lattice slides into a single line: the line the rest of the page is built on.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lattice = useRef<Lattice | null>(null);
  const [pins, setPins] = useState(0);
  const time = useLocalTime();

  useEffect(() => {
    if (!canvas.current) return;
    const style = getComputedStyle(root.current!);
    lattice.current = createLattice(canvas.current, {
      mode: "bench",
      ink: style.getPropertyValue("--ink").trim() || "#ecebe7",
      accent: style.getPropertyValue("--accent").trim() || "#ff5a1f",
      onPins: setPins,
    });
    return () => { lattice.current?.dispose(); lattice.current = null; };
  }, []);

  useScrollScene(root, ({ reduce }, el) => {
    const hold = { trigger: el, start: "top top", end: "bottom top", scrub: true };
    gsap.to({}, { scrollTrigger: { ...hold, onUpdate: s => lattice.current?.setProgress(s.progress * 1.4) } });
    if (reduce) return;

    const letters = Array.from(el.querySelectorAll<HTMLElement>(".hx__ch"));
    // Entrance: the bar, the letters (arriving wide and drawing in), then the words around them.
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from(letters, { yPercent: 110, "--w": 125, duration: 1.2, ease: "expo.out", stagger: 0.05 }, 0.1)
      .from(el.querySelectorAll(".hx__meta > *"), { y: 16, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 }, 0.5)
      .from(el.querySelectorAll(".hx__pitch > *"), { y: 24, autoAlpha: 0, duration: 0.8, ease: "power3.out", stagger: 0.08 }, 0.7)
      .from(canvas.current, { autoAlpha: 0, duration: 1.4, ease: "power2.out" }, 0.2);

    // The letters answer the pointer: wider and heavier where it passes.
    const setters = letters.map(l => ({
      w: gsap.quickTo(l, "--w", { duration: 0.7, ease: "power3.out" }),
      g: gsap.quickTo(l, "--g", { duration: 0.7, ease: "power3.out" }),
    }));
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        letters.forEach((l, i) => {
          const r = l.getBoundingClientRect();
          const d = Math.hypot((e.clientX - (r.left + r.width / 2)) / innerWidth, (e.clientY - (r.top + r.height / 2)) / innerHeight);
          const near = Math.exp(-(d * d) / 0.012);
          setters[i].w(75 + 45 * near);
          setters[i].g(600 + 250 * near);
        });
      });
    };
    let wave: gsap.core.Tween | null = null;
    if (fine) addEventListener("pointermove", move, { passive: true });
    else wave = gsap.to(letters, { "--w": 108, duration: 1.8, ease: "sine.inOut", stagger: { each: 0.22, repeat: -1, yoyo: true }, delay: 1.8 });

    // Leaving: the name rises and condenses, the words around it step back.
    gsap.to(el.querySelector(".hx__name"), { yPercent: -18, ease: "none", scrollTrigger: hold });
    gsap.to(el.querySelectorAll(".hx__meta, .hx__pitch"), { autoAlpha: 0, y: -40, ease: "none", scrollTrigger: { ...hold, end: "50% top" } });

    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      wave?.kill();
    };
  });

  return (
    <section ref={root} id="top" className="hx" data-theme="dark" aria-labelledby="hx-title">
      <canvas ref={canvas} className="hx__canvas" aria-hidden />
      <div className="hx__meta">
        <p>Web and frontend developer</p>
        <p>Unit PADU, Ministry of Economy</p>
        <p>Kajang, Selangor{time && <>, {time} in Putrajaya</>}</p>
        <p className="hx__open"><span aria-hidden /> Open to opportunities</p>
      </div>
      <h1 id="hx-title" className="hx__name">
        <span className="sr-only">Izzat Imran, web and frontend developer</span>
        {WORDS.map(w => (
          <span key={w} className="hx__word" aria-hidden>
            {w.split("").map((ch, i) => (
              <Fragment key={i}>
                <span className="hx__slot"><span className="hx__ch">{`${ch}​`}</span></span>
              </Fragment>
            ))}
          </span>
        ))}
      </h1>
      <div className="hx__pitch">
        <p className="hx__lead">I build Malaysia&apos;s government portals, AI chatbots and the systems behind them.</p>
        <p className="hx__actions">
          <a className="btn" href="#work" onClick={e => goTo("work", e)}>See the work</a>
          <a className="btn btn--ghost" href={`mailto:${email}`}>Email me</a>
        </p>
        <p className="hx__hint" data-no-pin>
          {pins === 0 ? "Move across the grid to shape it. Click to pin a joint." : `${pins} joint${pins === 1 ? "" : "s"} pinned. Keep building, or `}
          {pins > 0 && <button type="button" onClick={() => lattice.current?.clearPins()}>clear them</button>}
          {pins > 0 && "."}
        </p>
      </div>
    </section>
  );
}
