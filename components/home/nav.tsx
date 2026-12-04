"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getLenis } from "@/app/smooth-scroll";
import { ScrollTrigger } from "@/components/motion/scroll-scene";
import { email } from "@/lib/portfolio-data";

/** The page's sections, in order. */
export const SECTIONS = [
  { id: "top", label: "Introduction" },
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "work", label: "Work" },
  { id: "stack", label: "Stack" },
  { id: "study", label: "Archive" },
  { id: "lab", label: "Lab" },
  { id: "contact", label: "Contact" },
] as const;

const LINKS = SECTIONS.filter(s => !["top", "contact"].includes(s.id));

/** Scroll to a section through Lenis (so smoothing and pins stay in step), or natively. */
export function goTo(id: string, event?: MouseEvent, offset = 0) {
  const el = document.getElementById(id);
  if (!el) return;
  if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  event?.preventDefault();
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { duration: 1.4, offset });
  else scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset, behavior: "smooth" });
  history.replaceState(history.state, "", id === "top" ? location.pathname : `#${id}`);
  // Move focus with the reader, so keyboard users continue from the new section.
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

/**
 * A plain bar. Left, the name and the section being read; right, the sections and one action.
 * It takes the colours of the ground beneath it (light, dark or the accent), the current
 * section's link fills its underline as that section is read, and the bar steps out of the
 * way while reading down and returns on the way back up.
 */
export function Nav() {
  const [active, setActive] = useState("top");
  const [theme, setTheme] = useState("dark");
  const [open, setOpen] = useState(false);
  const [tucked, setTucked] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = SECTIONS.map(s => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    let last = scrollY;
    const pick = () => {
      const line = innerHeight * 0.34;
      let id = "top", tone = "dark", progress = 0;
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.top <= line) { id = el.id; progress = Math.min(1, Math.max(0, (line - r.top) / r.height)); }
        if (r.top <= 36 && r.bottom > 36) tone = el.dataset.theme ?? "dark";
      }
      setActive(id);
      setTheme(tone);
      bar.current?.style.setProperty("--progress", progress.toFixed(3));
      const y = scrollY;
      if (Math.abs(y - last) > 6) setTucked(y > last && y > innerHeight * 0.8);
      last = y;
    };
    pick();
    addEventListener("scroll", pick, { passive: true });
    addEventListener("resize", pick);
    return () => { removeEventListener("scroll", pick); removeEventListener("resize", pick); };
  }, []);

  // Content that opens and closes (a fold, an archive row, the stack's answer) changes the
  // page's height; every scroll scene below it must measure again when it does.
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    let height = main.offsetHeight, timer = 0;
    const ro = new ResizeObserver(() => {
      if (Math.abs(main.offsetHeight - height) < 2) return;
      height = main.offsetHeight;
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 180);
    });
    ro.observe(main);
    return () => { ro.disconnect(); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const here = SECTIONS.find(s => s.id === active);
  const follow = (id: string) => (e: MouseEvent) => { setOpen(false); goTo(id, e); };

  return (
    <header ref={bar} className={`hn ${active !== "top" ? "is-away" : ""} ${open ? "is-open" : ""} ${tucked && !open ? "is-tucked" : ""}`} data-on={open ? "dark" : theme}>
      <a className="hn__here" href="#top" onClick={follow("top")}>
        <span className="hn__mark" aria-hidden />
        <span className="hn__name">Izzat Imran</span>
        <span className="hn__section" aria-hidden>{here && here.id !== "top" ? here.label : ""}</span>
      </a>
      <nav className="hn__links" aria-label="Sections">
        {LINKS.map(l => (
          <a key={l.id} href={`#${l.id}`} onClick={follow(l.id)} aria-current={active === l.id ? "true" : undefined}>{l.label}</a>
        ))}
      </nav>
      <a className="hn__action" href={`mailto:${email}`}>Email me</a>
      <button type="button" className="hn__menu" aria-expanded={open} aria-controls="hn-sheet" onClick={() => setOpen(o => !o)}>{open ? "Close" : "Menu"}</button>
      <nav id="hn-sheet" className="hn__sheet" aria-label="Sections" hidden={!open}>
        {SECTIONS.map(s => (
          <a key={s.id} href={`#${s.id}`} onClick={follow(s.id)} aria-current={active === s.id ? "true" : undefined}>{s.label}</a>
        ))}
      </nav>
    </header>
  );
}
