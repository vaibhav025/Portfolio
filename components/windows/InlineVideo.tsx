"use client";

import { useRef, useState } from "react";
import { embedId } from "@/lib/drive";
import { IconPlay } from "@/components/ui/icons";

/**
 * Click-to-play video. Before the click only the first frame / poster is fetched
 * (preload="metadata"), so a page with several of these stays light.
 */
export function InlineVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const embed = embedId(src);

  if (embed) {
    return (
      <div className="iv">
        {started ? (
          <iframe className="iv-media" src={src} title={label} allow="autoplay; fullscreen" allowFullScreen />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided poster */}
            {poster ? <img className="iv-media" src={poster} alt="" loading="lazy" /> : null}
            <button type="button" className="iv-play" onClick={() => setStarted(true)} aria-label={`Play ${label}`}>
              <IconPlay />
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="iv">
      <video
        ref={ref}
        className="iv-media"
        src={`${src.split("#")[0]}#t=0.1`}
        poster={poster}
        preload="metadata"
        controls={started}
        playsInline
        aria-label={label}
      />
      {!started ? (
        <button
          type="button"
          className="iv-play"
          aria-label={`Play ${label}`}
          onClick={() => {
            setStarted(true);
            ref.current?.play().catch(() => {});
          }}
        >
          <IconPlay />
        </button>
      ) : null}
    </div>
  );
}
