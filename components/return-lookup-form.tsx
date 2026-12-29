"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Loader2, Search } from "lucide-react";
import { lookupBorrowingAction } from "@/app/actions/borrowing";
import { cn } from "@/lib/utils";

/**
 * Lookup form for entering a Borrowing Number before viewing the Return detail screen.
 */
export function ReturnLookupForm() {
  const router = useRouter();
  const [borrowingNumber, setBorrowingNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = borrowingNumber.trim();
    if (!trimmed) {
      setError("Masukkan Borrowing Number terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    const res = await lookupBorrowingAction(trimmed);
    setIsLoading(false);

    if (!res.success) {
      setError(res.error);
      return;
    }

    router.push(`/return/${encodeURIComponent(res.data.borrowingNumber)}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label
          htmlFor="borrowing-number-input"
          className="block text-sm font-semibold text-ink"
        >
          Borrowing Number <span className="text-danger">*</span>
        </label>
        <div className="relative mt-2">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-secondary"
            aria-hidden="true"
          />
          <input
            id="borrowing-number-input"
            type="text"
            value={borrowingNumber}
            onChange={(e) => {
              setBorrowingNumber(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Contoh: KIT-21122026-4297"
            autoComplete="off"
            className={cn(
              "min-h-11 w-full rounded-lg border bg-surface py-2.5 pr-4 pl-10 font-mono text-sm text-ink placeholder:font-sans placeholder:text-ink-secondary/70",
              error ? "border-danger" : "border-border-strong"
            )}
          />
        </div>

        {error && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>{isLoading ? "Mencari..." : "Lanjut ke Detail Return"}</span>
      </button>
    </form>
  );
}
