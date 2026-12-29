"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

interface AppFooterGateProps {
  children: ReactNode;
}

/**
 * Hides the global page footer on `/admin` routes where footer info lives inside the sidebar.
 */
export function AppFooterGate({ children }: AppFooterGateProps) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }
  return <>{children}</>;
}
