"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Check,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  X,
} from "lucide-react";
import { createBorrowingAction } from "@/app/actions/borrowing";
import { StatusBadge } from "@/components/admin/status-badge";
import { NameCombobox } from "@/components/name-combobox";
import { SignaturePad } from "@/components/signature-pad";
import type { Asset } from "@/lib/schemas/asset";
import { assetHasBattery } from "@/lib/schemas/asset";
import {
  BATTERY_STATUS_OPTIONS,
  formatDateTimeDisplay,
  formatDateTimeForApi,
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
  type BorrowingRecord,
} from "@/lib/schemas/borrowing";
import type { Employee } from "@/lib/schemas/employee";
import { compressImageFile } from "@/lib/utils/compress-image";

interface AdminTransactionFormProps {
  assets: Asset[];
  existingBorrowing?: BorrowingRecord;
  returnDocumentUrl?: string | null;
  borrowedByMap?: Record<string, { borrowerName: string; returnDate: string }>;
}

function toInputDateTime(val?: string): string {
  if (!val) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
  const m = val.match(/^(\d{4}-\d{2}-\d{2}),?\s+(\d{2}:\d{2})/);
  if (m) return `${m[1]}T${m[2]}`;
  return val.slice(0, 16);
}

/**
 * Create/Inspect/Edit Transaction form matching Fix - Transaksi CREATE/EDIT (Design 1).
 */
