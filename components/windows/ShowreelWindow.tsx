"use client";

import { useContent } from "@/lib/contentContext";
import { InlineVideo } from "./InlineVideo";
import { WindowFrame } from "./WindowFrame";

/** One big reel near the top: the first thing a hirer should be able to watch. */
export function ShowreelWindow() {
  const { showreel } = useContent();
  return (
    <WindowFrame id="reel" title="Showreel.mov" meta="Play with sound">
      <div className="pf">
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> Start here
        </p>
        <h2 id="reel-heading" className="pf-h">
          {showreel.title}
        </h2>
        <InlineVideo src={showreel.video} poster={showreel.poster || undefined} label={showreel.title} />
        {showreel.caption ? <p className="pf-p">{showreel.caption}</p> : null}
      </div>
    </WindowFrame>
  );
}
