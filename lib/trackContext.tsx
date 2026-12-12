"use client";

import { createContext, useContext } from "react";
import { defaultContent, visibleSections, type SectionKey, type Track } from "./content";

type TrackState = { track: Track; setTrack: (t: Track) => void; show: Record<SectionKey, boolean> };

const TrackContext = createContext<TrackState>({ track: "video", setTrack: () => {}, show: visibleSections(defaultContent, "video") });

export const TrackProvider = TrackContext.Provider;
export const useTrack = () => useContext(TrackContext);
