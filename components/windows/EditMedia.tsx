"use client";

import { useEffect, useRef, useState } from "react";
import type { Edit } from "@/lib/content";
import { embedId } from "@/lib/drive";
import { useMedia } from "@/lib/mediaContext";

/**
 * Media slot for one edit. Layers, bottom to top:
 *   1. animated "graded" placeholder (always rendered, so the slot is never empty)
 *   2. /public/posters/<slug>.(jpg|webp|png) if it exists
 *   3. /public/videos/<slug>.(mp4|webm) if it exists: muted, looping, loaded on first play
 * Which files exist is read from /public at build time (lib/media.ts).
 */
export function EditMedia({
  edit,
  playing,
  large = false,
  muted = true,
  off = false,
}: {
  edit: Edit;
  playing: boolean;
  large?: boolean;
  muted?: boolean;
  /** preview switched off: hide video + poster so the titled card shows */
  off?: boolean;
}) {
  const { videos, posters } = useMedia();
  // a Drive-player link has no playable file, so no loop preview for it
  const videoSrc = embedId(edit.video) ? undefined : edit.video || videos[edit.slug];
  const posterSrc = edit.poster || posters[edit.slug];
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [armed, setArmed] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const start = edit.clipStart ?? 0;
  const end = edit.clipEnd;
  const clipped = edit.clipStart !== undefined || end !== undefined;

  // only attach the video the first time it is asked to play (derived state, no effect)
  if (playing && !armed && videoSrc) setArmed(true);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) {
      if (clipped && (v.currentTime < start || (end !== undefined && v.currentTime >= end))) v.currentTime = start;
      v.play().catch(() => {});
    } else v.pause();
  }, [playing, armed, clipped, start, end]);

  // sound is the visitor's choice (browsers only allow it after a click, which the toggle is)
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted, armed]);

  return (
    <div
      className={`media ${large ? "is-large" : ""} ${playing ? "is-playing" : ""} ${off ? "is-off" : ""} ${portrait ? "is-portrait" : ""}`}
      style={{ ["--g1" as string]: edit.grade[0], ["--g2" as string]: edit.grade[1] }}
    >
      <div className="media-ph" aria-hidden="true">
        <span className="media-ph-sweep" />
        <span className="media-ph-num">{edit.num}</span>
        <span className="media-ph-title">{edit.title}</span>
        <span className="media-ph-safe" />
      </div>
      {posterSrc ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-dropped file of unknown size; next/image needs dimensions
        <img
          className="media-poster"
          src={posterSrc}
          alt=""
          loading="lazy"
          decoding="async"
          data-on=""
          onLoad={(ev) => setPortrait(ev.currentTarget.naturalHeight > ev.currentTarget.naturalWidth)}
        />
      ) : null}
      {videoSrc && !failed && (armed || !posterSrc) ? (
        <video
          ref={videoRef}
          className="media-video"
          src={clipped ? `${videoSrc.split("#")[0]}#t=${start}${end !== undefined ? `,${end}` : ""}` : `${videoSrc.split("#")[0]}#t=0.1`}
          poster={posterSrc}
          muted={muted}
          loop={!clipped}
          playsInline
          onLoadedMetadata={(e) => {
            setPortrait(e.currentTarget.videoHeight > e.currentTarget.videoWidth);
            if (clipped) e.currentTarget.currentTime = start;
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            // loop just the chosen part of the video
            if (clipped && end !== undefined && v.currentTime >= end - 0.2) v.currentTime = start;
          }}
          onEnded={(e) => {
            if (!clipped) return;
            e.currentTarget.currentTime = start;
            e.currentTarget.play().catch(() => {});
          }}
          preload="metadata"
          data-on={ready ? "" : undefined}
          onCanPlay={() => setReady(true)}
          onLoadedData={() => setReady(true)}
          onError={() => setFailed(true)}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
