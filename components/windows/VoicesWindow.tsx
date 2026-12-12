"use client";

import { useContent } from "@/lib/contentContext";
import { WindowFrame } from "./WindowFrame";

/** Short quotes from people who have worked with me. */
export function VoicesWindow() {
  const { voices } = useContent();
  return (
    <WindowFrame id="voices" title="Messages — Kind words" meta={`${voices.length}`}>
      <div className="pf">
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> From people I&apos;ve worked with
        </p>
        <h2 id="voices-heading" className="pf-h">
          Kind <em>words</em>
        </h2>
        <ul className="pf-quotes">
          {voices.map((v) => (
            <li key={v.quote.slice(0, 24) + v.name}>
              <blockquote>“{v.quote}”</blockquote>
              {v.name ? (
                <p className="pf-who">
                  {v.name}
                  {v.role ? <span> · {v.role}</span> : null}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </WindowFrame>
  );
}
