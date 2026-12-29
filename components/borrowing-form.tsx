"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, Camera, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { createBorrowingAction } from "@/app/actions/borrowing";
import {
  AssetChecklist,
  type BorrowedAssetInfo,
} from "@/components/asset-checklist";
import {
  BatteryCheckModal,
  buildApiAssetItemsFromDrafts,
  type ConditionDraft,
} from "@/components/battery-check-modal";
import { FullKitRequiredModal } from "@/components/full-kit-required-modal";
import { NameCombobox } from "@/components/name-combobox";
import { SignaturePad } from "@/components/signature-pad";
import type { Asset } from "@/lib/schemas/asset";
import {
  CreateBorrowingPayloadSchema,
  formatDateTimeForApi,
} from "@/lib/schemas/borrowing";
import type { Employee } from "@/lib/schemas/employee";
import { cn } from "@/lib/utils";
import { compressImageFile } from "@/lib/utils/compress-image";

interface BorrowingFormProps {
  assets: Asset[];
  assetsError?: string;
  initialEmployees?: Employee[];
  employeesError?: string;
  borrowedByMap?: Record<string, BorrowedAssetInfo>;
}

type FieldErrors = Partial<
  Record<
    | "borrowerName"
    | "branch"
    | "department"
    | "borrowingDate"
    | "returnDate"
    | "contentName"
    | "destination"
    | "assetItems"
    | "borrowerSignature"
    | "borrowingProofPicture",
    string
  >
>;

function getNowDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function normalizeDraftDateTime(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 16);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T09:00`;
  }
  return getNowDateTimeLocal();
}

const DRAFT_STORAGE_KEY = "kit-digital:pinjam-draft:v1";

interface BorrowingFormDraft {
  borrowerName: string;
  borrowerEmail: string;
  employeeId: string;
  branch: string;
  department: string;
  borrowingDate: string;
  returnDate: string;
  contentName: string;
  destination: string;
  selectedAssetIds: string[];
  batteryDrafts: Record<string, ConditionDraft>;
}

/**
 * Main borrowing form integrating HRIS employee lookup, Kit Digital assets,
 * proof photo, digital signature, and pre-submit battery/condition verification.
 */
export function BorrowingForm({
  assets,
  assetsError,
  initialEmployees = [],
  employeesError,
  borrowedByMap = {},
}: BorrowingFormProps) {
  const router = useRouter();

  const [borrowerName, setBorrowerName] = useState("");
  const [borrowerEmail, setBorrowerEmail] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [branch, setBranch] = useState("");
  const [department, setDepartment] = useState("");
  const [borrowingDate, setBorrowingDate] = useState(getNowDateTimeLocal);
  const [returnDate, setReturnDate] = useState(getNowDateTimeLocal);
  const [contentName, setContentName] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [batteryDrafts, setBatteryDrafts] = useState<
    Record<string, ConditionDraft>
  >({});

  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);

  const [isFullKitModalOpen, setIsFullKitModalOpen] = useState(false);
  const [isBatteryModalOpen, setIsBatteryModalOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasHydratedDraft, setHasHydratedDraft] = useState(false);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);

  const availableAssets = assets.filter((a) => !borrowedByMap[a.id]);
  const selectedAssets = assets.filter((a) => selectedAssetIds.includes(a.id));
  const missingAvailableAssets = availableAssets.filter(
    (a) => !selectedAssetIds.includes(a.id)
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<BorrowingFormDraft>;
          const hasContent = Boolean(
            parsed.borrowerName?.trim() ||
              parsed.contentName?.trim() ||
              parsed.destination?.trim() ||
              (parsed.selectedAssetIds && parsed.selectedAssetIds.length > 0)
          );

          if (hasContent) {
            if (typeof parsed.borrowerName === "string") {
              setBorrowerName(parsed.borrowerName);
            }
            if (typeof parsed.borrowerEmail === "string") {
              setBorrowerEmail(parsed.borrowerEmail);
            } else if (typeof parsed.borrowerName === "string") {
              const matched = initialEmployees.find(
                (emp) =>
                  (parsed.employeeId &&
                    (emp.employeeId === parsed.employeeId ||
                      emp.id === parsed.employeeId)) ||
                  emp.name.toLowerCase() ===
                    parsed.borrowerName!.trim().toLowerCase()
              );
              if (matched?.email) {
                setBorrowerEmail(matched.email);
              }
            }
            if (typeof parsed.employeeId === "string") {
              setEmployeeId(parsed.employeeId);
            }
            if (typeof parsed.branch === "string") {
              setBranch(parsed.branch);
            }
            if (typeof parsed.department === "string") {
              setDepartment(parsed.department);
            }
            if (typeof parsed.borrowingDate === "string") {
              setBorrowingDate(normalizeDraftDateTime(parsed.borrowingDate));
            }
            if (typeof parsed.returnDate === "string") {
              setReturnDate(normalizeDraftDateTime(parsed.returnDate));
            }
            if (typeof parsed.contentName === "string") {
              setContentName(parsed.contentName);
            }
            if (typeof parsed.destination === "string") {
              setDestination(parsed.destination);
            }
            if (Array.isArray(parsed.selectedAssetIds)) {
              const validIds = new Set(assets.map((a) => a.id));
              setSelectedAssetIds(
                parsed.selectedAssetIds.filter(
                  (itemId): itemId is string =>
                    typeof itemId === "string" &&
                    validIds.has(itemId) &&
                    !borrowedByMap[itemId]
                )
              );
            }
            if (
              parsed.batteryDrafts &&
              typeof parsed.batteryDrafts === "object"
            ) {
              setBatteryDrafts(parsed.batteryDrafts);
            }
            setRestoredFromDraft(true);
          }
        }
      } catch {
        // Ignore storage errors (private mode / corrupted draft).
      } finally {
        setHasHydratedDraft(true);
      }
    });

    return () => cancelAnimationFrame(id);
  }, [assets, initialEmployees, borrowedByMap]);

  useEffect(() => {
    if (!hasHydratedDraft) return;

    const draft: BorrowingFormDraft = {
      borrowerName,
      borrowerEmail,
      employeeId,
      branch,
      department,
      borrowingDate,
      returnDate,
      contentName,
      destination,
      selectedAssetIds,
      batteryDrafts,
    };

    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors.
    }
  }, [
    hasHydratedDraft,
    borrowerName,
    borrowerEmail,
    employeeId,
    branch,
    department,
    borrowingDate,
    returnDate,
    contentName,
    destination,
    selectedAssetIds,
    batteryDrafts,
  ]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  function handleSelectEmployee(emp: Employee) {
    setBorrowerName(emp.name);
    setBorrowerEmail(emp.email);
    setEmployeeId(emp.employeeId || emp.id);
    setBranch(emp.branch);
    setDepartment(emp.department);
    setFieldErrors((prev) => ({
      ...prev,
      borrowerName: undefined,
      branch: undefined,
      department: undefined,
    }));
  }

  function handleToggleAsset(assetId: string) {
    if (borrowedByMap[assetId]) return;
    setSelectedAssetIds((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId]
    );
    setFieldErrors((prev) => ({ ...prev, assetItems: undefined }));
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
    setFieldErrors((prev) => ({ ...prev, borrowingProofPicture: undefined }));
  }

  function clearProofFile() {
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    setProofFile(null);
    setProofPreviewUrl(null);
  }

  function handleResetDraft() {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setBorrowerName("");
    setBorrowerEmail("");
    setEmployeeId("");
    setBranch("");
    setDepartment("");
    setBorrowingDate(getNowDateTimeLocal());
    setReturnDate(getNowDateTimeLocal());
    setContentName("");
    setDestination("");
    setSelectedAssetIds([]);
    setBatteryDrafts({});
    setFieldErrors({});
    setSubmitError(null);
    setRestoredFromDraft(false);
  }

  function handlePreSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: FieldErrors = {};
    if (borrowerName.trim().length < 2) {
      nextErrors.borrowerName =
        "Nama peminjam wajib diisi (minimal 2 karakter).";
    }
    if (!branch.trim()) {
      nextErrors.branch = "Pilih nama dari daftar agar Branch terisi otomatis.";
    }
    if (!department.trim()) {
      nextErrors.department =
        "Pilih nama dari daftar agar Department terisi otomatis.";
    }
    const dateTimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
    if (!dateTimeRegex.test(borrowingDate)) {
      nextErrors.borrowingDate = "Tanggal & waktu pinjam tidak valid.";
    }
    if (!dateTimeRegex.test(returnDate)) {
      nextErrors.returnDate = "Tanggal & waktu kembali tidak valid.";
    } else if (returnDate < borrowingDate) {
      nextErrors.returnDate =
        "Tanggal & waktu kembali tidak boleh sebelum waktu pinjam.";
    }
    if (contentName.trim().length < 2) {
      nextErrors.contentName = "Nama konten / keperluan wajib diisi.";
    }
    if (destination.trim().length < 2) {
      nextErrors.destination = "Tujuan / lokasi wajib diisi.";
    }
    if (selectedAssets.length === 0) {
      nextErrors.assetItems = "Pilih minimal 1 barang dari checklist.";
    }
    if (!signatureFile) {
      nextErrors.borrowerSignature = "Tanda tangan peminjam wajib diisi.";
    }
    if (!proofFile) {
      nextErrors.borrowingProofPicture =
        "Foto bukti peminjaman wajib diunggah.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    if (availableAssets.length > 0 && missingAvailableAssets.length > 0) {
      setIsFullKitModalOpen(true);
      return;
    }
    setIsBatteryModalOpen(true);
  }

  function handleSelectAllKitAndContinue() {
    setSelectedAssetIds(availableAssets.map((a) => a.id));
    setFieldErrors((prev) => ({ ...prev, assetItems: undefined }));
    setIsFullKitModalOpen(false);
    setIsBatteryModalOpen(true);
  }

  async function handleConfirmSubmit() {
    if (!signatureFile || !proofFile) return;
    setSubmitError(null);

    const assetItems = buildApiAssetItemsFromDrafts(
      selectedAssets,
      batteryDrafts
    );
    const formattedBorrowingDate = formatDateTimeForApi(borrowingDate);
    const formattedReturnDate = formatDateTimeForApi(returnDate);

    const validation = CreateBorrowingPayloadSchema.safeParse({
      borrowerName,
      branch,
      department,
      borrowingDate: formattedBorrowingDate,
      returnDate: formattedReturnDate,
      contentName,
      destination,
      assetItems,
    });

    if (!validation.success) {
      setIsBatteryModalOpen(false);
      setSubmitError(
        validation.error.issues[0]?.message ?? "Data formulir belum valid."
      );
      return;
    }

    const resolvedEmail =
      borrowerEmail.trim() ||
      initialEmployees
        .find(
          (emp) =>
            (employeeId &&
              (emp.employeeId === employeeId || emp.id === employeeId)) ||
            emp.name.toLowerCase() === borrowerName.trim().toLowerCase()
        )
        ?.email.trim() ||
      "";

    if (!resolvedEmail) {
      setIsBatteryModalOpen(false);
      setSubmitError(
        "Email peminjam tidak ditemukan. Silakan ketik dan pilih ulang nama dari daftar."
      );
      return;
    }

    const formData = new FormData();
    formData.append("borrowerName", validation.data.borrowerName);
    formData.append("borrowerEmail", resolvedEmail);
    formData.append("branch", validation.data.branch);
    formData.append("department", validation.data.department);
    formData.append("borrowingDate", validation.data.borrowingDate);
    formData.append("returnDate", validation.data.returnDate);
    formData.append("contentName", validation.data.contentName);
    formData.append("destination", validation.data.destination);
    formData.append("assetItems", JSON.stringify(validation.data.assetItems));
    formData.append("borrowerSignature", signatureFile);
    formData.append("borrowingProofPicture", proofFile);

    setIsSubmitting(true);
    const res = await createBorrowingAction(formData);
    setIsSubmitting(false);

    if (!res.success) {
      setIsBatteryModalOpen(false);
      setSubmitError(res.error);
      return;
    }

    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setIsBatteryModalOpen(false);
    router.push(`/surat/${encodeURIComponent(res.data.borrowingNumber)}`);
  }

  return (
    <>
      {restoredFromDraft && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-muted/60 px-4 py-3 text-xs text-ink">
          <span>
            Isian terakhir dipulihkan. Silakan unggah ulang tanda tangan &amp;
            foto bukti sebelum submit.
          </span>
          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 py-1.5 font-semibold text-ink-secondary transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      )}

      <form onSubmit={handlePreSubmit} noValidate className="space-y-8">
        <div className="space-y-5">
          <NameCombobox
          value={borrowerName}
          onChangeValue={(next) => {
            setBorrowerName(next);
            if (employeeId || branch || department || borrowerEmail) {
              setBorrowerEmail("");
              setEmployeeId("");
              setBranch("");
              setDepartment("");
            }
            setFieldErrors((prev) => ({ ...prev, borrowerName: undefined }));
          }}
          onSelectEmployee={handleSelectEmployee}
          selectedEmployeeId={employeeId}
          initialEmployees={initialEmployees}
          initialError={employeesError}
          error={fieldErrors.borrowerName}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-sm font-semibold text-ink">Branch</span>
            <div
              aria-live="polite"
              className={cn(
                "mt-2 flex min-h-11 w-full items-center rounded-lg border bg-surface-muted/60 px-3.5 py-2.5 text-sm select-text",
                branch ? "font-medium text-ink" : "text-ink-secondary/70",
                fieldErrors.branch ? "border-danger" : "border-border-subtle"
              )}
            >
              {branch || "Terisi otomatis dari nama"}
            </div>
            {fieldErrors.branch && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.branch}</span>
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-semibold text-ink">
              Department
            </span>
            <div
              aria-live="polite"
              className={cn(
                "mt-2 flex min-h-11 w-full items-center rounded-lg border bg-surface-muted/60 px-3.5 py-2.5 text-sm select-text",
                department ? "font-medium text-ink" : "text-ink-secondary/70",
                fieldErrors.department
                  ? "border-danger"
                  : "border-border-subtle"
              )}
            >
              {department || "Terisi otomatis dari nama"}
            </div>
            {fieldErrors.department && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.department}</span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="content-name-input"
              className="block text-sm font-semibold text-ink"
            >
              Nama Konten / Keperluan <span className="text-danger">*</span>
            </label>
            <input
              id="content-name-input"
              type="text"
              value={contentName}
              onChange={(e) => {
                setContentName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, contentName: undefined }));
              }}
              placeholder="Contoh: Syuting Brand"
              className={cn(
                "mt-2 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-secondary/70",
                fieldErrors.contentName
                  ? "border-danger"
                  : "border-border-strong"
              )}
            />
            {fieldErrors.contentName && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.contentName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="destination-input"
              className="block text-sm font-semibold text-ink"
            >
              Tujuan / Lokasi <span className="text-danger">*</span>
            </label>
            <input
              id="destination-input"
              type="text"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setFieldErrors((prev) => ({ ...prev, destination: undefined }));
              }}
              placeholder="Contoh: Blok M, Jakarta"
              className={cn(
                "mt-2 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-secondary/70",
                fieldErrors.destination
                  ? "border-danger"
                  : "border-border-strong"
              )}
            />
            {fieldErrors.destination && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.destination}</span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="borrow-date-input"
              className="block text-sm font-semibold text-ink"
            >
              Tanggal &amp; Waktu Pinjam <span className="text-danger">*</span>
            </label>
            <input
              id="borrow-date-input"
              type="datetime-local"
              value={borrowingDate}
              onChange={(e) => {
                setBorrowingDate(e.target.value);
                setFieldErrors((prev) => ({
                  ...prev,
                  borrowingDate: undefined,
                }));
              }}
              className={cn(
                "mt-2 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 font-mono text-sm text-ink",
                fieldErrors.borrowingDate
                  ? "border-danger"
                  : "border-border-strong"
              )}
            />
            {fieldErrors.borrowingDate && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.borrowingDate}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="return-date-input"
              className="block text-sm font-semibold text-ink"
            >
              Tanggal &amp; Waktu Kembali{" "}
              <span className="text-danger">*</span>
            </label>
            <input
              id="return-date-input"
              type="datetime-local"
              value={returnDate}
              min={borrowingDate}
              onChange={(e) => {
                setReturnDate(e.target.value);
                setFieldErrors((prev) => ({ ...prev, returnDate: undefined }));
              }}
              className={cn(
                "mt-2 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 font-mono text-sm text-ink",
                fieldErrors.returnDate
                  ? "border-danger"
                  : "border-border-strong"
              )}
            />
            {fieldErrors.returnDate && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.returnDate}</span>
              </p>
            )}
          </div>
        </div>
        </div>

        <hr className="border-border-subtle" />

        <AssetChecklist
          assets={assets}
          selectedIds={selectedAssetIds}
          onToggleAsset={handleToggleAsset}
          onSelectAll={(ids) => {
            const allowed = ids.filter((id) => !borrowedByMap[id]);
            setSelectedAssetIds((prev) =>
              Array.from(new Set([...prev, ...allowed]))
            );
            setFieldErrors((prev) => ({ ...prev, assetItems: undefined }));
          }}
          onClearAll={() => {
            setSelectedAssetIds([]);
            setFieldErrors((prev) => ({ ...prev, assetItems: undefined }));
          }}
          borrowedByMap={borrowedByMap}
          subtitle="Peminjaman dilakukan per 1 kit lengkap (wajib bawa semua barang tersedia)."
          fetchError={assetsError}
          validationError={fieldErrors.assetItems}
        />

        <hr className="border-border-subtle" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <SignaturePad
            onChangeFile={(file) => {
              setSignatureFile(file);
              setFieldErrors((prev) => ({
                ...prev,
                borrowerSignature: undefined,
              }));
            }}
            error={fieldErrors.borrowerSignature}
          />

          <div>
            <div className="flex min-h-9 items-center justify-between gap-2">
              <span className="block text-sm font-semibold text-ink">
                Foto Bukti Peminjaman <span className="text-danger">*</span>
              </span>
            </div>

            {proofPreviewUrl ? (
              <div className="relative mt-2 overflow-hidden rounded-lg border border-border-subtle bg-surface-muted/40">
                <Image
                  src={proofPreviewUrl}
                  alt="Pratinjau foto bukti peminjaman"
                  width={480}
                  height={320}
                  unoptimized
                  className="h-40 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearProofFile}
                  aria-label="Hapus foto bukti"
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
                  fieldErrors.borrowingProofPicture
                    ? "border-danger"
                    : "border-border-strong"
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

            {fieldErrors.borrowingProofPicture && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{fieldErrors.borrowingProofPicture}</span>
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

        <div className="flex items-center justify-end border-t border-border-subtle pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Memproses..." : "Submit"}</span>
          </button>
        </div>
      </form>

      <FullKitRequiredModal
        isOpen={isFullKitModalOpen}
        selectedCount={selectedAssets.length}
        totalAvailableCount={availableAssets.length}
        missingAssets={missingAvailableAssets}
        onClose={() => setIsFullKitModalOpen(false)}
        onSelectAllAndContinue={handleSelectAllKitAndContinue}
      />

      <BatteryCheckModal
        isOpen={isBatteryModalOpen}
        assets={selectedAssets}
        drafts={batteryDrafts}
        onChangeDraft={(assetId, next) =>
          setBatteryDrafts((prev) => ({ ...prev, [assetId]: next }))
        }
        onClose={() => setIsBatteryModalOpen(false)}
        onConfirm={handleConfirmSubmit}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
