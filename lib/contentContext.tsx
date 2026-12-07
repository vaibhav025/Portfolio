"use client";

import { createContext, useContext } from "react";
import { defaultContent, type SiteContent } from "./content";

const ContentContext = createContext<SiteContent>(defaultContent);

export const ContentProvider = ContentContext.Provider;
export const useContent = () => useContext(ContentContext);
