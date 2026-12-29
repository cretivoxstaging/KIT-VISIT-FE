"use client";

import { useEffect, useState } from "react";

interface AnimatedPresenceState {
  mounted: boolean;
  isClosing: boolean;
}

/**
 * Delays unmounting by `durationMs` when `isOpen` flips to false so exit animations can play.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  durationMs = 240
): AnimatedPresenceState {
  const [mounted, setMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      const id = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(id);
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const timer = setTimeout(
      () => setMounted(false),
      reducedMotion ? 0 : durationMs
    );
    return () => clearTimeout(timer);
  }, [isOpen, durationMs]);

  return {
    mounted: isOpen || mounted,
    isClosing: !isOpen && mounted,
  };
}
