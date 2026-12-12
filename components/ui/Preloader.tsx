"use client";

import { useEffect, useRef, useState } from "react";
import { useContent } from "@/lib/contentContext";
import { toTimecode } from "@/lib/timeline";

/* ---------- tweakables ---------- */
const BEAT_MS = 900; // one number of the film-leader countdown
const LEADER_MS = BEAT_MS * 3; // 3 · 2 · 1
const TIMELINE_MS = 3900; // import + playback of the edit (the page can hold it longer)
const HOLD_MS = 750; // title card holds before the cut
const MAX_WAIT_MS = 9000; // never hold the visitor longer than this

/** the edit that plays on the timeline: one clip per section of the site */
const CLIPS = [
  { n: "ABOUT", w: 3, c: "#ff4d1f" },
  { n: "EXPERIENCE", w: 4, c: "#4dffb0" },
  { n: "NOW", w: 2.5, c: "#7a6cff" },
  { n: "WORK", w: 4, c: "#3fb6c9" },
  { n: "CONTACT", w: 2.5, c: "#ffb020" },
];
const TITLE_W = 4;
const TOTAL = CLIPS.reduce((a, c) => a + c.w, 0) + TITLE_W;
const STATUS = ["Relinking media", "Building proxies", "Conforming audio", "Applying LUT", "Rendering previews", "Ready to roll"];
const NAME = ["VAIBHAV", "SINGLA"];
// rounded: Math.sin/cos last digits differ between Node and the browser, which breaks hydration
const WAVE = Array.from({ length: 96 }, (_, i) => Math.round(18 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43)) * 70 + ((i * 37) % 11)));

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A proper edit-suite intro, one thing on screen at a time:
 *  1. film-leader countdown 3 · 2 · 1; the camera then pushes through the leader
 *  2. the edit suite flies in out of the dark in 3D and settles level while the
 *     timeline assembles clip by clip, the playhead scrubs and the monitor cuts
 *  3. the last clip is the title card; the camera dives into the monitor, the
 *     title flies past, light streaks warp by and it blooms open onto the site
 * Plays on every load; reduced-motion gets a short fade. While it runs the page
 * wears `pl-wait` (everything held off-screen); the class drops during the dive, before the overlay
 * starts to dissolve (mid-dive), which sets the whole hero entrance in motion.
 */
