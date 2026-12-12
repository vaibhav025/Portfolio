"use client";

import { nav } from "@/lib/content";
import { useTrack } from "@/lib/trackContext";
import { useStore } from "@/lib/store";

/** Persistent top bar: brand + section nav (plain anchor links, native cursor). */
export function Hud() {
  const scene = useStore((s) => s.scene);
  const { show } = useTrack();
  // a nav link disappears together with the section it points to
  const links = nav.filter((n) => n.key === null || show[n.key]);
  return (
    <header className="hud">
      <a className="hud-brand" href="#top">
        <span className="rec-dot" aria-hidden="true" />
        Vaibhav Singla
      </a>
      <nav aria-label="Main" className="hud-nav">
        <ul>
          {links.map((n) => (
            <li key={n.scene}>
              <a href={n.scene === "intro" ? "#top" : `#${n.scene}`} aria-current={scene === n.scene ? "true" : undefined}>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
