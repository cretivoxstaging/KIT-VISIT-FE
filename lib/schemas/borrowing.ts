import { z } from "zod";

export const BatteryStatusSchema = z.enum([
  "full",
  "medium",
  "low",
  "no_battery",
]);

export type BatteryStatus = z.infer<typeof BatteryStatusSchema>;

export const PhysicalConditionSchema = z.enum(["good", "note"]);

export type PhysicalCondition = z.infer<typeof PhysicalConditionSchema>;

export const BATTERY_STATUS_OPTIONS: ReadonlyArray<{
  value: BatteryStatus;
  label: string;
  hint: string;
  apiCondition: string;
}> = [
  {
    value: "full",
    label: "Penuh / Ready",
    hint: "80–100%",
    apiCondition: "Baik",
  },
  {
    value: "medium",
    label: "Cukup",
    hint: "50–79%",
    apiCondition: "Cukup",
  },
  {
    value: "low",
    label: "Perlu Charge",
    hint: "< 50%",
    apiCondition: "Perlu Charge",
  },
  {
    value: "no_battery",
    label: "Tanpa Baterai",
    hint: "Unit tanpa baterai",
    apiCondition: "Tanpa Baterai",
  },
];

export const PHYSICAL_CONDITION_OPTIONS: ReadonlyArray<{
  value: PhysicalCondition;
  label: string;
  hint: string;
}> = [
  { value: "good", label: "Baik / Lengkap", hint: "Siap digunakan" },
  { value: "note", label: "Ada Catatan", hint: "Lecet / kurang lengkap" },
];

export const ApiAssetItemPayloadSchema = z.object({
  assetId: z.string().min(1),
  batteryCondition: z.string().optional(),
  batteryDescription: z.string().optional(),
});

export type ApiAssetItemPayload = z.infer<typeof ApiAssetItemPayloadSchema>;

const WIB_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}, (?:[01]\d|2[0-3]):[0-5]\d WIB$/;

/**
 * Converts a `datetime-local` value (`YYYY-MM-DDTHH:mm`) to the backend's
 * required `YYYY-MM-DD, HH:MM WIB` 24-hour format.
 */
