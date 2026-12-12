"use client";

import dynamic from "next/dynamic";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { sceneState } from "@/components/scene/sceneState";
import { measureAnchors, poseAt } from "@/components/scene/path";
import { AboutWindow } from "@/components/windows/AboutWindow";
import { ContactWindow } from "@/components/windows/ContactWindow";
import { ResumeWindow } from "@/components/windows/ResumeWindow";
import { ExperienceWindow } from "@/components/windows/ExperienceWindow";
import { OriginWindow } from "@/components/windows/OriginWindow";
import { TerminalWindow } from "@/components/windows/TerminalWindow";
import { WorkWindow } from "@/components/windows/WorkWindow";
import { ShowreelWindow } from "@/components/windows/ShowreelWindow";
import { BreakdownWindow } from "@/components/windows/BreakdownWindow";
import { SocialWindow } from "@/components/windows/SocialWindow";
import { VoicesWindow } from "@/components/windows/VoicesWindow";
import { ProjectsWindow } from "@/components/windows/ProjectsWindow";
import { Hero } from "@/components/ui/Hero";
import { Hud } from "@/components/ui/Hud";
import { NowPlaying } from "@/components/ui/NowPlaying";
import { Outro } from "@/components/ui/Outro";
import { Preloader } from "@/components/ui/Preloader";
import { Overlays } from "@/components/ui/Overlays";
import { ContentProvider } from "@/lib/contentContext";
import { visibleSections, type SectionKey, type SiteContent, type Track } from "@/lib/content";
import { TrackProvider } from "@/lib/trackContext";
import { MediaProvider, type MediaManifest } from "@/lib/mediaContext";
import { store } from "@/lib/store";

/** three.js lives in its own chunk; phones and reduced-motion visitors never download it */
const LaptopScene = dynamic(() => import("@/components/scene/LaptopScene"), { ssr: false });

