"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Flip } from "gsap/Flip";
import { gsap, ScrollTrigger, useScrollScene } from "@/components/motion/scroll-scene";
import { getLenis } from "@/app/smooth-scroll";
import { WORK, type WorkItem } from "./content";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);

function Media({ item, sizes }: { item: WorkItem; sizes: string }) {
  const m = item.media;
  return (
    <Image src={m.src} alt={m.alt} fill sizes={sizes} className={m.trim ? "is-trimmed" : undefined}
      style={{ objectFit: "cover", objectPosition: m.position }} />
  );
}

/** The full case, in a drawer: what it is for, what he did, what it is built with, how. */
function CaseDrawer({ item, onClose }: { item: WorkItem | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) {
      d.showModal();
      getLenis()?.stop();
    }
    if (!item && d.open) d.close();
  }, [item]);
  // However the drawer closes (button, Escape, backdrop), the page scrolls again.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const closed = () => { getLenis()?.start(); onClose(); };
    const backdrop = (e: MouseEvent) => { if (e.target === d) d.close(); };
    d.addEventListener("close", closed);
    d.addEventListener("click", backdrop);
    return () => { d.removeEventListener("close", closed); d.removeEventListener("click", backdrop); };
  }, [onClose]);
  const shared = item?.href === "/projects/padu" && item.title !== "Portal PADU";
  return (
    <dialog ref={ref} className="case" aria-labelledby="case-title" data-lenis-prevent>
      {item && (
        <div className="case__inner">
          <button type="button" className="case__close" onClick={() => ref.current?.close()}>Close</button>
          <div className="case__media"><Media item={item} sizes="(max-width: 860px) 100vw, 46vw" /></div>
          <p className="case__kicker">{item.org}. {item.period}.</p>
          <h3 id="case-title">{item.title}</h3>
          <dl className="case__facts">
            <div><dt>Purpose</dt><dd>{item.desc}</dd></div>
            <div><dt>My role</dt><dd>{item.role}</dd></div>
            <div><dt>Built with</dt><dd>{item.tags.join(", ")}</dd></div>
          </dl>
          <h4>How it was built</h4>
          <ul className="case__list">{item.highlights.map(h => <li key={h}>{h}</li>)}</ul>
          <Link className="btn" href={item.href}>{shared ? "Read the PADU case study" : "Read the case study"}</Link>
        </div>
      )}
    </dialog>
  );
}

/**
 * Selected work. Two ways to look: a gallery where every project has its own size and place
 * on an asymmetric grid, or a list that reads like an index and shows each project beside the
 * pointer. Switching between them moves every project from one arrangement to the other.
 * Opening a project brings its full case in from the side.
 */
export function Work() {
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [open, setOpen] = useState<WorkItem | null>(null);
  const flip = useRef<Flip.FlipState | null>(null);

  const switchTo = (v: "gallery" | "list") => {
    if (v === view) return;
    flip.current = Flip.getState(root.current!.querySelectorAll(".wk__item, .wk__title"));
    setView(v);
  };

  useLayoutEffect(() => {
    const state = flip.current;
    if (!state) return;
    flip.current = null;
    // The page below changes height with the view: every later scene must re-measure.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { ScrollTrigger.refresh(); return; }
    Flip.from(state, { duration: 0.9, ease: "expo.inOut", stagger: 0.025, absolute: true, nested: true, scale: false, onComplete: () => ScrollTrigger.refresh() });
  }, [view]);

  useScrollScene(root, ({ reduce }, el) => {
    if (reduce) return;
    gsap.from(el.querySelectorAll(".wk__head > *"), { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, immediateRender: false, scrollTrigger: { trigger: el, start: "top bottom", once: true } });
    // Each project's picture opens from its own edge as it arrives; the gallery never moves as one block.
    el.querySelectorAll<HTMLElement>(".wk__item").forEach((item, i) => {
      const from = ["inset(0% 0% 100% 0%)", "inset(0% 100% 0% 0%)", "inset(100% 0% 0% 0%)", "inset(0% 0% 0% 100%)"][i % 4];
      gsap.fromTo(item.querySelector(".wk__media"), { clipPath: from }, {
        clipPath: "inset(0% 0% 0% 0%)", ease: "none", immediateRender: false,
        scrollTrigger: { trigger: item, start: "top bottom", end: "top 60%", scrub: true },
      });
    });

    // In the list, the hovered project's picture follows the pointer.
    const peek = el.querySelector<HTMLElement>(".wk__peek");
    if (!peek || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const x = gsap.quickTo(peek, "x", { duration: 0.5, ease: "power3.out" });
    const y = gsap.quickTo(peek, "y", { duration: 0.5, ease: "power3.out" });
    const move = (e: PointerEvent) => { x(e.clientX); y(e.clientY); };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  });

  const [hover, setHover] = useState<WorkItem | null>(null);
  const closeCase = useCallback(() => setOpen(null), []);

  return (
    <section ref={root} id="work" className={`wk wk--${view}`} data-theme="light" aria-labelledby="wk-title">
      <header className="wk__head">
        <h2 id="wk-title">Selected work</h2>
        <p>Portals for a national socioeconomic database, an AI assistant, an internal system, a stadium ticketing build and a hiking safety app. Open any of them for the full case.</p>
        <div className="wk__switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "gallery"} onClick={() => switchTo("gallery")}>Gallery</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => switchTo("list")}>List</button>
        </div>
      </header>

      <ol className="wk__grid" onPointerLeave={() => setHover(null)}>
        {WORK.map(item => (
          <li key={item.title} className={`wk__item wk__item--${item.size}`} data-flip-id={item.title}>
            <button type="button" className="wk__open" onClick={() => setOpen(item)} onPointerEnter={() => setHover(item)} onFocus={() => setHover(item)} aria-haspopup="dialog">
              <span className="wk__media"><Media item={item} sizes="(max-width: 860px) 100vw, 60vw" /></span>
              <span className="wk__title" data-flip-id={`t-${item.title}`}>{item.title}</span>
              <span className="wk__role">{item.role}</span>
              <span className="wk__year">{item.year}</span>
              <span className="wk__tags">{item.tags.slice(0, 3).join(", ")}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className={`wk__peek ${view === "list" && hover ? "is-on" : ""}`} aria-hidden>
        {WORK.map(item => (
          <span key={item.title} className={`wk__peek-media ${hover?.title === item.title ? "is-shown" : ""}`}>
            <Media item={item} sizes="320px" />
          </span>
        ))}
      </div>

      <CaseDrawer item={open} onClose={closeCase} />
    </section>
  );
}
