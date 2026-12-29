"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
} from "lucide-react";
import { submitReturnAction } from "@/app/actions/borrowing";
import { AssetChecklist } from "@/components/asset-checklist";
import {
  BatteryCheckModal,
  buildReturnedAssetsFromDrafts,
  type ConditionDraft,
} from "@/components/battery-check-modal";
import { SignaturePad } from "@/components/signature-pad";
import type { Asset } from "@/lib/schemas/asset";
import {
  isBorrowingCompleted,
  type BorrowingRecord,
} from "@/lib/schemas/borrowing";
import { cn } from "@/lib/utils";
import { compressImageFile } from "@/lib/utils/compress-image";

interface ReturnDetailFormProps {
  borrowing: BorrowingRecord;
  redirectOnSuccess?: string;
}

const BATTERY_REMINDER_TEXT =
  "Perhatian: Pastikan semua baterai sudah di-charge penuh (100%) sebelum barang dikembalikan.";

/**
 * Return flow aligned with the Visit form and `POST /return` (multipart/form-data):
 * - Same visual AssetChecklist (initially unchecked)
 * - Prominent red battery charging reminder
 * - Borrower signature & compressed return proof photo
 * - Same BatteryCheckModal before final Return submission
 */
export function ReturnDetailForm({
  borrowing,
  redirectOnSuccess,
}: ReturnDetailFormProps) {
  const router = useRouter();
  const detailHref =
    redirectOnSuccess ?? `/surat/${encodeURIComponent(borrowing.borrowingNumber)}`;
  const isAlreadyReturned = isBorrowingCompleted(borrowing);

  const alreadyReturnedItems = useMemo(
    () => borrowing.assetItems.filter((item) => item.isReturned),
    [borrowing.assetItems]
  );

  const unreturnedItems = useMemo(
    () => borrowing.assetItems.filter((item) => !item.isReturned),
    [borrowing.assetItems]
  );

  const checklistAssets = useMemo<Asset[]>(
    () =>
      unreturnedItems.map((item) => {
        const borrowedNote = item.hasBattery
          ? `Dipinjam: ${item.batteryCondition || "-"}${
              item.batteryDescription ? ` (${item.batteryDescription})` : ""
            }`
          : "Non-Baterai";

        return {
          id: item.assetId,
          name: item.name,
          pictureUrl: item.pictureUrl ?? null,
          owner: item.owner ?? null,
          description: borrowedNote,
          isActive: true,
          hasBattery: item.hasBattery,
        };
      }),
    [unreturnedItems]
  );

  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [conditionDrafts, setConditionDrafts] = useState<
    Record<string, ConditionDraft>
  >({});

  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedAssets = useMemo(
    () => checklistAssets.filter((a) => selectedAssetIds.includes(a.id)),
    [checklistAssets, selectedAssetIds]
  );

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  function handleToggleAsset(assetId: string) {
    if (isAlreadyReturned) return;
    setSelectedAssetIds((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId]
    );
    setChecklistError(null);
  }

  async function handleProofChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const rawFile = event.target.files?.[0] ?? null;
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    if (!rawFile) {
      setProofFile(null);
      setProofPreviewUrl(null);
      return;
    }

    const compressed = await compressImageFile(rawFile);
    setProofFile(compressed);
    setProofPreviewUrl(URL.createObjectURL(compressed));
    setProofError(null);
  }

  function clearProofFile() {
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    setProofFile(null);
    setProofPreviewUrl(null);
  }

  function handleOpenModal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    let hasError = false;
    if (selectedAssets.length === 0) {
      setChecklistError(
        "Centang minimal 1 barang yang akan dikembalikan terlebih dahulu."
      );
      hasError = true;
    }
    if (!signatureFile) {
      setSignatureError("Tanda tangan peminjam wajib diisi.");
      hasError = true;
    }
    if (!proofFile) {
      setProofError("Foto bukti pengembalian wajib diunggah.");
      hasError = true;
    }

    if (hasError) return;

    setChecklistError(null);
    setSignatureError(null);
    setProofError(null);
    setIsModalOpen(true);
  }

  async function handleConfirmReturn() {
    if (!signatureFile || !proofFile) return;
    setSubmitError(null);

    const returnedAssets = buildReturnedAssetsFromDrafts(
      selectedAssets,
      conditionDrafts
    );

    if (returnedAssets.length === 0) {
      setIsModalOpen(false);
      setSubmitError("Lengkapi kondisi barang terlebih dahulu.");
      return;
    }

    const formData = new FormData();
    formData.append("borrowingNumber", borrowing.borrowingNumber);
    formData.append("returnedAssets", JSON.stringify(returnedAssets));
    formData.append("borrowerSignature", signatureFile);
    formData.append("returnProofPicture", proofFile);

    setIsSubmitting(true);
    const res = await submitReturnAction(formData);
    setIsSubmitting(false);

    if (!res.success) {
      setIsModalOpen(false);
      setSubmitError(res.error);
      return;
    }

    setIsModalOpen(false);
    router.push(detailHref);
    router.refresh();
  }

  if (isAlreadyReturned) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3.5 rounded-lg border border-emerald-700/30 bg-emerald-50/70 p-4 text-emerald-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold">Pengembalian Selesai</p>
              <p className="mt-0.5 text-xs leading-relaxed text-emerald-900">
                Seluruh perlengkapan sudah dikembalikan dan tercatat.
              </p>
            </div>
          </div>

          <Link
            href={detailHref}
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 sm:w-auto"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Lihat Detail Pinjaman</span>
          </Link>
        </div>

        <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
          {borrowing.assetItems.map((item) => (
            <li
              key={item.assetId}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="font-semibold text-ink">{item.name}</p>
                {item.hasBattery ? (
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Saat dikembalikan:{" "}
                    <span className="font-medium text-ink">
                      {item.returnBatteryCondition || "-"}
                    </span>
                    {item.returnBatteryDescription
                      ? ` (${item.returnBatteryDescription})`
                      : ""}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Non-Baterai
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded-md bg-emerald-700/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                Dikembalikan
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleOpenModal} noValidate className="space-y-6">
        {alreadyReturnedItems.length > 0 && (
          <div className="space-y-3 rounded-lg border border-warning/35 bg-amber-50/70 p-4 text-amber-950">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  Pengembalian Sebagian ({alreadyReturnedItems.length}/
                  {borrowing.assetItems.length} barang sudah kembali)
                </p>
                <p className="mt-0.5 text-xs text-amber-900">
                  Masih ada {unreturnedItems.length} barang yang belum
                  dikembalikan. Centang sisa barang di bawah untuk menyelesaikan
                  pengembalian.
                </p>
              </div>
              <Link
                href={`/surat/${encodeURIComponent(borrowing.borrowingNumber)}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-700/30 bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lihat Surat</span>
              </Link>
            </div>

            <ul className="space-y-1.5 border-t border-warning/20 pt-2.5">
              {alreadyReturnedItems.map((item) => (
                <li
                  key={item.assetId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface/80 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink">{item.name}</span>
                    {item.hasBattery && (
                      <span className="ml-2 text-ink-secondary">
                        ({item.returnBatteryCondition || "-"}
                        {item.returnBatteryDescription
                          ? `, ${item.returnBatteryDescription}`
                          : ""}
                        )
                      </span>
                    )}
                  </div>
                  <span className="rounded bg-emerald-700/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                    Dikembalikan
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm font-medium text-danger"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <span>{BATTERY_REMINDER_TEXT}</span>
        </div>

        <AssetChecklist
          assets={checklistAssets}
          selectedIds={selectedAssetIds}
          onToggleAsset={handleToggleAsset}
          onSelectAll={(ids) => {
            setSelectedAssetIds((prev) => Array.from(new Set([...prev, ...ids])));
            setChecklistError(null);
          }}
          onClearAll={() => {
            setSelectedAssetIds([]);
            setChecklistError(null);
          }}
          subtitle="Pilih barang yang sudah di-charge 100%."
          validationError={checklistError ?? undefined}
        />

        <hr className="border-border-subtle" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <SignaturePad
            onChangeFile={(file) => {
              setSignatureFile(file);
              setSignatureError(null);
            }}
            error={signatureError ?? undefined}
          />

          <div>
            <div className="flex min-h-9 items-center justify-between gap-2">
              <span className="block text-sm font-semibold text-ink">
                Foto Bukti Pengembalian <span className="text-danger">*</span>
              </span>
            </div>

            {proofPreviewUrl ? (
              <div className="relative mt-2 overflow-hidden rounded-lg border border-border-subtle bg-surface-muted/40">
                <Image
                  src={proofPreviewUrl}
                  alt="Pratinjau foto bukti pengembalian"
                  width={480}
                  height={320}
                  unoptimized
                  className="h-40 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearProofFile}
                  aria-label="Hapus foto bukti pengembalian"
                  className="absolute top-2 right-2 inline-flex min-h-9 items-center gap-1 rounded-md border border-border-subtle bg-surface/95 px-2.5 py-1 text-xs font-semibold text-danger shadow-sm hover:bg-surface"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ganti</span>
                </button>
              </div>
            ) : (
              <label
                className={cn(
                  "mt-2 flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-surface-muted/30 px-4 text-center transition-colors hover:bg-surface-muted/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2",
                  proofError ? "border-danger" : "border-border-strong"
                )}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProofChange}
                  className="sr-only"
                />
                <Camera
                  className="h-6 w-6 text-ink-secondary"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-ink">
                  Pilih atau ambil foto barang
                </span>
                <span className="text-[11px] text-ink-secondary">
                  JPG, PNG, atau WEBP
                </span>
              </label>
            )}

            {proofError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{proofError}</span>
              </p>
            )}
          </div>
        </div>

        {submitError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-danger bg-danger/5 p-3.5 text-sm text-danger">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-border-subtle pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Memproses..." : "Return"}</span>
          </button>
        </div>
      </form>

      <BatteryCheckModal
        isOpen={isModalOpen}
        assets={selectedAssets}
        drafts={conditionDrafts}
        onChangeDraft={(assetId, next) =>
          setConditionDrafts((prev) => ({ ...prev, [assetId]: next }))
        }
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmReturn}
        isSubmitting={isSubmitting}
        mode="return"
        warningBanner={BATTERY_REMINDER_TEXT}
      />
    </>
  );
}