/* The floating 3D laptop needs room, a mouse, motion allowed and WebGL. */
const QUERY = "(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
/** opening the laptop by scrolling: how far (px) the first scroll must go */
const AUTO_OPEN_AT = 40;

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const subscribe = (cb: () => void) => {
  const mq = matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getMode = () => (matchMedia(QUERY).matches && hasWebGL() ? "3d" : "lite");

/** order of sections in each view */
const ORDER: Record<Track, SectionKey[]> = {
  video: ["showreel", "work", "breakdown", "social", "voices", "about", "experience", "nowPlaying", "origin", "terminal", "contact", "resume", "outro"],
  overall: ["about", "projects", "experience", "nowPlaying", "origin", "work", "terminal", "voices", "contact", "resume", "outro"],
};

export default function Site({ media, content, initialTrack }: { media: MediaManifest; content: SiteContent; initialTrack: Track }) {
  const [track, setTrackState] = useState<Track>(initialTrack);
  const mode = useSyncExternalStore(subscribe, getMode, () => "pending" as const);
  const root = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const show = useMemo(() => visibleSections(content, track), [content, track]);
  /** switch view without a reload; the address keeps ?for= so the link can be shared */
  const setTrack = useCallback((t: Track) => {
    setTrackState(t);
    history.replaceState(null, "", `?for=${t}`);
    scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const trackValue = useMemo(() => ({ track, setTrack, show }), [track, setTrack, show]);

  const play = useCallback(() => {
    setOpened(true);
    sceneState.opened = 1;
  }, []);

  // the first real scroll opens the laptop too
  useEffect(() => {
    if (opened) return;
    const onScroll = () => {
      if (window.scrollY > AUTO_OPEN_AT) play();
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [opened, play]);

  // content fades in once and stays (never re-animates on the way back)
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    el.querySelectorAll(".reveal").forEach((n) => io.observe(n));

    // nav highlight follows the section in the middle of the screen
    const spy = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) store.set({ scene: (e.target as HTMLElement).dataset.scene ?? "intro" });
        }),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    el.querySelectorAll("[data-scene]").forEach((n) => spy.observe(n));
    return () => {
      io.disconnect();
      spy.disconnect();
    };
  }, [track]);

  // 3D only: scroll position -> laptop pose, pointer -> parallax
  useEffect(() => {
    if (mode !== "3d" || !root.current) return;
    const el = root.current;
    let anchors = measureAnchors(el);
    let raf = 0;
    const update = () => {
      raf = 0;
      poseAt(anchors, window.scrollY, sceneState.target);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const remeasure = () => {
      anchors = measureAnchors(el);
      update();
    };
    const ro = new ResizeObserver(remeasure);
    ro.observe(el);
    const onMove = (e: PointerEvent) => {
      sceneState.mouseX = (e.clientX / innerWidth) * 2 - 1;
      sceneState.mouseY = (e.clientY / innerHeight) * 2 - 1;
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
    };
  }, [mode, track]);

  // experience rail fills as its section scrolls past (transform only, rAF-throttled)
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const exp = root.current?.querySelector<HTMLElement>("#experience");
    const rail = root.current?.querySelector<HTMLElement>("[data-vrail]");
    if (!exp || !rail) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = exp.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      rail.style.transform = `scaleY(${p.toFixed(3)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [track]);

  const onSceneReady = useCallback(() => setSceneReady(true), []);

  const renderSection = (k: SectionKey) => {
    switch (k) {
      case "showreel":
        return (
          <div className="sec sec-wide reveal" data-pose="now" data-scene="reel">
            <ShowreelWindow />
          </div>
        );
      case "work":
        return (
          <div className="sec sec-work reveal" data-pose="work" data-scene="work">
            <WorkWindow />
          </div>
        );
      case "breakdown":
        return (
          <div className="sec sec-wide reveal" data-pose="now" data-scene="work">
            <BreakdownWindow />
          </div>
        );
      case "social":
        return (
          <div className="sec sec-wide reveal" data-pose="now" data-scene="social">
            <SocialWindow />
          </div>
        );
      case "voices":
        return (
          <div className="sec sec-wide reveal" data-pose="now" data-scene="about">
            <VoicesWindow />
          </div>
        );
      case "projects":
        return (
          <div className="sec sec-wide reveal" data-pose="now" data-scene="projects">
            <ProjectsWindow />
          </div>
        );
      case "about":
        return (
          <div className="sec side-right reveal" data-pose="about" data-scene="about">
            <AboutWindow />
          </div>
        );
      case "experience":
        return (
          <div className="sec side-left reveal" data-pose="experience" data-scene="experience">
            <ExperienceWindow vertical />
          </div>
        );
      case "nowPlaying":
        return <NowPlaying />;
      case "origin":
        return (
          <div className="sec side-right reveal" data-pose="origin" data-scene="about">
            <OriginWindow />
          </div>
        );
      case "terminal":
        return (
          <div className="sec side-left reveal" data-pose="terminal" data-scene="about">
            <TerminalWindow />
          </div>
        );
      case "contact":
        return (
          <div className="sec side-right reveal" data-pose="contact" data-scene="contact">
            <ContactWindow />
          </div>
        );
      case "resume":
        return (
          <div className="sec sec-resume reveal" data-pose="now" data-scene="resume">
            <ResumeWindow />
          </div>
        );
      case "outro":
        return (
          <div className="reveal" data-scene="contact">
            <Outro />
          </div>
        );
    }
  };

  return (
    <ContentProvider value={content}>
    <MediaProvider value={media}>
    <TrackProvider value={trackValue}>
      <div className={`site is-${mode}`} ref={root} id="top">
        {mode === "3d" ? (
          <div className={`scene ${sceneReady ? "is-ready" : ""}`}>
            <LaptopScene onReady={onSceneReady} />
          </div>
        ) : null}

        <Preloader />
        <Hud />
        <main>
          <div data-scene="intro">
            <Hero opened={opened} onPlay={play} cssLaptop={mode === "lite"} />
          </div>

          {ORDER[track].map((k) => (show[k] ? <Fragment key={k}>{renderSection(k)}</Fragment> : null))}
        </main>
        <Overlays />
      </div>
    </TrackProvider>
    </MediaProvider>
    </ContentProvider>
  );
}
