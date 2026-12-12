"use client";

import { useContent } from "@/lib/contentContext";
import { IconArrowUpRight } from "@/components/ui/icons";
import { WindowFrame } from "./WindowFrame";

/** The social media pages I run, my role on each, and real numbers when there are any. */
export function SocialWindow() {
  const { social } = useContent();
  return (
    <WindowFrame id="social" title="Analytics — Social media" meta={`${social.pages.length} pages`}>
      <div className="pf">
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> Beyond the edit
        </p>
        <h2 id="social-heading" className="pf-h">
          Social media <em>work</em>
        </h2>
        {social.intro ? <p className="pf-p">{social.intro}</p> : null}
        <ul className="pf-cards">
          {social.pages.map((p) => (
            <li key={p.name + p.role} className="pf-card">
              <p className="pf-card-period">{p.period}</p>
              <h3 className="pf-card-h">{p.name}</h3>
              <p className="pf-card-role">{p.role}</p>
              {p.stats.length ? (
                <dl className="pf-stats">
                  {p.stats.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>{s.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {p.note ? <p className="pf-card-p">{p.note}</p> : null}
              {p.link ? (
                <a className="pf-card-link" href={p.link} target="_blank" rel="noopener noreferrer">
                  View page <IconArrowUpRight />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </WindowFrame>
  );
}
