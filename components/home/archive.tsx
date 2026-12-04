"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { ARCHIVE } from "./content";

const FILTERS = [
  { id: "all", label: "Everything", kinds: [] as string[] },
  { id: "learn", label: "Education", kinds: ["Degree", "Diploma"] },
  { id: "cert", label: "Certificates and training", kinds: ["Certificate", "Training"] },
  { id: "built", label: "Projects and events", kinds: ["Hackathon", "Project"] },
];

/**
 * Study and achievements as an archive drawer: an index by year, one line per entry, that can
 * be narrowed by kind. Opening a line pulls out its details and, where one exists, the
 * certificate itself.
 */
export function Archive() {
  const root = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState("all");
  const [openKey, setOpenKey] = useState<string | null>(ARCHIVE[0].title);
  const kinds = FILTERS.find(f => f.id === filter)!.kinds;
  const shown = ARCHIVE.filter(a => !kinds.length || kinds.includes(a.kind));

  useScrollScene(root, ({ reduce }, el) => {
    if (reduce) return;
    gsap.from(el.querySelectorAll(".ar__head > *"), { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, immediateRender: false, scrollTrigger: { trigger: el, start: "top bottom", once: true } });
    // The years slide out of the left edge one after another, like index cards pulled forward.
    gsap.from(el.querySelectorAll(".ar__year"), { xPercent: -40, autoAlpha: 0, duration: 1, ease: "expo.out", stagger: 0.07, immediateRender: false, scrollTrigger: { trigger: el.querySelector(".ar__list"), start: "top bottom", once: true } });
  });

  const toggle = (key: string) => {
    const next = openKey === key ? null : key;
    setOpenKey(next);
    requestAnimationFrame(() => {
      const panel = root.current?.querySelector<HTMLElement>(`[data-panel="${CSS.escape(key)}"]`);
      if (panel && next && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.from(panel, { height: 0, duration: 0.6, ease: "expo.out", clearProps: "height" });
        gsap.from(panel.children, { y: 18, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.06, delay: 0.1 });
      }
    });
  };

  return (
    <section ref={root} id="study" className="ar" data-theme="light" aria-labelledby="ar-title">
      <header className="ar__head">
        <h2 id="ar-title">The archive</h2>
        <p>Study, certificates and the projects that marked a year.</p>
        <div className="ar__filters" role="group" aria-label="Show">
          {FILTERS.map(f => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
      </header>
      <ol className="ar__list">
        {shown.map(a => {
          const open = openKey === a.title;
          const preview = a.links.find(l => l.preview)?.preview;
          return (
            <li key={a.title} className={`ar__row ${open ? "is-open" : ""}`}>
              <button type="button" className="ar__line" aria-expanded={open} aria-controls={`ar-${a.title}`} onClick={() => toggle(a.title)}>
                <span className="ar__year">{a.year}</span>
                <span className="ar__kind">{a.kind}</span>
                <span className="ar__title">{a.title}</span>
                <span className="ar__sign" aria-hidden>{open ? "−" : "+"}</span>
              </button>
              <div id={`ar-${a.title}`} className="ar__panel" data-panel={a.title} hidden={!open}>
                <p>{a.detail}</p>
                {a.links.length > 0 && (
                  <p className="ar__links">
                    {a.links.map(l => l.href.startsWith("/projects") ? (
                      <Link key={l.href} href={l.href}>{l.label} <span aria-hidden>→</span></Link>
                    ) : (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <span className="sr-only">(PDF, opens in a new tab)</span><span aria-hidden>↗</span></a>
                    ))}
                  </p>
                )}
                {preview && (
                  <span className="ar__cert">
                    <Image src={preview} alt={`${a.title} certificate`} fill sizes="(max-width: 860px) 90vw, 30vw" style={{ objectFit: "contain" }} />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
