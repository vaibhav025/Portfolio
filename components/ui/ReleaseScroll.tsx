"use client";

import { useEffect } from "react";

/** The root layout locks scroll for the site's preloader; /admin and /resume have none, so unlock it. */
export function ReleaseScroll() {
  useEffect(() => {
    document.documentElement.classList.remove("pl-lock", "pl-wait");
  }, []);
  return null;
}
