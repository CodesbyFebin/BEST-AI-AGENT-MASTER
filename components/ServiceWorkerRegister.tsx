"use client";

import { useEffect } from "react";

/**
 * Registers the versioned service worker. The base path comes from
 * NEXT_PUBLIC_BASE_PATH so the registration URL is correct on a GitHub Pages
 * project path as well as on the apex domain.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => {
      /* Registration is optional; the site works without it. */
    });
  }, []);

  return null;
}
