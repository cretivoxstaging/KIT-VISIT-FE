import { getKitDigitalEnv } from "@/lib/config/env";
import { DUMMY_ASSETS } from "@/lib/dummy/store";
import { AssetsResponseSchema, type Asset } from "@/lib/schemas/asset";
import {
  BorrowingRecordSchema,
  type BorrowingRecord,
} from "@/lib/schemas/borrowing";

export interface KitDigitalAssetsResult {
  assets: Asset[];
  error?: string;
}

export interface KitDigitalBorrowingListResult {
  borrowings: BorrowingRecord[];
  error?: string;
}

export interface KitDigitalReturnResult {
  borrowing?: BorrowingRecord;
  error?: string;
}

function extractApiErrorMessage(json: unknown, fallback: string): string {
  if (json && typeof json === "object") {
    const rec = json as Record<string, unknown>;
    if (typeof rec.message === "string" && rec.message.trim()) {
      return rec.message;
    }
    if (typeof rec.error === "string" && rec.error.trim()) {
      return rec.error;
    }
    if (rec.error && typeof rec.error === "object") {
      const errObj = rec.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message.trim()) {
        return errObj.message;
      }
    }
  }
  return fallback;
}

export interface KitDigitalBorrowingResult {
  borrowing?: BorrowingRecord;
  error?: string;
}

/**
 * Fetches all borrowings (`GET /api/v1/borrowings`) for the Return directory.
 */
export async function getAllBorrowings(): Promise<KitDigitalBorrowingListResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      borrowings: [],
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/borrowings`, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        borrowings: [],
        error: extractApiErrorMessage(
          json,
          `Gagal mengambil daftar peminjaman (${response.status}).`
        ),
      };
    }

    const rawItems =
      json &&
      typeof json === "object" &&
      "data" in json &&
      json.data &&
      typeof json.data === "object" &&
      "items" in json.data &&
      Array.isArray((json.data as Record<string, unknown>).items)
        ? ((json.data as Record<string, unknown>).items as unknown[])
        : [];

    const borrowings: BorrowingRecord[] = [];
    for (const item of rawItems) {
      const parsed = BorrowingRecordSchema.safeParse(item);
      if (parsed.success) {
        borrowings.push(parsed.data);
      }
    }

    return { borrowings };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      borrowings: [],
      error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
    };
  }
}

/**
 * Fetches active digital kit assets from the Kit Digital API.
 */
export async function getAssets(): Promise<KitDigitalAssetsResult> {
  const { baseUrl, adminApiKey, useDummyMode } = getKitDigitalEnv();

  if (useDummyMode) {
    return { assets: DUMMY_ASSETS };
  }

  if (!baseUrl) {
    return {
      assets: [],
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/assets`, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return {
        assets: [],
        error: `Gagal mengambil daftar barang dari Kit Digital API (${response.status}).`,
      };
    }

    const json: unknown = await response.json();
    const parsed = AssetsResponseSchema.safeParse(json);

    if (!parsed.success) {
      return {
        assets: [],
        error: "Format data aset dari Kit Digital API tidak sesuai.",
      };
    }

    const activeAssets = parsed.data.data.items.filter(
      (item) => item.isActive !== false
    );

    return { assets: activeAssets };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      assets: [],
      error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
    };
  }
}

/**
 * Creates a new borrowing record via `POST /api/v1/borrowings` (multipart/form-data).
 */
export async function createBorrowing(
  formData: FormData
): Promise<KitDigitalBorrowingResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/borrowings`, {
      method: "POST",
      headers,
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          `Gagal membuat peminjaman (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;

    const parsed = BorrowingRecordSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        error: "Format respons peminjaman dari server tidak sesuai.",
      };
    }

    return { borrowing: parsed.data };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat mengirim data peminjaman (${message}).`,
    };
  }
}

/**
 * Fetches a single borrowing record by its borrowing number (e.g. `KIT-21122026-4297`).
 */
export async function getBorrowingByNumber(
  borrowingNumber: string
): Promise<KitDigitalBorrowingResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/borrowings/${encodeURIComponent(borrowingNumber.trim())}`,
      {
        method: "GET",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          response.status === 404
            ? `Borrowing Number "${borrowingNumber}" tidak ditemukan.`
            : `Gagal mengambil detail peminjaman (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;

    const parsed = BorrowingRecordSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        error: "Format detail peminjaman dari server tidak sesuai.",
      };
    }

    return { borrowing: parsed.data };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
    };
  }
}

/**
 * Fetches the return record (including the RETURN PDF document and return signature)
 * via `GET /api/v1/borrowings/:borrowingNumber/return`.
 */
export async function getReturnByNumber(
  borrowingNumber: string
): Promise<KitDigitalBorrowingResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/borrowings/${encodeURIComponent(borrowingNumber.trim())}/return`,
      {
        method: "GET",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          `Gagal mengambil dokumen pengembalian (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;

    const parsed = BorrowingRecordSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        error: "Format data pengembalian dari server tidak sesuai.",
      };
    }

    return { borrowing: parsed.data };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
    };
  }
}

/**
 * Submits returned asset conditions, signature, and proof photo via `POST /api/v1/borrowings/:borrowingNumber/return` (multipart/form-data).
 */
export async function submitReturnBorrowing(
  borrowingNumber: string,
  formData: FormData
): Promise<KitDigitalBorrowingResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/borrowings/${encodeURIComponent(borrowingNumber.trim())}/return`,
      {
        method: "POST",
        headers,
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          `Gagal memproses pengembalian (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;

    const parsed = BorrowingRecordSchema.safeParse(rawData);
    if (!parsed.success) {
      // If return endpoint returns a simpler success payload, re-fetch full borrowing detail.
      const refreshed = await getBorrowingByNumber(borrowingNumber);
      if (refreshed.borrowing) {
        return refreshed;
      }
      return {
        error: "Pengembalian berhasil, namun gagal memuat ulang detail surat.",
      };
    }

    return { borrowing: parsed.data };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat memproses pengembalian (${message}).`,
    };
  }
}
