"use client";

import { useContent } from "@/lib/contentContext";
import { IconArrowUpRight } from "@/components/ui/icons";
import { WindowFrame } from "./WindowFrame";

/** The resume as an exported document window. Used on the home page and on /resume. */
export function ResumeWindow({ className = "" }: { className?: string }) {
  const { resume: r } = useContent();
  return (
    <WindowFrame id="resume" title="Export — resume.pdf" meta="1 page · A4" className={`win-resume ${className}`}>
      <article className="rz">
        <header className="rz-head">
          <div>
            <p className="eyebrow">
              <span className="rec-dot" aria-hidden="true" /> Résumé
            </p>
            <h2 id="resume-heading" className="rz-name">
              {r.name}
            </h2>
            <p className="rz-loc">{r.location}</p>
          </div>
          {r.pdf ? (
            <div className="rz-actions">
              <a className="btn btn-primary" href={r.pdf} download>
                Download PDF <IconArrowUpRight className="btn-ico" />
              </a>
            </div>
          ) : null}
        </header>

        <ul className="rz-links" aria-label="Contact links">
          {r.links.map((l) => (
            <li key={l.label}>
              <a href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <section className="rz-sec">
          <h3 className="rz-h">Summary</h3>
          <div>
            <p className="rz-p">{r.summary}</p>
            <ul className="rz-chips" aria-label="Core competencies">
              {r.competencies.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        {r.groups.map((g) => (
          <section className="rz-sec" key={g.title}>
            <h3 className="rz-h">{g.title}</h3>
            <ol className="rz-list">
              {g.entries.map((e) => (
                <li className="rz-entry" key={e.role + e.org}>
                  <div className="rz-entry-top">
                    <p className="rz-role">
                      {e.role} <span>· {e.org}</span>
                    </p>
                    {e.date ? <span className="rz-date">{e.date}</span> : null}
                  </div>
                  {e.bullets?.map((b) => (
                    <p className="rz-b" key={b}>
                      {b}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          </section>
        ))}

        <section className="rz-sec">
          <h3 className="rz-h">Education</h3>
          <div className="rz-entry">
            <div className="rz-entry-top">
              <p className="rz-role">
                {r.education.degree} <span>· {r.education.school}</span>
              </p>
              <span className="rz-date">{r.education.date}</span>
            </div>
            <p className="rz-b">{r.education.note}</p>
          </div>
        </section>

        <section className="rz-sec">
          <h3 className="rz-h">Achievements</h3>
          <ul className="rz-list is-bullets">
            {r.achievements.map((a) => (
              <li key={a} className="rz-b">
                {a}
              </li>
            ))}
          </ul>
        </section>

        <section className="rz-sec">
          <h3 className="rz-h">Projects</h3>
          <ol className="rz-projects">
            {r.projects.map((p) => (
              <li key={p.name}>
                <p className="rz-role">{p.name}</p>
                <p className="rz-tag">{p.tag}</p>
                <p className="rz-b">{p.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="rz-sec">
          <h3 className="rz-h">Skills</h3>
          <ul className="rz-chips" aria-label="Skills">
            {r.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </article>
    </WindowFrame>
  );
}
