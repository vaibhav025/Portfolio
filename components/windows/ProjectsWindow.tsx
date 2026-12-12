"use client";

import { useContent } from "@/lib/contentContext";
import { WindowFrame } from "./WindowFrame";

/** Overall view: projects, hackathons and skills, read from the résumé data (edit them under Résumé in /admin). */
export function ProjectsWindow() {
  const { resume } = useContent();
  return (
    <WindowFrame id="projects" title="Projects — Build & design" meta={`${resume.projects.length} projects`}>
      <div className="pf">
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> Beyond video
        </p>
        <h2 id="projects-heading" className="pf-h">
          Projects <em>&amp; wins</em>
        </h2>
        {resume.projects.length ? (
          <ul className="pf-cards">
            {resume.projects.map((p) => (
              <li key={p.name} className="pf-card">
                <p className="pf-card-period">{p.tag}</p>
                <h3 className="pf-card-h">{p.name}</h3>
                <p className="pf-card-p">{p.text}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {resume.achievements.length ? (
          <>
            <h3 className="pf-sub">Achievements</h3>
            <ul className="pf-list">
              {resume.achievements.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </>
        ) : null}
        {resume.skills.length ? (
          <>
            <h3 className="pf-sub">Skills</h3>
            <ul className="rz-chips" aria-label="Skills">
              {resume.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </WindowFrame>
  );
}
