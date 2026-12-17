"use client";

import { useEffect } from "react";

/** The desktop Printemps loop is in the HTML for wide screens only. Phones must not download it. */
export function DesktopStripVideo() {
  useEffect(() => {
    const video = document.querySelector<HTMLVideoElement>(".desktop-home video[data-src]");
    if (!video || window.matchMedia("(max-width: 767px)").matches) return;
    const src = video.dataset.src;
    if (!src) return;
    video.src = src;
    video.autoplay = true;
    video.play().catch(() => {});
  }, []);
  return null;
}
