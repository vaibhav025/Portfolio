"use client";

import { useContent } from "@/lib/contentContext";
import { TRACKS, trackLabels } from "@/lib/content";
import { useTrack } from "@/lib/trackContext";
import { BuddyScreen } from "./BuddyScreen";
import { IconArrowUpRight } from "./icons";

type Props = {
  opened: boolean;
  onPlay: () => void;
  /** no WebGL laptop: show the lightweight CSS one instead */
  cssLaptop: boolean;
};

/** First screen: name, role, and a Play button that opens the laptop (scrolling opens it too). */
export function Hero({ opened, onPlay, cssLaptop }: Props) {
  const { profile, resume } = useContent();
  const { track, setTrack, show: sections } = useTrack();
  const video = track === "video";
  const role = (video && profile.roleVideo) || profile.role;
  const availability = video ? profile.availabilityVideo : profile.availability;
  // first thing a visitor can press is the work; buttons for hidden sections disappear
  const resumeHref = resume.pdf || (sections.resume ? "#resume" : "");
  return (
    <section className="hero" data-pose="hero" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <div className="hero-pick" role="group" aria-label="What are you here to see?">
          <p className="hero-pick-q">What are you here to see?</p>
          <div className="hero-pick-row">
            {TRACKS.map((t) => (
              <button key={t} type="button" aria-pressed={track === t} onClick={() => setTrack(t)}>
                <b>{trackLabels[t].label}</b>
                <span>{trackLabels[t].hint}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="eyebrow">
          <span className="rec-dot" aria-hidden="true" /> Portfolio · {profile.location}, IN
        </p>
        <h1 id="hero-heading" className="hero-name">
          <span className="hl">
            <span>{profile.first.charAt(0) + profile.first.slice(1).toLowerCase()}</span>
          </span>
          <span className="hl">
            <span style={{ ["--d" as string]: "0.14s" }}>{profile.last.charAt(0) + profile.last.slice(1).toLowerCase()}</span>
          </span>
        </h1>
        <p className="hero-role">{role}</p>
        {availability ? (
          <p className="hero-avail">
            <i aria-hidden="true" /> {availability}
          </p>
        ) : null}
        <div className="hero-actions">
          {video && sections.showreel ? (
            <a className="btn btn-primary" href="#reel" onClick={onPlay}>
              Watch my reel <IconArrowUpRight className="btn-ico" />
            </a>
          ) : null}
          {sections.work ? (
            <a className={`btn ${video && sections.showreel ? "btn-ghost" : "btn-primary"}`} href="#work" onClick={onPlay}>
              Watch my edits {!(video && sections.showreel) ? <IconArrowUpRight className="btn-ico" /> : null}
            </a>
          ) : null}
          {sections.contact ? (
            <a className={`btn ${sections.work || sections.showreel ? "btn-ghost" : "btn-primary"}`} href="#contact" onClick={onPlay}>
              Get in touch
            </a>
          ) : null}
          {resumeHref ? (
            <a className="btn btn-ghost" href={resumeHref} {...(resume.pdf ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              Resume
            </a>
          ) : null}
        </div>
      </div>

      {cssLaptop ? (
        <div className={`css-laptop ${opened ? "is-open" : ""}`} aria-hidden="true">
          <div className="css-lid">
            <div className="css-screen">
              <BuddyScreen on={opened} />
            </div>
          </div>
          <div className="css-base" />
        </div>
      ) : null}

      <p className="hero-hint" aria-hidden="true" data-hidden={opened ? "" : undefined}>
        Scroll to explore
      </p>
    </section>
  );
}
