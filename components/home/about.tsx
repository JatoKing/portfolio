"use client";
import { useEffect, useRef } from "react";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { CRAFTS, FACTS, STATEMENT, STORY } from "./content";

/**
 * About, as a spread. The statement is set huge and lights up word by word as it is read; the
 * story hangs off it in an offset column. Below, the three things he does sit at three
 * different points of the grid, each on a joint, and one line wires them together as the
 * section scrolls: the lattice from the first screen, now carrying meaning.
 */
export function About() {
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  // The wire through the three joints, recomputed whenever the layout changes.
  useEffect(() => {
    const el = root.current, s = svg.current;
    if (!el || !s) return;
    const fit = () => {
      const box = el.querySelector<HTMLElement>(".ab__crafts")!.getBoundingClientRect();
      const pts = Array.from(el.querySelectorAll<HTMLElement>(".ab__joint")).map(j => {
        const r = j.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
      });
      s.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      const d = pts.map(([x, y], i) => {
        if (!i) return `M${x},${y}`;
        const [, py] = pts[i - 1];
        // A right-angled trace, like a board: along the row of the last joint (clear of the
        // words, which hang below their joints), then straight down onto the next.
        return `L${x},${py} L${x},${y}`;
      }).join(" ");
      s.querySelector("path")!.setAttribute("d", d);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useScrollScene(root, ({ reduce }, el) => {
    if (reduce) return;
    gsap.fromTo(el.querySelectorAll(".ab__w"), { opacity: 0.16 }, {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: el.querySelector(".ab__statement"), start: "top 85%", end: "bottom 45%", scrub: true },
    });
    gsap.from(el.querySelectorAll(".ab__story p"), {
      clipPath: "inset(0% 0% 100% 0%)", y: 30, duration: 1, ease: "expo.out", stagger: 0.12, immediateRender: false,
      scrollTrigger: { trigger: el.querySelector(".ab__story"), start: "top bottom", once: true },
    });
    // The wire draws itself through the joints; each craft switches on as the wire reaches it.
    const path = svg.current?.querySelector("path");
    if (path) {
      gsap.fromTo(path, { strokeDashoffset: 1 }, {
        strokeDashoffset: 0, ease: "none",
        scrollTrigger: { trigger: el.querySelector(".ab__crafts"), start: "top 75%", end: "bottom 60%", scrub: true },
      });
    }
    el.querySelectorAll<HTMLElement>(".ab__craft").forEach(c => {
      gsap.fromTo(c, { "--on": 0 }, {
        "--on": 1, ease: "none",
        scrollTrigger: { trigger: c, start: "top 78%", end: "top 55%", scrub: true },
      });
    });
    gsap.from(el.querySelectorAll(".ab__facts > div"), {
      xPercent: -12, autoAlpha: 0, duration: 0.8, ease: "power3.out", stagger: 0.07, immediateRender: false,
      scrollTrigger: { trigger: el.querySelector(".ab__facts"), start: "top bottom", once: true },
    });
  });

  const [first, second] = STATEMENT.split(", ");

  return (
    <section ref={root} id="about" className="ab" data-theme="light" aria-labelledby="ab-title">
      <h2 id="ab-title" className="ab__statement">
        <span className="ab__row">{first.split(" ").map((w, i, all) => <span key={i} className="ab__w">{w}{i === all.length - 1 ? "," : ""}{" "}</span>)}</span>
        <span className="ab__row ab__row--offset">{second.split(" ").map((w, i) => <span key={i} className="ab__w">{w}{" "}</span>)}</span>
      </h2>
      <div className="ab__story">
        {STORY.map(p => <p key={p}>{p}</p>)}
      </div>
      <div className="ab__crafts">
        <svg ref={svg} className="ab__wire" aria-hidden preserveAspectRatio="none">
          <path pathLength={1} />
        </svg>
        {CRAFTS.map(c => (
          <div key={c.title} className="ab__craft">
            <span className="ab__joint" aria-hidden />
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </div>
        ))}
      </div>
      <dl className="ab__facts">
        {FACTS.map(f => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
