"use client";

import { useEffect } from "react";

interface SavedBodyStyles {
  htmlOverflow: string;
  bodyOverflow: string;
  bodyPosition: string;
  bodyTop: string;
  bodyWidth: string;
  bodyOverscroll: string;
  scrollY: number;
  pathname: string;
}

let activeLockCount = 0;
let savedStyles: SavedBodyStyles | null = null;

/**
 * Freezes background page scrolling (including iOS/Android touch scroll) while one or more
 * modals are open. Uses a reference counter so overlapping modals never overwrite original styles,
 * and skips restoring scrollY if the user navigated to a different route.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;

    const html = document.documentElement;
    const body = document.body;

    if (activeLockCount === 0) {
      const scrollY = window.scrollY;
      savedStyles = {
        htmlOverflow: html.style.overflow,
        bodyOverflow: body.style.overflow,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyWidth: body.style.width,
        bodyOverscroll: body.style.overscrollBehavior,
        scrollY,
        pathname: window.location.pathname,
      };

      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      body.style.position = "fixed";
      body.style.top = `-${scrollY}px`;
      body.style.width = "100%";
      body.style.overscrollBehavior = "none";
    }

    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0 && savedStyles) {
        const snapshot = savedStyles;
        savedStyles = null;

        html.style.overflow = snapshot.htmlOverflow;
        body.style.overflow = snapshot.bodyOverflow;
        body.style.position = snapshot.bodyPosition;
        body.style.top = snapshot.bodyTop;
        body.style.width = snapshot.bodyWidth;
        body.style.overscrollBehavior = snapshot.bodyOverscroll;

        if (window.location.pathname === snapshot.pathname) {
          window.scrollTo(0, snapshot.scrollY);
        }
      }
    };
  }, [locked]);
}
