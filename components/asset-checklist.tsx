"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, Package, Search, X, ZoomIn } from "lucide-react";
import { useAnimatedPresence } from "@/lib/hooks/use-animated-presence";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import type { Asset } from "@/lib/schemas/asset";
import { formatDateTimeDisplay } from "@/lib/schemas/borrowing";
import { cn } from "@/lib/utils";

export interface BorrowedAssetInfo {
  borrowerName: string;
  returnDate: string;
}

interface AssetChecklistProps {
  assets: Asset[];
  selectedIds: string[];
  onToggleAsset: (assetId: string) => void;
  onSelectAll?: (assetIds: string[]) => void;
  onClearAll?: () => void;
  borrowedByMap?: Record<string, BorrowedAssetInfo>;
  subtitle?: string;
  fetchError?: string;
  validationError?: string;
}

/**
 * Interactive checklist of digital kit assets fetched from Kit Digital API.
 * Includes a selected-item tray, quick search, and a scrollable 2-column grid.
 */
export function AssetChecklist({
  assets,
  selectedIds,
  onToggleAsset,
  onSelectAll,
  onClearAll,
  borrowedByMap = {},
  subtitle = "Pilih perlengkapan yang akan dipinjam.",
  fetchError,
  validationError,
}: AssetChecklistProps) {
  const [filterQuery, setFilterQuery] = useState("");
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [lastPreviewAsset, setLastPreviewAsset] = useState<Asset | null>(null);

  const activePreview = previewAsset ?? lastPreviewAsset;
  const { mounted: isPreviewMounted, isClosing: isPreviewClosing } =
    useAnimatedPresence(Boolean(previewAsset), 200);

  useBodyScrollLock(isPreviewMounted);

  useEffect(() => {
    if (!previewAsset) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPreviewAsset(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [previewAsset]);

  const selectedAssets = useMemo(
    () => assets.filter((asset) => selectedIds.includes(asset.id)),
    [assets, selectedIds]
  );

  const filteredAssets = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (asset) =>
        asset.name.toLowerCase().includes(q) ||
        (asset.description?.toLowerCase().includes(q) ?? false) ||
        (asset.owner?.toLowerCase().includes(q) ?? false)
    );
  }, [assets, filterQuery]);

  const availableFilteredIds = useMemo(
    () =>
      filteredAssets
        .filter((asset) => !borrowedByMap[asset.id])
        .map((asset) => asset.id),
    [filteredAssets, borrowedByMap]
  );

  const totalAvailableCount = useMemo(
    () => assets.filter((asset) => !borrowedByMap[asset.id]).length,
    [assets, borrowedByMap]
  );

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="block text-sm font-semibold text-ink">
            Checklist Barang <span className="text-danger">*</span>
          </span>
          <span className="mt-0.5 block text-xs text-ink-secondary">
            {subtitle}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onSelectAll &&
            availableFilteredIds.length > 0 &&
            selectedIds.length < totalAvailableCount && (
              <button
                type="button"
                onClick={() => onSelectAll(availableFilteredIds)}
                className="inline-flex min-h-9 items-center rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-surface-muted"
              >
                Pilih semua
              </button>
            )}
          {onClearAll && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex min-h-9 items-center rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-surface-muted"
            >
              Hapus semua
            </button>
          )}
          <span className="inline-flex min-h-9 items-center rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium text-ink">
            {selectedIds.length} dipilih
          </span>
        </div>
      </div>

      {assets.length > 0 && (
        <div className="mt-3 space-y-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter nama barang atau owner..."
              aria-label="Filter barang"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3.5 pl-10 text-sm text-ink placeholder:text-ink-secondary/70"
            />
          </div>

          {selectedAssets.length > 0 && (
            <div className="rounded-lg border border-border-subtle bg-surface-muted/40 p-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-secondary">
                  Barang dipilih ({selectedAssets.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedAssets.map((asset) => (
                  <span
                    key={asset.id}
                    className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface py-1 pr-1.5 pl-2.5 text-xs font-medium text-ink"
                  >
                    <span className="max-w-44 truncate">{asset.name}</span>
                    <button
                      type="button"
                      onClick={() => onToggleAsset(asset.id)}
                      aria-label={`Hapus ${asset.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {fetchError ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{fetchError}</span>
        </div>
      ) : assets.length === 0 ? (
        <div className="mt-3 rounded-lg border border-border-subtle bg-surface-muted/50 p-6 text-center text-sm text-ink-secondary">
          Belum ada barang aktif tersedia di Kit Digital API.
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="mt-3 rounded-lg border border-border-subtle bg-surface-muted/50 p-6 text-center text-sm text-ink-secondary">
          Tidak ada barang yang cocok dengan &ldquo;{filterQuery}&rdquo;.
        </div>
      ) : (
        <div className="mt-3 max-h-[420px] overflow-y-auto pr-1">
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredAssets.map((asset) => {
              const borrowedInfo = borrowedByMap[asset.id];
              const isUnavailable = Boolean(borrowedInfo);
              const checked = !isUnavailable && selectedIds.includes(asset.id);
              return (
                <li key={asset.id} className="min-w-0">
                  <label
                    className={cn(
                      "flex h-full min-h-14 items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2",
                      isUnavailable
                        ? "cursor-not-allowed border-border-subtle bg-surface-muted/60 opacity-70"
                        : checked
                          ? "cursor-pointer border-accent/60 bg-accent/5"
                          : "cursor-pointer border-border-subtle bg-surface hover:bg-surface-muted/40"
                    )}
                  >
                    <input
                      type="checkbox"
                      disabled={isUnavailable}
                      checked={checked}
                      onChange={() => {
                        if (!isUnavailable) onToggleAsset(asset.id);
                      }}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors",
                        isUnavailable
                          ? "border-border-subtle bg-surface-muted"
                          : checked
                            ? "border-accent bg-accent text-white"
                            : "border-border-strong bg-surface"
                      )}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>

                    {asset.pictureUrl ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setLastPreviewAsset(asset);
                          setPreviewAsset(asset);
                        }}
                        aria-label={`Lihat gambar ${asset.name}`}
                        title="Klik untuk perbesar gambar"
                        className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface"
                      >
                        <Image
                          src={asset.pictureUrl}
                          alt={asset.name}
                          width={44}
                          height={44}
                          className="h-full w-full object-cover transition-opacity group-hover:opacity-80"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center bg-ink/40 text-surface opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <ZoomIn className="h-4 w-4" />
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface-muted text-ink-secondary">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-ink">
                          {asset.name}
                        </span>
                        {isUnavailable && (
                          <span className="shrink-0 rounded bg-danger/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-danger">
                            Dipinjam
                          </span>
                        )}
                      </div>
                      {borrowedInfo ? (
                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          Oleh {borrowedInfo.borrowerName}, s/d{" "}
                          <span className="font-mono">
                            {formatDateTimeDisplay(borrowedInfo.returnDate)}
                          </span>
                        </p>
                      ) : (
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          {asset.owner && (
                            <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                              {asset.owner}
                            </span>
                          )}
                          {asset.description && (
                            <span className="truncate text-xs text-ink-secondary">
                              {asset.description}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {validationError && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </p>
      )}

      {isPreviewMounted && activePreview?.pictureUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="asset-preview-title"
          onClick={() => setPreviewAsset(null)}
          className={cn(
            "fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4",
            isPreviewClosing
              ? "animate-backdrop-exit pointer-events-none"
              : "animate-backdrop-enter"
          )}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "w-full max-w-lg overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xl",
              isPreviewClosing ? "animate-dialog-exit" : "animate-dialog-enter"
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
              <div className="min-w-0">
                <h3
                  id="asset-preview-title"
                  className="truncate text-base font-bold text-ink"
                >
                  {activePreview.name}
                </h3>
                {activePreview.owner && (
                  <p className="font-mono text-xs text-ink-secondary">
                    {activePreview.owner}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                aria-label="Tutup pratinjau gambar"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-center bg-surface-muted/50 p-4">
              <Image
                src={activePreview.pictureUrl}
                alt={activePreview.name}
                width={800}
                height={600}
                className="max-h-[65dvh] w-auto rounded-lg object-contain"
              />
            </div>

            {activePreview.description && (
              <div className="border-t border-border-subtle px-5 py-3 text-sm text-ink-secondary">
                {activePreview.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
