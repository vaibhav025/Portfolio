"use client";

import { useContent } from "@/lib/contentContext";
import { InlineVideo } from "./InlineVideo";
import { WindowFrame } from "./WindowFrame";

/** Raw footage next to the finished cut, plus what changed: shows how the work is made. */
export function BreakdownWindow() {
  const { breakdown: b } = useContent();
  return (
    <WindowFrame id="breakdown" title="Breakdown — before / after" meta="Process">
      <div className="pf">
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> Behind the edit
        </p>
        <h2 id="breakdown-heading" className="pf-h">
          {b.title}
        </h2>
        {b.edit ? <p className="pf-k">{b.edit}</p> : null}
        {b.intro ? <p className="pf-p">{b.intro}</p> : null}
        {b.raw || b.final ? (
          <div className="pf-duo">
            {b.raw ? (
              <figure>
                <InlineVideo src={b.raw} label="Raw footage" />
                <figcaption>Raw footage</figcaption>
              </figure>
            ) : null}
            {b.final ? (
              <figure>
                <InlineVideo src={b.final} poster={b.poster || undefined} label="Final cut" />
                <figcaption>Final cut</figcaption>
              </figure>
            ) : null}
          </div>
        ) : null}
        {b.steps.length ? (
          <ol className="pf-steps">
            {b.steps.map((s, i) => (
              <li key={i}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                {s}
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </WindowFrame>
  );
}
