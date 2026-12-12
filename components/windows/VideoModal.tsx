"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Edit } from "@/lib/content";
import { embedId } from "@/lib/drive";

/**
 * Full-length player. Mounted only while open, so the video file is not
 * requested until a visitor presses "Watch Edit" (keeps the page light).
 */
export function VideoModal({ edit, src, poster, onClose }: { edit: Edit; src: string; poster?: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="vmodal" role="dialog" aria-modal="true" aria-label={edit.title} onClick={onClose}>
      <div className="vmodal-box" onClick={(e) => e.stopPropagation()}>
        <div className="vmodal-bar">
          <span className="vmodal-title">{edit.title}</span>
          <button ref={closeRef} type="button" className="vmodal-x" onClick={onClose} aria-label="Close video">
            ✕
          </button>
        </div>
        {embedId(src) ? (
          <iframe className="vmodal-video vmodal-frame" src={src} title={edit.title} allow="autoplay; fullscreen" allowFullScreen />
        ) : (
          <video className="vmodal-video" src={src} poster={poster} controls autoPlay playsInline preload="auto" />
        )}
        {edit.link ? (
          <a className="vmodal-link" href={edit.link} target="_blank" rel="noopener noreferrer">
            Also on Instagram ↗
          </a>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
