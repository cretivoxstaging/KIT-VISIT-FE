import Link from "next/link";
import { Briefcase, RotateCcw } from "lucide-react";

interface AppHeaderProps {
  active?: "home" | "visit" | "return";
  wide?: boolean;
}

/**
 * Shared sticky top bar with the Cretivox wordmark and segmented Visit/Return navigation.
 */
export function AppHeader({ active = "home", wide = false }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/95 backdrop-blur-xs">
      <div
        className={`mx-auto flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 ${
          wide ? "max-w-5xl" : "max-w-3xl"
        }`}
      >
        <Link
          href="/"
          aria-label="Cretivox Kit Digital"
          className="inline-flex min-h-11 min-w-0 flex-col items-start justify-center gap-0.5 text-ink sm:flex-row sm:items-center sm:gap-2.5"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="177"
            height="24"
            fill="none"
            viewBox="78 0 177 24"
            className="h-3.5 w-auto shrink-0 sm:h-4"
            aria-hidden="true"
          >
            <g fill="currentColor">
              <path d="M95.727 7.809c.221-2.31-1.232-3.163-3.034-3.163-3.825 0-5.723 3.508-6.61 7.683-.316 1.39-1.486 7.147 3.413 7.147 3.351 0 4.205-2.435 4.521-3.322h6.577c-1.549 7.147-8.95 7.747-11.921 7.747-2.215 0-6.04-.38-8.034-3.035-1.923-2.652-1.577-6.29-1.07-8.662.666-3.13 2.056-6.26 4.712-8.695C87.19.853 90.35.159 93.67.159c3.7 0 6.323.886 7.717 2.78 1.423 1.96 1.012 4.016.853 4.87zM107.269.633h10.56c4.113 0 5.628.253 6.673 1.644.57.695 1.169 1.96.665 4.428-.537 2.498-1.769 3.572-3.005 4.238-1.644.915-3.067 1.074-3.729 1.17l-.034.124c4.429.125 4.238 2.086 4.017 5.598-.125 1.549-.316 4.017-.125 5.628h-6.86c-.095-1.39.125-3.13.35-5.153.283-2.751.412-3.763-2.435-3.763h-2.656l-1.898 8.916h-6.356zm4.3 9.802h2.373c1.39 0 2.085 0 2.655-.191 1.486-.442 2.056-1.865 2.214-2.593.6-2.814-1.864-2.814-3.7-2.814h-2.372zM130.225.695h17.136l-.916 4.362h-10.876l-1.011 4.745h10.243l-.949 4.363h-10.243l-1.012 4.87h11.13l-.949 4.428h-17.39zM155.457 5.153h-6.956l.949-4.52h20.458l-.949 4.52h-7.113l-3.888 18.31h-6.389zM172.123.633h6.514l-4.837 22.83h-6.514zM181.039.633h6.988l1.677 16.537L198.683.633h6.293l-13.153 22.83h-7.559zM207.948 3.163C211.457.253 215.885 0 217.559 0c9.107 0 10.181 6.547 8.982 12.112C224.614 21.22 217.559 24 212.123 24c-6.073 0-11.005-3.35-9.203-11.858.316-1.52 1.548-6.073 5.028-8.982zm5.249 16.188c4.52 0 6.164-4.175 6.83-7.334.662-3.193.254-4.775-.221-5.786-.662-1.265-2.056-1.644-3.446-1.644-4.175 0-6.073 3.604-6.926 7.525-.758 3.638-.441 7.243 3.763 7.243zM231.503 23.463h-7.4l11.192-11.888L229.572.636h8.158l2.972 7.084 6.102-7.084h7.272L243.674 11.45l5.977 12.017h-8.096l-3.258-8.125-6.798 8.125z" />
            </g>
          </svg>
          <span className="text-[11px] leading-tight font-semibold text-ink-secondary sm:border-l sm:border-border-subtle sm:pl-2.5 sm:text-xs sm:leading-normal">
            Kit Digital
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border-subtle bg-surface-muted/70 p-1"
        >
          <Link
            href="/pinjam"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors sm:px-3.5 ${
              active === "visit"
                ? "bg-surface text-accent shadow-xs"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Visit</span>
          </Link>
          <Link
            href="/return"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors sm:px-3.5 ${
              active === "return"
                ? "bg-surface text-accent shadow-xs"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Return</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