export function Preloader() {
  const { settings } = useContent();
  const off = !settings.preloader; // switched off from /admin
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || off) return;
    const html = document.documentElement;
    // once per visit: a returning page view (or reload) goes straight to the site
    try {
      if (sessionStorage.getItem("vs-intro")) {
        html.classList.remove("pl-lock", "pl-wait");
        /* eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is client-only */
        setGone(true);
        return;
      }
      sessionStorage.setItem("vs-intro", "1");
    } catch {}
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    html.classList.add("pl-lock");

    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const mon = q("[data-mon]");
    const monLabel = q("[data-monlabel]");
    const lnum = q("[data-lnum]");
    const tc = q("[data-tc]");
    const pct = q("[data-pct]");
    const status = q("[data-status]");
    let px = 0;
    let py = 0;
    let cx = 0;
    let cy = 0;
    const onMove = (e: PointerEvent) => {
      px = (e.clientX / innerWidth) * 2 - 1;
      py = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", onMove, { passive: true });
    const fine = matchMedia("(pointer: fine)").matches;
    const tiltK = innerWidth < 640 ? 0.6 : 1;
    const clipEls = Array.from(el.querySelectorAll<HTMLElement>("[data-clip]"));

    let loaded = document.readyState === "complete";
    let fonts = false;
    const onLoad = () => (loaded = true);
    if (!loaded) addEventListener("load", onLoad, { once: true });
    document.fonts?.ready.then(() => (fonts = true), () => (fonts = true));
    if (!document.fonts) fonts = true;

    const start = performance.now();
    let offset = 0; // skipping the countdown shifts the clock
    let raf = 0;
    let phase = "leader";
    let beat = -1;
    let idx = -2;
    let finished = false;
    let holdFrom = 0;
    let skipAt = 0;
    let skipFrom = 0;
    let skipping = false;
    const timers: number[] = [];

    const setPhase = (p: string) => {
      phase = p;
      el.dataset.phase = p;
    };

    const cutFlash = () => {
      mon.classList.remove("is-cut");
      void mon.offsetWidth;
      mon.classList.add("is-cut");
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      if (reduce) {
        html.classList.remove("pl-wait");
        setPhase("open");
        timers.push(window.setTimeout(done, 500));
        return;
      }
      // punch the program monitor out to full screen
      const r = mon.getBoundingClientRect();
      const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.1;
      el.style.setProperty("--dx", `${(innerWidth / 2 - (r.left + r.width / 2)).toFixed(1)}px`);
      el.style.setProperty("--dy", `${(innerHeight / 2 - (r.top + r.height / 2)).toFixed(1)}px`);
      el.style.setProperty("--s", s.toFixed(3));
      setPhase("cut");
      // the site starts flying in underneath while the dive is still happening,
      // so its motion is already under way when the overlay dissolves
      timers.push(window.setTimeout(() => html.classList.remove("pl-wait"), 550));
      timers.push(window.setTimeout(() => setPhase("open"), 1050));
      timers.push(window.setTimeout(done, 1050 + 1200));
    };
    const done = () => {
      html.classList.remove("pl-lock", "pl-wait");
      setGone(true);
    };

    const showClip = (i: number) => {
      idx = i;
      const isTitle = i >= CLIPS.length;
      const clip = CLIPS[i];
      mon.dataset.idx = String(i);
      mon.dataset.title = isTitle ? "1" : "";
      mon.style.setProperty("--c", isTitle ? "#ff4d1f" : (clip?.c ?? "#000"));
      monLabel.textContent = i < 0 ? "NO SIGNAL" : isTitle ? "TITLE" : clip.n;
      if (i >= 0) cutFlash();
    };

    const frame = (now: number) => {
      const t = now - start + offset;

      /* ---- 1 · film leader ---- */
      if (t < LEADER_MS) {
        const b = Math.floor(t / BEAT_MS);
        const local = (t % BEAT_MS) / BEAT_MS;
        el.style.setProperty("--sw", `${(local * 360).toFixed(1)}deg`);
        if (b !== beat) {
          beat = b;
          lnum.textContent = String(3 - b);
          lnum.classList.remove("is-pulse");
          void lnum.offsetWidth;
          lnum.classList.add("is-pulse");
          q(".pl-lc").classList.remove("is-pulse");
          void q(".pl-lc").offsetWidth;
          q(".pl-lc").classList.add("is-pulse");
        }
        raf = requestAnimationFrame(frame);
        return;
      }
      if (phase === "leader") setPhase("timeline");

      /* ---- 2 · timeline ---- */
      const ready = (loaded && fonts) || t > MAX_WAIT_MS + LEADER_MS;
      let tp = clamp((t - LEADER_MS) / TIMELINE_MS);
      if (skipping) tp = Math.max(tp, skipFrom + clamp((now - skipAt) / 500) * (1 - skipFrom));
      const p = ready ? tp : Math.min(tp, 0.92); // hold at 92% until genuinely ready
      el.style.setProperty("--p", p.toFixed(4));

      // 3D camera: the suite flies in from the dark, then settles level
      const arrive = 1 - Math.pow(1 - clamp((t - LEADER_MS) / 1300), 3);
      const settle = easeInOut(clamp(p / 0.85));
      const sway = Math.sin(t / 1700);
      cx += ((fine ? px : sway * 0.7) - cx) * 0.06;
      cy += ((fine ? py : Math.cos(t / 2100) * 0.5) - cy) * 0.06;
      el.style.setProperty("--tz", `${(-950 * (1 - arrive)).toFixed(0)}px`);
      el.style.setProperty("--rx", `${(((1 - settle) * 7 - cy * 2.4) * tiltK).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(((1 - settle) * -15 + cx * 3.2 + sway * 0.8) * tiltK).toFixed(2)}deg`);

      // first 40%: ingest clips one by one; last 60%: playhead scrubs the cut
      const ingest = clamp(p / 0.4);
      clipEls.forEach((c, k) => {
        c.toggleAttribute("data-in", ingest >= (k + 0.4) / clipEls.length);
      });
      const ph = clamp((p - 0.4) / 0.6);
      el.style.setProperty("--ph", ph.toFixed(4));

      let target = -1;
      if (ph > 0) {
        let acc = 0;
        target = CLIPS.length; // title card by default
        for (let k = 0; k < CLIPS.length; k++) {
          acc += CLIPS[k].w;
          if (ph * TOTAL < acc) {
            target = k;
            break;
          }
        }
      }
      if (target !== idx) showClip(target);

      tc.textContent = toTimecode(ph * 18);
      pct.textContent = `${String(Math.round(p * 100)).padStart(3, "0")}%`;
      status.textContent = STATUS[Math.min(STATUS.length - 1, Math.floor(p * STATUS.length))];

      /* ---- 3 · title holds, then the cut ---- */
      if (p >= 1 && ready) {
        if (!holdFrom) holdFrom = now;
        if (now - holdFrom > (skipping ? 250 : HOLD_MS)) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };

    if (reduce) {
      setPhase("timeline");
      el.style.setProperty("--p", "1");
      el.style.setProperty("--ph", "1");
      clipEls.forEach((c) => c.setAttribute("data-in", ""));
      showClip(CLIPS.length);
      pct.textContent = "100%";
      timers.push(window.setTimeout(finish, 600));
    } else {
      showClip(-1);
      raf = requestAnimationFrame(frame);
    }

    const onSkip = () => {
      if (skipping || finished) return;
      skipping = true;
      const now = performance.now();
      if (now - start + offset < LEADER_MS) offset = LEADER_MS - (now - start);
      skipAt = now;
      skipFrom = clamp((now - start + offset - LEADER_MS) / TIMELINE_MS);
    };
    el.addEventListener("pointerdown", onSkip);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") onSkip();
    };
    addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      removeEventListener("load", onLoad);
      removeEventListener("keydown", onKey);
      removeEventListener("pointermove", onMove);
      html.classList.remove("pl-lock", "pl-wait");
    };
  }, [off]);

  if (gone || off) return null;

  let wl = 0;
  return (
    <div ref={root} className="pl" data-phase="leader" role="status" aria-label="Loading portfolio">
      <i className="pl-grain" aria-hidden="true" />
      <i className="pl-vig" aria-hidden="true" />

      {/* 1 · film leader */}
      <div className="pl-leader" aria-hidden="true">
        <i className="pl-scr" />
        <span className="pl-lt is-l">REEL 01 · SOUND SYNC</span>
        <span className="pl-lt is-r">PICTURE START</span>
        <div className="pl-lc">
          <i className="pl-lring" />
          <i className="pl-lsweep" />
          <b className="pl-lnum" data-lnum>
            3
          </b>
        </div>
        <span className="pl-lt is-b">VAIBHAV SINGLA · 25 FPS · 3840×2160</span>
      </div>

      {/* 2 + 3 · edit suite */}
      <div className="pl-world" aria-hidden="true">
      <i className="pl-leak" />
      <div className="pl-tl">
        <header className="pl-hd">
          <span className="pl-proj">
            <i /> VAIBHAV_SINGLA_PORTFOLIO
          </span>
          <span className="pl-tc" data-tc>
            00:00:00:00
          </span>
        </header>

        <div className="pl-monwrap">
          <div className="pl-mon" data-mon data-idx="-1">
            <div className="pl-bars" />
            <div className="pl-pic" />
            <div className="pl-guides" />
            <span className="pl-monlabel" data-monlabel>
              NO SIGNAL
            </span>
            <div className="pl-title">
              <h1 aria-label={NAME.join(" ")}>
                {NAME.map((w) => (
                  <span key={w} className="pl-tw">
                    {w.split("").map((c) => {
                      const k = wl++;
                      return (
                        <span key={k} className="pl-tch" style={{ transitionDelay: `${k * 45}ms` }}>
                          {c}
                        </span>
                      );
                    })}
                  </span>
                ))}
              </h1>
              <p>Video Editor × Technologist</p>
            </div>
            <i className="pl-flash" />
            <i className="pl-bar is-t" />
            <i className="pl-bar is-b" />
          </div>
        </div>

        <div className="pl-line">
          <div className="pl-rulerrow">
            <span className="pl-lab" />
            <div className="pl-ruler">
              <i className="pl-rfill" />
            </div>
          </div>
          <div className="pl-tracks">
            <div className="pl-track is-v2">
              <span className="pl-lab">V2</span>
              <div className="pl-lane">
                <span className="pl-gap" style={{ flexGrow: TOTAL - TITLE_W }} />
                <span className="pl-clip is-title" data-clip style={{ flexGrow: TITLE_W }}>
                  TITLE
                </span>
              </div>
            </div>
            <div className="pl-track is-v1">
              <span className="pl-lab">V1</span>
              <div className="pl-lane">
                {CLIPS.map((c) => (
                  <span key={c.n} className="pl-clip" data-clip style={{ flexGrow: c.w, ["--c" as string]: c.c }}>
                    {c.n}
                  </span>
                ))}
                <span className="pl-gap" style={{ flexGrow: TITLE_W }} />
              </div>
            </div>
            <div className="pl-track is-a1">
              <span className="pl-lab">A1</span>
              <div className="pl-lane">
                <div className="pl-wave">
                  {WAVE.map((h, i) => (
                    <i key={i} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
            </div>
            <i className="pl-playhead" />
          </div>
        </div>

        <footer className="pl-ft">
          <span className="pl-pct" data-pct>
            000%
          </span>
          <span className="pl-status" data-status>
            Relinking media
          </span>
          <span className="pl-meta">1 / 25 FPS · ProRes 422</span>
        </footer>
      </div>
      </div>

      <button type="button" className="pl-skip">
        Skip intro
      </button>

      {/* the dive: light streaks and bloom as the camera goes through the screen */}
      <i className="pl-warp" aria-hidden="true" />
      <i className="pl-streak" aria-hidden="true" />
      <i className="pl-bloom" aria-hidden="true" />
    </div>
  );
}
