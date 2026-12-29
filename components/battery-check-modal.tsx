"use client";

import { useEffect } from "react";
import { useAnimatedPresence } from "@/lib/hooks/use-animated-presence";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import {
  AlertCircle,
  AlertTriangle,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Check,
  Loader2,
  PackageCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { assetHasBattery, type Asset } from "@/lib/schemas/asset";
import {
  BATTERY_STATUS_OPTIONS,
  PHYSICAL_CONDITION_OPTIONS,
  type ApiAssetItemPayload,
  type BatteryStatus,
  type PhysicalCondition,
  type ReturnedAssetInput,
} from "@/lib/schemas/borrowing";
import { cn } from "@/lib/utils";

export interface ConditionDraft {
  batteryStatus?: BatteryStatus;
  physicalCondition?: PhysicalCondition;
  notes: string;
}

const BATTERY_VISUALS: Record<
  BatteryStatus,
  {
    Icon: LucideIcon;
    unselectedCard: string;
    unselectedIcon: string;
    unselectedHint: string;
    selectedCard: string;
  }
> = {
  full: {
    Icon: BatteryFull,
    unselectedCard:
      "border-emerald-700/40 bg-emerald-50/60 text-emerald-950 hover:bg-emerald-100/70",
    unselectedIcon: "text-emerald-700",
    unselectedHint: "text-emerald-800",
    selectedCard: "border-success bg-success text-white",
  },
  medium: {
    Icon: BatteryMedium,
    unselectedCard:
      "border-amber-700/40 bg-amber-50/70 text-amber-950 hover:bg-amber-100/70",
    unselectedIcon: "text-amber-700",
    unselectedHint: "text-amber-800",
    selectedCard: "border-warning bg-warning text-white",
  },
  low: {
    Icon: BatteryLow,
    unselectedCard:
      "border-red-700/40 bg-red-50/70 text-red-950 hover:bg-red-100/70",
    unselectedIcon: "text-red-700",
    unselectedHint: "text-red-800",
    selectedCard: "border-danger-strong bg-danger-strong text-white",
  },
  no_battery: {
    Icon: Battery,
    unselectedCard:
      "border-border-strong bg-surface text-ink hover:bg-surface-muted",
    unselectedIcon: "text-ink-secondary",
    unselectedHint: "text-ink-secondary",
    selectedCard: "border-neutral-strong bg-neutral-strong text-white",
  },
};

const PHYSICAL_VISUALS: Record<
  PhysicalCondition,
  {
    Icon: LucideIcon;
    unselectedCard: string;
    unselectedIcon: string;
    unselectedHint: string;
    selectedCard: string;
  }
> = {
  good: {
    Icon: PackageCheck,
    unselectedCard:
      "border-emerald-700/40 bg-emerald-50/60 text-emerald-950 hover:bg-emerald-100/70",
    unselectedIcon: "text-emerald-700",
    unselectedHint: "text-emerald-800",
    selectedCard: "border-success bg-success text-white",
  },
  note: {
    Icon: AlertTriangle,
    unselectedCard:
      "border-amber-700/40 bg-amber-50/70 text-amber-950 hover:bg-amber-100/70",
    unselectedIcon: "text-amber-700",
    unselectedHint: "text-amber-800",
    selectedCard: "border-warning bg-warning text-white",
  },
};

interface BatteryCheckModalProps {
  isOpen: boolean;
  assets: Asset[];
  drafts: Record<string, ConditionDraft>;
  onChangeDraft: (assetId: string, next: ConditionDraft) => void;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  mode?: "borrow" | "return";
  warningBanner?: string;
}

/**
 * Smart pre-submit modal: asks battery status for battery-powered assets
 * and physical condition for non-battery assets (e.g. bags, tripods, cables).
 */
export function BatteryCheckModal({
  isOpen,
  assets,
  drafts,
  onChangeDraft,
  onClose,
  onConfirm,
  isSubmitting,
  mode = "borrow",
  warningBanner,
}: BatteryCheckModalProps) {
  const { mounted, isClosing } = useAnimatedPresence(isOpen, 240);
  useBodyScrollLock(mounted);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!mounted) return null;

  const isItemChecked = (asset: Asset) => {
    const draft = drafts[asset.id];
    if (!draft) return false;
    return assetHasBattery(asset)
      ? Boolean(draft.batteryStatus)
      : Boolean(draft.physicalCondition);
  };

  const checkedCount = assets.filter(isItemChecked).length;
  const allChecked = assets.length > 0 && checkedCount === assets.length;
  const hasAnyBattery = assets.some(assetHasBattery);
  const hasAnyPhysical = assets.some((a) => !assetHasBattery(a));

  const modalTitle =
    mode === "return"
      ? "Cek Kondisi Barang Sebelum Return"
      : hasAnyBattery && hasAnyPhysical
        ? "Cek Kondisi Barang & Baterai"
        : hasAnyBattery
          ? "Cek Kondisi Baterai Sebelum Submit"
          : "Cek Kondisi Barang Sebelum Submit";

  const confirmLabel =
    mode === "return" ? "Konfirmasi & Return" : "Konfirmasi & Submit";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="battery-modal-title"
      onClick={() => {
        if (!isSubmitting && !isClosing) onClose();
      }}
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 sm:items-center sm:p-4",
        isClosing ? "animate-backdrop-exit pointer-events-none" : "animate-backdrop-enter"
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-xl border border-border-subtle bg-surface shadow-xl sm:rounded-xl",
          isClosing ? "animate-sheet-exit" : "animate-sheet-enter"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-ink">
              {hasAnyBattery ? (
                <BatteryCharging className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PackageCheck className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="battery-modal-title"
                className="text-base font-bold text-ink"
              >
                {modalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Periksa kondisi tiap barang sesuai jenisnya ({checkedCount}/
                {assets.length} selesai).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup modal cek kondisi"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {warningBanner && (
            <div className="flex items-start gap-2.5 rounded-lg border border-danger/40 bg-danger/5 p-3.5 text-xs font-medium text-danger">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{warningBanner}</span>
            </div>
          )}

          {assets.map((asset) => {
            const current = drafts[asset.id] ?? { notes: "" };
            const needsBattery = assetHasBattery(asset);
            const checked = isItemChecked(asset);

            return (
              <div
                key={asset.id}
                className="rounded-lg border border-border-subtle bg-canvas/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {asset.name}
                    </span>
                    <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                      {needsBattery ? "Pakai Baterai" : "Non-Baterai"}
                    </span>
                  </div>
                  {checked && (
                    <span className="inline-flex items-center gap-1 rounded bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Dicek
                    </span>
                  )}
                </div>

                {needsBattery ? (
                  <div
                    role="radiogroup"
                    aria-label={`Kondisi baterai ${asset.name}`}
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    {BATTERY_STATUS_OPTIONS.map((option) => {
                      const selected = current.batteryStatus === option.value;
                      const visual = BATTERY_VISUALS[option.value];
                      const StatusIcon = visual.Icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() =>
                            onChangeDraft(asset.id, {
                              ...current,
                              batteryStatus: option.value,
                            })
                          }
                          className={cn(
                            "flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors",
                            selected
                              ? visual.selectedCard
                              : visual.unselectedCard
                          )}
                        >
                          <StatusIcon
                            className={cn(
                              "h-5 w-5 shrink-0",
                              selected ? "text-white" : visual.unselectedIcon
                            )}
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold">
                              {option.label}
                            </span>
                            <span
                              className={cn(
                                "block font-mono text-[11px]",
                                selected
                                  ? "text-white/85"
                                  : visual.unselectedHint
                              )}
                            >
                              {option.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label={`Kondisi fisik ${asset.name}`}
                    className="mt-3 grid grid-cols-2 gap-2"
                  >
                    {PHYSICAL_CONDITION_OPTIONS.map((option) => {
                      const selected =
                        current.physicalCondition === option.value;
                      const visual = PHYSICAL_VISUALS[option.value];
                      const StatusIcon = visual.Icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() =>
                            onChangeDraft(asset.id, {
                              ...current,
                              physicalCondition: option.value,
                            })
                          }
                          className={cn(
                            "flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors",
                            selected
                              ? visual.selectedCard
                              : visual.unselectedCard
                          )}
                        >
                          <StatusIcon
                            className={cn(
                              "h-5 w-5 shrink-0",
                              selected ? "text-white" : visual.unselectedIcon
                            )}
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold">
                              {option.label}
                            </span>
                            <span
                              className={cn(
                                "block font-mono text-[11px]",
                                selected
                                  ? "text-white/85"
                                  : visual.unselectedHint
                              )}
                            >
                              {option.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3">
                  <input
                    type="text"
                    value={current.notes}
                    onChange={(e) =>
                      onChangeDraft(asset.id, {
                        ...current,
                        notes: e.target.value,
                      })
                    }
                    placeholder={
                      needsBattery
                        ? "Catatan opsional (mis. bawa 2 baterai cadangan)"
                        : "Catatan opsional (mis. resleting aman, strap lengkap)"
                    }
                    aria-label={`Catatan untuk ${asset.name}`}
                    className="min-h-11 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-secondary/70"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <footer className="flex flex-col-reverse gap-2.5 border-t border-border-subtle px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-50"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={!allChecked || isSubmitting}
            onClick={onConfirm}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isSubmitting ? "Menyimpan..." : confirmLabel}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
}

/**
 * Builds API-ready `assetItems` array from condition drafts.
 * Non-battery items omit `batteryCondition` and `batteryDescription`.
 */
export function buildApiAssetItemsFromDrafts(
  selectedAssets: Asset[],
  drafts: Record<string, ConditionDraft>
): ApiAssetItemPayload[] {
  return selectedAssets.flatMap((asset): ApiAssetItemPayload[] => {
    const draft = drafts[asset.id];
    if (!draft) return [];

    if (assetHasBattery(asset)) {
      if (!draft.batteryStatus) return [];
      const option = BATTERY_STATUS_OPTIONS.find(
        (opt) => opt.value === draft.batteryStatus
      );
      const description =
        draft.notes.trim() || option?.hint || "Sudah dicek";
      return [
        {
          assetId: asset.id,
          batteryCondition: option?.apiCondition ?? "Baik",
          batteryDescription: description,
        },
      ];
    }

    if (!draft.physicalCondition) return [];
    return [{ assetId: asset.id }];
  });
}

/**
 * Builds API-ready `returnedAssets` array for `POST /api/v1/borrowings/:number/return`.
 * Non-battery items explicitly send `null` for `batteryCondition` and `batteryDescription`.
 */
export function buildReturnedAssetsFromDrafts(
  selectedAssets: Asset[],
  drafts: Record<string, ConditionDraft>
): ReturnedAssetInput[] {
  return selectedAssets.flatMap((asset): ReturnedAssetInput[] => {
    const draft = drafts[asset.id];
    if (!draft) return [];

    if (assetHasBattery(asset)) {
      if (!draft.batteryStatus) return [];
      const option = BATTERY_STATUS_OPTIONS.find(
        (opt) => opt.value === draft.batteryStatus
      );
      const description =
        draft.notes.trim() || option?.hint || "Sudah dicek saat return";
      return [
        {
          assetId: asset.id,
          batteryCondition: option?.apiCondition ?? "Baik",
          batteryDescription: description,
        },
      ];
    }

    if (!draft.physicalCondition) return [];
    return [
      {
        assetId: asset.id,
        batteryCondition: null,
        batteryDescription: null,
      },
    ];
  });
}
