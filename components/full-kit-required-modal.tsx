"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useAnimatedPresence } from "@/lib/hooks/use-animated-presence";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import type { Asset } from "@/lib/schemas/asset";
import { cn } from "@/lib/utils";

interface FullKitRequiredModalProps {
  isOpen: boolean;
  selectedCount: number;
  totalAvailableCount: number;
  missingAssets: Asset[];
  onClose: () => void;
  onSelectAllAndContinue: () => void;
}

/**
 * Pre-submit modal shown when a borrower selects only part of the digital kit,
 * enforcing that borrowing must include the complete kit rather than individual items.
 */
export function FullKitRequiredModal({
  isOpen,
  selectedCount,
  totalAvailableCount,
  missingAssets,
  onClose,
  onSelectAllAndContinue,
}: FullKitRequiredModalProps) {
  const { mounted, isClosing } = useAnimatedPresence(isOpen, 240);
  useBodyScrollLock(mounted);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-kit-modal-title"
      onClick={() => {
        if (!isClosing) onClose();
      }}
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 sm:items-center sm:p-4",
        isClosing
          ? "animate-backdrop-exit pointer-events-none"
          : "animate-backdrop-enter"
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-xl border border-border-subtle bg-surface shadow-xl sm:rounded-xl",
          isClosing ? "animate-sheet-exit" : "animate-sheet-enter"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="full-kit-modal-title"
                className="text-base font-bold text-ink"
              >
                Wajib Bawa 1 Kit Lengkap
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Baru {selectedCount} dari {totalAvailableCount} barang dipilih.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peringatan 1 kit lengkap"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          <p className="text-sm leading-relaxed text-ink">
            Peminjaman Kit Digital wajib membawa{" "}
            <strong>seluruh perlengkapan dalam 1 kit</strong>, tidak bisa
            dipinjam satuan.
          </p>

          {missingAssets.length > 0 && (
            <div className="rounded-lg border border-border-subtle bg-canvas/70 p-3.5">
              <p className="text-xs font-semibold text-ink-secondary">
                Belum dicentang ({missingAssets.length}):
              </p>
              <ul className="mt-2 space-y-1.5">
                {missingAssets.map((asset) => (
                  <li
                    key={asset.id}
                    className="flex items-center justify-between gap-2 text-xs text-ink"
                  >
                    <span className="truncate font-medium">{asset.name}</span>
                    {asset.owner && (
                      <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                        {asset.owner}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2.5 border-t border-border-subtle px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={onSelectAllAndContinue}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Pilih Semua &amp; Lanjut
          </button>
        </footer>
      </div>
    </div>
  );
}