export function AdminTransactionForm({
  assets,
  existingBorrowing,
  returnDocumentUrl,
  borrowedByMap = {},
}: AdminTransactionFormProps) {
  const router = useRouter();
  const isEditMode = Boolean(existingBorrowing);

  const [borrowerName, setBorrowerName] = useState(
    existingBorrowing?.borrowerName ?? ""
  );
  const [borrowerEmail, setBorrowerEmail] = useState("");
  const [branch, setBranch] = useState(existingBorrowing?.branch ?? "");
  const [department, setDepartment] = useState(
    existingBorrowing?.department ?? ""
  );
  const [contentName, setContentName] = useState(
    existingBorrowing?.contentName ?? ""
  );
  const [destination, setDestination] = useState(
    existingBorrowing?.destination ?? ""
  );
  const [borrowingDate, setBorrowingDate] = useState(
    toInputDateTime(existingBorrowing?.borrowingDate)
  );
  const [returnDate, setReturnDate] = useState(
    toInputDateTime(existingBorrowing?.returnDate)
  );

  const availableAssets = assets.filter(
    (a) => a.isActive !== false && !borrowedByMap[a.id]
  );

  const [batteryConditions, setBatteryConditions] = useState<
    Record<string, string>
  >(() => {
    const init: Record<string, string> = {};
    for (const a of assets) {
      const matched = existingBorrowing?.assetItems.find(
        (i) => i.assetId === a.id
      );
      init[a.id] =
        matched?.batteryCondition ??
        (assetHasBattery(a) ? "Baik" : "Tanpa Baterai");
    }
    return init;
  });

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(
    existingBorrowing?.borrowingProofUrl ?? null
  );
  const [proofName, setProofName] = useState<string>(
    existingBorrowing?.borrowingProofUrl ? "bukti-peminjaman.jpg" : ""
  );
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const badgeStatus = existingBorrowing
    ? isBorrowingCompleted(existingBorrowing)
      ? "Selesai"
      : isBorrowingPartiallyReturned(existingBorrowing)
        ? "Sebagian"
        : "Dipinjam"
    : "Dipinjam";

  function handleSelectEmployee(emp: Employee) {
    setBorrowerName(emp.name);
    setBorrowerEmail(emp.email ?? "");
    setBranch(emp.branch);
    setDepartment(emp.department);
  }

  async function handleProofChange(file: File | null) {
    if (!file) return;
    setErrorMsg(null);
    const compressed = await compressImageFile(file);
    setProofFile(compressed);
    setProofName(compressed.name);
    setProofPreviewUrl(URL.createObjectURL(compressed));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isEditMode) {
      router.push("/admin/transaksi");
      return;
    }

    setErrorMsg(null);
    if (!borrowerName.trim() || !branch.trim() || !department.trim()) {
      setErrorMsg("Pilih nama peminjam dari daftar HRIS terlebih dahulu.");
      return;
    }
    if (!proofFile) {
      setErrorMsg("Foto bukti peminjaman (PAP) wajib diunggah.");
      return;
    }
    if (!signatureFile) {
      setErrorMsg("Tanda tangan peminjam wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("borrowerName", borrowerName.trim());
      if (borrowerEmail.trim()) {
        fd.append("borrowerEmail", borrowerEmail.trim());
      }
      fd.append("branch", branch.trim());
      fd.append("department", department.trim());
      fd.append("contentName", contentName.trim());
      fd.append("destination", destination.trim());
      fd.append("borrowingDate", formatDateTimeForApi(borrowingDate));
      fd.append("returnDate", formatDateTimeForApi(returnDate));

      if (availableAssets.length === 0) {
        setErrorMsg("Tidak ada barang yang tersedia untuk dipinjam saat ini.");
        return;
      }

      const itemsPayload = availableAssets.map((a) => ({
        assetId: a.id,
        batteryCondition: assetHasBattery(a)
          ? batteryConditions[a.id] ?? "Baik"
          : "Tanpa Baterai",
      }));
      fd.append("assetItems", JSON.stringify(itemsPayload));
      fd.append("borrowingProofPicture", proofFile);
      fd.append("borrowerSignature", signatureFile);

      const res = await createBorrowingAction(fd);
      if (!res.success) {
        setErrorMsg(res.error);
        return;
      }

      router.push("/admin/transaksi");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan transaksi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header */}
      <div className="space-y-1.5">
        <Link
          href="/admin/transaksi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Daftar Transaksi</span>
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {isEditMode
                ? "Detail & Kelola Transaksi Peminjaman"
                : "Buat Transaksi Peminjaman Baru"}
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Data peminjam tersinkron otomatis dari HRIS. Peminjaman wajib
              mencakup 1 kit lengkap.
            </p>
          </div>
          {existingBorrowing && (
            <StatusBadge status={badgeStatus} />
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMsg}
        </div>
      )}

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Form Card */}
        <div className="space-y-4 rounded-xl border border-border-subtle bg-surface p-5 xl:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Nama Peminjam (HRIS) <span className="text-danger">*</span>
              </label>
              {isEditMode ? (
                <input
                  type="text"
                  readOnly
                  value={borrowerName}
                  className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink-secondary"
                />
              ) : (
                <NameCombobox
                  value={borrowerName}
                  onChangeValue={setBorrowerName}
                  onSelectEmployee={handleSelectEmployee}
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Email Kantor (Otomatis HRIS)
              </label>
              <input
                type="email"
                readOnly
                value={borrowerEmail || "Otomatis terisi dari HRIS"}
                className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink-secondary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Cabang / Departemen
              </label>
              <input
                type="text"
                readOnly
                value={
                  branch && department
                    ? `${branch} — ${department}`
                    : "Otomatis terisi dari HRIS"
                }
                className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink-secondary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Status Transaksi
              </label>
              <input
                type="text"
                readOnly
                value={badgeStatus}
                className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Nama Kegiatan / Konten <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                readOnly={isEditMode}
                value={contentName}
                onChange={(e) => setContentName(e.target.value)}
                placeholder="Contoh: Syuting Iklan Produk"
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none read-only:bg-canvas read-only:text-ink-secondary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Tujuan / Lokasi <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                readOnly={isEditMode}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Contoh: Bandung / SCBD Jakarta"
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none read-only:bg-canvas read-only:text-ink-secondary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Tanggal &amp; Jam Pinjam <span className="text-danger">*</span>
              </label>
              <input
                type="datetime-local"
                required
                readOnly={isEditMode}
                value={borrowingDate}
                onChange={(e) => setBorrowingDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs tabular-nums text-ink focus:border-accent focus:outline-none read-only:bg-canvas read-only:text-ink-secondary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Jadwal Kembali <span className="text-danger">*</span>
              </label>
              <input
                type="datetime-local"
                required
                readOnly={isEditMode}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs tabular-nums text-ink focus:border-accent focus:outline-none read-only:bg-canvas read-only:text-ink-secondary"
              />
            </div>
          </div>

          {/* Checklist 1 Kit */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-ink">
                Checklist Barang (Wajib 1 Kit Lengkap)
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {isEditMode
                  ? `${existingBorrowing?.assetItems.length ?? 0} Item`
                  : `${availableAssets.length} / ${assets.length} Item Tersedia`}
              </span>
            </div>

            <div className="space-y-2">
              {(isEditMode
                ? existingBorrowing?.assetItems ?? []
                : assets.map((a) => ({
                    assetId: a.id,
                    name: a.name,
                    owner: a.owner ?? "Cretivox",
                    hasBattery: assetHasBattery(a),
                    batteryCondition: batteryConditions[a.id] ?? "Baik",
                    isInactive: a.isActive === false,
                    borrowedBy: borrowedByMap[a.id] ?? null,
                  }))
              ).map((item) => {
                const usesBattery =
                  "hasBattery" in item ? Boolean(item.hasBattery) : true;
                const isInactive =
                  "isInactive" in item ? Boolean(item.isInactive) : false;
                const borrowedBy =
                  "borrowedBy" in item ? item.borrowedBy : null;
                const isUnavailable = !isEditMode && (isInactive || Boolean(borrowedBy));

                return (
                  <div
                    key={item.assetId}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5 ${
                      isUnavailable
                        ? "border-border-subtle bg-surface-muted/70 opacity-75"
                        : "border-border-subtle bg-canvas"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isUnavailable ? (
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded bg-slate-300 text-slate-600">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded bg-accent text-white">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-ink">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-ink-secondary">
                            • {item.owner || "Cretivox"}
                          </span>
                        </div>
                        {isUnavailable && (
                          <p className="text-[11px] font-medium text-amber-700">
                            {borrowedBy
                              ? `Sedang dipinjam oleh ${borrowedBy.borrowerName}`
                              : "Sedang maintenance (Nonaktif)"}
                          </p>
                        )}
                      </div>
                    </div>

                    {isUnavailable ? (
                      <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-secondary">
                        {borrowedBy ? "Dipinjam" : "Maintenance"}
                      </span>
                    ) : usesBattery ? (
                      <select
                        disabled={isEditMode}
                        value={
                          isEditMode
                            ? item.batteryCondition ?? "Baik"
                            : batteryConditions[item.assetId] ?? "Baik"
                        }
                        onChange={(e) =>
                          setBatteryConditions((prev) => ({
                            ...prev,
                            [item.assetId]: e.target.value,
                          }))
                        }
                        className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-ink disabled:bg-surface-muted"
                      >
                        {BATTERY_STATUS_OPTIONS.filter(
                          (o) => o.value !== "no_battery"
                        ).map((opt) => (
                          <option key={opt.value} value={opt.apiCondition}>
                            {opt.label} ({opt.hint})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                        Non-Baterai
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bukti PAP & Signature */}
          {!isEditMode && (
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              {proofPreviewUrl ? (
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      Foto Bukti Peminjaman (PAP)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setProofFile(null);
                        setProofName("");
                        setProofPreviewUrl(null);
                      }}
                      aria-label="Hapus foto bukti"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="relative h-36 w-full overflow-hidden rounded-lg border border-border-subtle bg-surface">
                    <Image
                      src={proofPreviewUrl}
                      alt="Preview Foto Bukti Peminjaman"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-ink-secondary">
                      {proofName}
                    </span>
                    <label className="shrink-0 cursor-pointer font-semibold text-accent hover:underline">
                      Ganti Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleProofChange(e.target.files?.[0] ?? null)
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-canvas p-5 text-center transition-colors hover:border-accent">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-ink">
                      Foto Bukti Peminjaman (PAP)
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-secondary">
                      Klik untuk unggah foto bukti kit
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleProofChange(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </label>
              )}

              <div className="rounded-xl border border-border-subtle bg-canvas p-3">
                <p className="mb-2 text-xs font-semibold text-ink">
                  Tanda Tangan Peminjam (TTD)
                </p>
                <SignaturePad onChangeFile={setSignatureFile} />
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Link
              href="/admin/transaksi"
              className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
            >
              {isEditMode ? "Kembali" : "Batal"}
            </Link>
            {!isEditMode && (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>Simpan Transaksi</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Summary & Docs Panel */}
        <aside className="space-y-4 xl:col-span-4">
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-bold text-ink">
              Ringkasan &amp; Dokumen Surat
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">No. Surat</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {existingBorrowing?.borrowingNumber ?? "Otomatis dibuat"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">Peminjam</dt>
                <dd className="font-semibold text-ink">
                  {borrowerName || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">Jadwal Pinjam</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {formatDateTimeDisplay(formatDateTimeForApi(borrowingDate))}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-secondary">Jadwal Kembali</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {formatDateTimeDisplay(formatDateTimeForApi(returnDate))}
                </dd>
              </div>
            </dl>

            {existingBorrowing && (() => {
              const borrowingPdfUrl = existingBorrowing.document?.fileUrl;
              const isCompleted = isBorrowingCompleted(existingBorrowing);
              return (
                <div className="space-y-2 pt-2">
                  {borrowingPdfUrl ? (
                    <a
                      href={borrowingPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Surat Peminjaman (PDF)</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={`/surat/${encodeURIComponent(
                        existingBorrowing.borrowingNumber
                      )}`}
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Lihat Surat Peminjaman</span>
                    </Link>
                  )}

                  {returnDocumentUrl ? (
                    <a
                      href={returnDocumentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-yellow-500"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Surat Pengembalian (PDF)</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                    </a>
                  ) : !isCompleted ? (
                    <Link
                      href={`/admin/transaksi/${encodeURIComponent(
                        existingBorrowing.borrowingNumber
                      )}/return`}
                      prefetch={false}
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
                    >
                      <RotateCcw className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                      <span>Proses Pengembalian (Return)</span>
                    </Link>
                  ) : (
                    <Link
                      href={`/surat/${encodeURIComponent(
                        existingBorrowing.borrowingNumber
                      )}`}
                      className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-yellow-500"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Lihat Surat Pengembalian</span>
                    </Link>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="space-y-1.5 rounded-xl border border-blue-200 bg-accent-soft p-4">
            <h3 className="text-xs font-bold text-blue-900">
              Aturan Peminjaman &amp; Pengembalian
            </h3>
            <p className="text-xs leading-relaxed text-blue-950/90">
              Setiap transaksi wajib membawa 1 kit lengkap. Sebelum
              dikembalikan, seluruh perangkat berbaterai wajib sudah di-charge
              penuh 100% dan disertai foto bukti PAP serta tanda tangan.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
