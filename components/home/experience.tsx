"use client";
import { useRef } from "react";
import { gsap, ScrollTrigger, useScrollScene } from "@/components/motion/scroll-scene";
import { JOURNEY } from "./content";

/**
 * Experience as a line drawn forward in time. On wide screens the section holds and the
 * journey travels sideways under it: the line draws itself from the first internship to the
 * ministry, and each role's joint switches on as it reaches the reading point. The three
 * main points of each role are always visible; the rest open in place. On narrow screens the
 * same line runs down the page instead, with no hold.
 */
export function Experience() {
  const root = useRef<HTMLElement>(null);

  useScrollScene(root, ({ desktop, reduce }, el) => {
    const track = el.querySelector<HTMLElement>(".ex__track")!;
    const stops = Array.from(el.querySelectorAll<HTMLElement>(".ex__stop"));
    const line = el.querySelector<HTMLElement>(".ex__line-fill")!;
    const light = (i: number) => stops.forEach((s, k) => s.classList.toggle("is-on", k <= i));

    if (reduce) {
      light(stops.length - 1);
      return;
    }

    if (desktop) {
      const view = el.querySelector<HTMLElement>(".ex__window")!;
      const distance = () => track.scrollWidth - view.clientWidth;
      const travel = gsap.to(track, {
        x: () => -distance(), ease: "none",
        scrollTrigger: {
          trigger: el.querySelector(".ex__stage"), start: "top top", end: () => `+=${distance()}`,
          pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
        },
      });
      gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: el.querySelector(".ex__stage"), start: "top top", end: () => `+=${distance()}`, scrub: 0.6, invalidateOnRefresh: true } });
      stops.forEach((s, i) => {
        ScrollTrigger.create({
          trigger: s, containerAnimation: travel, start: "left 70%",
          onEnter: () => light(i), onLeaveBack: () => light(i - 1),
        });
      });
    } else {
      gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: track, start: "top 70%", end: "bottom 70%", scrub: true } });
      stops.forEach((s, i) => ScrollTrigger.create({ trigger: s, start: "top 70%", onEnter: () => light(i), onLeaveBack: () => light(i - 1) }));
    }

    // Each year counts up to itself as its stop switches on.
    const watchers: MutationObserver[] = [];
    stops.forEach(s => {
      const y = s.querySelector<HTMLElement>(".ex__year");
      const to = Number(y?.dataset.year);
      if (!y || !to) return;
      const obs = new MutationObserver(() => {
        if (!s.classList.contains("is-on") || s.dataset.counted) return;
        s.dataset.counted = "1";
        const n = { v: to - 4 };
        gsap.to(n, { v: to, duration: 0.9, ease: "power3.out", onUpdate: () => (y.textContent = String(Math.round(n.v))) });
      });
      obs.observe(s, { attributes: true, attributeFilter: ["class"] });
      watchers.push(obs);
    });

    return () => {
      watchers.forEach(w => w.disconnect());
      stops.forEach(s => {
        s.classList.remove("is-on");
        delete s.dataset.counted;
        const y = s.querySelector<HTMLElement>(".ex__year");
        if (y?.dataset.year) y.textContent = y.dataset.year;
      });
    };
  });

  return (
    <section ref={root} id="experience" className="ex" data-theme="dark" aria-labelledby="ex-title">
      <div className="ex__stage">
        <header className="ex__head">
          <h2 id="ex-title">Learning by doing.</h2>
          <p>From an internship in Nilai to the Ministry of Economy in Putrajaya.</p>
        </header>
        <div className="ex__window">
        <div className="ex__track">
          <div className="ex__line" aria-hidden><span className="ex__line-fill" /></div>
          <ol className="ex__stops">
            {JOURNEY.map(job => (
              <li key={job.company} className="ex__stop">
                <p className="ex__year" data-year={/^\d+$/.test(job.year) ? job.year : undefined} aria-hidden>{job.year}</p>
                <span className="ex__joint" aria-hidden />
                <div className="ex__body">
                  <h3>{job.role}</h3>
                  <p className="ex__company">{job.company}</p>
                  <p className="ex__meta">{job.period}{job.current ? ", current role" : ""}. {job.loc}.</p>
                  <ul className="ex__points">
                    {job.points.slice(0, 3).map(p => <li key={p}>{p}</li>)}
                  </ul>
                  {job.points.length > 3 && (
                    <details className="fold">
                      <summary>{job.points.length - 3} more from this role <span aria-hidden>+</span></summary>
                      <ul>{job.points.slice(3).map(p => <li key={p}>{p}</li>)}</ul>
                    </details>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        </div>
      </div>
    </section>
  );
}