export function formatDateTimeForApi(value: string): string {
  const trimmed = value.trim();
  if (WIB_DATETIME_REGEX.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (match) {
    return `${match[1]}, ${match[2]} WIB`;
  }
  return trimmed;
}

/**
 * Schema for validating Create Borrowing fields before building multipart FormData.
 */
export const CreateBorrowingPayloadSchema = z
  .object({
    borrowerName: z
      .string()
      .trim()
      .min(2, "Nama peminjam wajib diisi (minimal 2 karakter)."),
    branch: z
      .string()
      .trim()
      .min(1, "Pilih nama dari daftar agar Branch terisi otomatis."),
    department: z
      .string()
      .trim()
      .min(1, "Pilih nama dari daftar agar Department terisi otomatis."),
    borrowingDate: z
      .string()
      .regex(
        WIB_DATETIME_REGEX,
        "Tanggal & waktu pinjam harus berformat YYYY-MM-DD, HH:MM WIB."
      ),
    returnDate: z
      .string()
      .regex(
        WIB_DATETIME_REGEX,
        "Tanggal & waktu kembali harus berformat YYYY-MM-DD, HH:MM WIB."
      ),
    contentName: z
      .string()
      .trim()
      .min(2, "Nama konten / keperluan wajib diisi."),
    destination: z.string().trim().min(2, "Tujuan / lokasi wajib diisi."),
    assetItems: z
      .array(ApiAssetItemPayloadSchema)
      .min(1, "Pilih minimal 1 barang dari checklist."),
  })
  .refine((val) => val.returnDate >= val.borrowingDate, {
    message: "Tanggal & waktu kembali tidak boleh sebelum waktu pinjam.",
    path: ["returnDate"],
  });

export const BorrowingAssetItemSchema = z.object({
  assetId: z.string(),
  name: z.string(),
  pictureUrl: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  hasBattery: z.boolean().optional().default(true),
  batteryCondition: z.string().nullable().optional(),
  batteryDescription: z.string().nullable().optional(),
  returnBatteryCondition: z.string().nullable().optional(),
  returnBatteryDescription: z.string().nullable().optional(),
  isReturned: z.boolean().optional().default(false),
  returnedAt: z.string().nullable().optional(),
});

export type BorrowingAssetItem = z.infer<typeof BorrowingAssetItemSchema>;

export const BorrowingDocumentSchema = z.object({
  id: z.string(),
  documentType: z.string().optional(),
  documentNumber: z.string().optional(),
  fileUrl: z.string().nullable().optional(),
  signatureUrl: z.string().nullable().optional(),
  generatedAt: z.string().nullable().optional(),
});

export const BorrowingRecordSchema = z.object({
  id: z.string(),
  borrowingNumber: z.string(),
  borrowerName: z.string(),
  branch: z.string(),
  department: z.string(),
  contentName: z.string().nullable().optional(),
  destination: z.string().nullable().optional(),
  borrowingDate: z.string(),
  returnDate: z.string(),
  assetItems: z.array(BorrowingAssetItemSchema),
  borrowingProofUrl: z.string().nullable().optional(),
  returnProofUrl: z.string().nullable().optional(),
  status: z.string(),
  document: BorrowingDocumentSchema.nullable().optional(),
  createdAt: z.string().optional(),
  returnedAt: z.string().nullable().optional(),
});

export type BorrowingRecord = z.infer<typeof BorrowingRecordSchema>;

export const ReturnRecordSchema = z.object({
  id: z.string(),
  borrowingNumber: z.string(),
  borrowerName: z.string(),
  branch: z.string(),
  department: z.string(),
  contentName: z.string().nullable().optional(),
  destination: z.string().nullable().optional(),
  borrowingDate: z.string(),
  returnDate: z.string(),
  assetItems: z.array(BorrowingAssetItemSchema),
  borrowingProofUrl: z.string().nullable().optional(),
  returnProofUrl: z.string().nullable().optional(),
  status: z.string(),
  document: BorrowingDocumentSchema.nullable().optional(),
  createdAt: z.string().optional(),
  returnedAt: z.string().nullable().optional(),
});

export type ReturnRecord = z.infer<typeof ReturnRecordSchema>;

export const ReturnedAssetInputSchema = z.object({
  assetId: z.string().min(1),
  batteryCondition: z.string().nullable(),
  batteryDescription: z.string().nullable(),
});

export const ReturnBorrowingInputSchema = z.object({
  borrowingNumber: z.string().trim().min(1, "Borrowing Number wajib diisi."),
  returnedAssets: z
    .array(ReturnedAssetInputSchema)
    .min(1, "Minimal 1 barang harus dikembalikan."),
});

export type ReturnedAssetInput = z.infer<typeof ReturnedAssetInputSchema>;
export type ReturnBorrowingInput = z.infer<typeof ReturnBorrowingInputSchema>;

/**
 * Returns true only when the borrowing is completely returned (all items back).
 * `PARTIALLY_RETURNED` is treated as still ongoing so remaining items can be returned
 * and remain locked from double-booking.
 */
export function isBorrowingCompleted(
  borrowing: Pick<BorrowingRecord, "status" | "assetItems">
): boolean {
  const status = borrowing.status.toUpperCase();
  if (status === "RETURNED") return true;
  if (status === "ACTIVE" || status === "PARTIALLY_RETURNED") {
    return (
      borrowing.assetItems.length > 0 &&
      borrowing.assetItems.every((item) => item.isReturned)
    );
  }
  return false;
}

/**
 * Formats a date/datetime string (`YYYY-MM-DD, HH:MM WIB`, ISO datetime, or `YYYY-MM-DD`)
 * for compact display.
 */
export function formatDateTimeDisplay(value: string): string {
  const trimmed = value.trim();
  if (WIB_DATETIME_REGEX.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:[T ,]+(\d{2}:\d{2}))?/);
  if (!match) return trimmed;
  return match[2] ? `${match[1]}, ${match[2]} WIB` : match[1];
}

/**
 * Returns true when some (but not all) items have been returned.
 */
export function isBorrowingPartiallyReturned(
  borrowing: Pick<BorrowingRecord, "status" | "assetItems">
): boolean {
  if (isBorrowingCompleted(borrowing)) return false;
  if (borrowing.status.toUpperCase() === "PARTIALLY_RETURNED") return true;
  return borrowing.assetItems.some((item) => item.isReturned);
}
