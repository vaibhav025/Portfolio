"use client";

import { useEffect, useRef, useState } from "react";
import { useContent } from "@/lib/contentContext";
import { store, useStore } from "@/lib/store";
import { toTimecode } from "@/lib/timeline";
import { IconArrowUpRight, IconMute, IconPause, IconPlay, IconSound, IconStepBack, IconStepFwd } from "@/components/ui/icons";
import { EditMedia } from "./EditMedia";
import { WindowFrame } from "./WindowFrame";

export function WorkWindow({ className = "" }: { className?: string }) {
  const { edits, work } = useContent();
  /** number of items in the strip: every edit + the "View all" card */
  const WORK_ITEMS = edits.length + 1;
  const index = useStore((s) => s.workIndex);
  const [hover, setHover] = useState<number | null>(null);
  /** preview switched on/off (off = the titled card shows instead of the video) */
  const [preview, setPreview] = useState(true);
  /** paused = the video holds its current frame */
  const [paused, setPaused] = useState(false);
  const playing = preview && !paused;
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const monitorRef = useRef<HTMLDivElement>(null);
  // nothing plays (no rAF, no video decode) unless the monitor is actually visible
  const live = playing && inView;
  const stripRef = useRef<HTMLOListElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const active = Math.min(index, edits.length - 1);
  const edit = edits[active];
  const onViewAll = index >= edits.length;

  const go = (i: number) => {
    const n = Math.max(0, Math.min(WORK_ITEMS - 1, i));
    store.set({ workIndex: n });
    const strip = stripRef.current;
    const card = strip?.children[n] as HTMLElement | undefined;
    // scroll the strip only (scrollIntoView would also move the page)
    if (strip && card) strip.scrollTo({ left: card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  };

  // the visitor's choices stick between visits (read after mount so SSR matches)
  useEffect(() => {
    try {
      /* eslint-disable react-hooks/set-state-in-effect -- localStorage is client-only; reading it during render would break hydration */
      if (localStorage.getItem("vs-preview") === "off") setPreview(false);
      if (localStorage.getItem("vs-sound") === "on") setMuted(false);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
  }, []);
  const togglePreview = () =>
    setPreview((p) => {
      try {
        localStorage.setItem("vs-preview", p ? "off" : "on");
      } catch {}
      return !p;
    });
  const toggleSound = () =>
    setMuted((m) => {
      try {
        localStorage.setItem("vs-sound", m ? "on" : "off");
      } catch {}
      return !m;
    });

  // Program-monitor timecode runs while "playing"; written straight to the DOM.
  useEffect(() => {
    if (!monitorRef.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(monitorRef.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!live) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (tcRef.current) tcRef.current.textContent = toTimecode((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, active]);

  // Linear mode: when the user swipes the strip, the card nearest its centre becomes active
  useEffect(() => {
    if (!stripRef.current) return;
    const strip = stripRef.current;
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = strip.scrollLeft + strip.clientWidth / 2;
      let best = 0;
      let dist = Infinity;
      Array.from(strip.children).forEach((c, i) => {
        const el = c as HTMLElement;
        const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      store.set({ workIndex: best });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    strip.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      strip.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <WindowFrame
      id="work"
      title="Media Browser — Edits"
      meta={`${edits.length} clips`}
      className={`win-work ${className}`}
    >
      <div className="work-layout">
        <div className="work-head">
          <p className="work-k">Portfolio / Edits</p>
          <h2 id="work-heading" className="work-h">
            Some of my <em>edits</em>
          </h2>
          <p className="work-tag">{work.tagline}</p>
        </div>

        {/* ---------- Program monitor ---------- */}
        <div className="monitor" data-monitor ref={monitorRef}>
          <div className="monitor-screen">
            {edits.map((e, i) => (
              <div key={e.slug} className="monitor-layer" data-on={i === active ? "" : undefined} aria-hidden={i !== active}>
                <EditMedia edit={e} playing={live && i === active} large muted={muted} off={!preview} />
              </div>
            ))}
            <div className="monitor-hud" aria-hidden="true">
              <span className="monitor-rec">
                <i /> PGM
              </span>
              <span ref={tcRef} className="monitor-tc">
                00:00:00:00
              </span>
            </div>
            <div className="monitor-guides" aria-hidden="true" />
          </div>

          <div className="monitor-info">
            <div className="monitor-title-row">
              <p className="monitor-num">
                C{edit.num}
                {edit.featured ? <span className="monitor-badge">Featured edit</span> : null}
              </p>
              <h3 className="monitor-title" key={edit.slug}>
                {edit.title}
              </h3>
            </div>
            <p className="monitor-desc">{edit.description}</p>
            {edit.meta ? <p className="monitor-meta">{edit.meta}</p> : null}
            <ul className="monitor-tools" aria-label="Tools">
              {edit.tools.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div className="transport">
              <button type="button" className="t-btn" onClick={() => go(index - 1)} aria-label="Previous edit">
                <IconStepBack />
              </button>
              <button
                type="button"
                className="t-btn is-main"
                onClick={() => setPaused((p) => !p)}
                disabled={!preview}
                aria-label={paused ? "Resume preview" : "Pause preview"}
              >
                {paused || !preview ? <IconPlay /> : <IconPause />}
              </button>
              <button type="button" className="t-btn" onClick={() => go(index + 1)} aria-label="Next edit">
                <IconStepFwd />
              </button>
              <a
                className="watch-btn"
                href={edit.link}
                target="_blank"
                rel="noopener noreferrer"
               
               
              >
                <IconPlay className="watch-ico" /> Watch Edit
                <span className="sr-only">: {edit.title} (opens Instagram)</span>
              </a>
            </div>
            <div className="transport-opts">
              <button type="button" className="t-chip" aria-pressed={preview} onClick={togglePreview}>
                <IconPlay /> Preview {preview ? "on" : "off"}
              </button>
              <button type="button" className="t-chip" aria-pressed={!muted} onClick={toggleSound} disabled={!preview}>
                {muted ? <IconMute /> : <IconSound />} Sound {muted ? "off" : "on"}
              </button>
            </div>
          </div>
        </div>

        {/* ---------- Filmstrip / cover-flow ---------- */}
        <div className="flow" data-flow>
          <ol className="flow-strip" ref={stripRef} aria-label="All edits">
            {edits.map((e, i) => (
              <li
                key={e.slug}
                className="flow-card"
                data-card={i}
                data-active={i === index ? "" : undefined}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <button type="button" className="flow-hit" onClick={() => go(i)} aria-label={`Preview ${e.title}`}>
                  <EditMedia edit={e} playing={preview && hover === i && i !== active} off={!preview} />
                </button>
                <div className="flow-meta">
                  <span className="flow-num">C{e.num}</span>
                  <h3 className="flow-title">{e.title}</h3>
                  <a className="flow-link" href={e.link} target="_blank" rel="noopener noreferrer">
                    Watch <IconArrowUpRight />
                    <span className="sr-only">{e.title} on Instagram</span>
                  </a>
                </div>
              </li>
            ))}
            <li className="flow-card is-all" data-card={edits.length} data-active={onViewAll ? "" : undefined}>
              <a className="flow-all" href={work.viewAll} target="_blank" rel="noopener noreferrer">
                <span className="flow-all-plus" aria-hidden="true">
                  +
                </span>
                <span className="flow-all-h">View all</span>
                <span className="flow-all-p">The full collection of edits on Google Drive</span>
                <span className="flow-all-cta">
                  Open Drive <IconArrowUpRight />
                </span>
              </a>
            </li>
          </ol>
          <div className="flow-scrub" aria-hidden="true">
            {Array.from({ length: WORK_ITEMS }, (_, i) => (
              <i key={i} data-on={i === index ? "" : undefined} />
            ))}
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}
