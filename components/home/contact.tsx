"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, useScrollScene } from "@/components/motion/scroll-scene";
import { email, socialLinks } from "./content";
import { createLattice, type Lattice } from "./lattice";
import { SECTIONS, goTo } from "./nav";

const LINES = ["Let's build", "something great."];

/**
 * The ending, on the accent. The lattice from the first screen returns: its joints arrive from
 * everywhere and lock into a finished grid as the section comes up, the structure built. Over
 * it the closing line in the same variable face, its letters widening under the pointer, the
 * address as the largest thing on the page, and the way back to every section.
 */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lattice = useRef<Lattice | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!canvas.current) return;
    const style = getComputedStyle(root.current!);
    lattice.current = createLattice(canvas.current, {
      mode: "assemble",
      ink: style.getPropertyValue("--ink").trim() || "#121212",
      accent: style.getPropertyValue("--ink").trim() || "#121212",
      pitch: 52,
    });
    return () => { lattice.current?.dispose(); lattice.current = null; };
  }, []);

  useScrollScene(root, ({ reduce }, el) => {
    gsap.to({}, { scrollTrigger: { trigger: el, start: "top bottom", end: "top 15%", scrub: true, onUpdate: s => lattice.current?.setProgress(s.progress) } });
    if (reduce) { lattice.current?.setProgress(1); return; }

    // The field opens out of a single joint at the centre of the screen.
    gsap.fromTo(el, { clipPath: "inset(40% 46% 40% 46%)" }, {
      clipPath: "inset(0% 0% 0% 0%)", ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "top 35%", scrub: true },
    });
    const letters = Array.from(el.querySelectorAll<HTMLElement>(".ct__ch"));
    gsap.from(letters, {
      yPercent: 110, "--w": 125, duration: 1.1, ease: "expo.out", stagger: 0.025, immediateRender: false,
      scrollTrigger: { trigger: el.querySelector(".ct__say"), start: "top bottom", once: true },
    });

    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;
    // Letters widen under the pointer; the address and the links lean toward it.
    const setW = letters.map(l => gsap.quickTo(l, "--w", { duration: 0.6, ease: "power3.out" }));
    const magnets = Array.from(el.querySelectorAll<HTMLElement>("[data-magnet]")).map(m => ({
      m, k: Number(m.dataset.magnet), x: gsap.quickTo(m, "x", { duration: 0.6, ease: "power3.out" }), y: gsap.quickTo(m, "y", { duration: 0.6, ease: "power3.out" }),
    }));
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        letters.forEach((l, i) => {
          const r = l.getBoundingClientRect();
          const d = Math.hypot((e.clientX - (r.left + r.width / 2)) / innerWidth, (e.clientY - (r.top + r.height / 2)) / innerHeight);
          setW[i](75 + 40 * Math.exp(-(d * d) / 0.01));
        });
        for (const { m, k, x, y } of magnets) {
          const r = m.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          const reach = Math.hypot(dx / Math.max(r.width, 160), dy / Math.max(r.height * 1.6, 120));
          const pull = reach < 1 ? 1 - reach : 0;
          x(dx * k * pull); y(dy * k * 2 * pull);
        }
      });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  });

  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setCopied("Copied. Talk soon."); }
    catch { setCopied("Select the address to copy it."); }
  };
  const [user, domain] = email.split("@");

  return (
    <section ref={root} id="contact" className="ct" data-theme="accent" aria-labelledby="ct-title">
      <canvas ref={canvas} className="ct__canvas" aria-hidden />
      <h2 id="ct-title" className="ct__say">
        <span className="sr-only">Let&apos;s build something great.</span>
        {LINES.map(line => (
          <span key={line} className="ct__line" aria-hidden>
            {line.split("").map((ch, i) => (
              <span key={i} className="ct__slot"><span className="ct__ch">{ch === " " ? " " : `${ch}​`}</span></span>
            ))}
          </span>
        ))}
      </h2>
      <p className="ct__lead">Have something in mind? Let&apos;s make it happen.</p>
      <a className="ct__mail" href={`mailto:${email}`} data-magnet="0.04">
        <span>{user}@</span><span>{domain}</span>
      </a>
      <div className="ct__row">
        <p className="ct__copy">
          <button type="button" className="btn btn--ink" onClick={copy} data-magnet="0.1">Copy the address</button>
          <span role="status">{copied}</span>
        </p>
        <p className="ct__plain">
          <a href="tel:+60122967752" data-magnet="0.1">+6012-296 7752</a>
          <a href={socialLinks.github} target="_blank" rel="noreferrer" data-magnet="0.1">GitHub <span aria-hidden>↗</span></a>
          <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" data-magnet="0.1">LinkedIn <span aria-hidden>↗</span></a>
        </p>
      </div>
      <footer className="ct__foot">
        <nav aria-label="Back to a section">
          {SECTIONS.filter(s => s.id !== "contact").map(s => (
            <a key={s.id} href={`#${s.id}`} onClick={e => goTo(s.id, e)}>{s.id === "top" ? "Back to the top" : s.label}</a>
          ))}
        </nav>
        <p>© 2026 Muhammad Izzat Imran. Kajang, Selangor, Malaysia.</p>
      </footer>
    </section>
  );
}
