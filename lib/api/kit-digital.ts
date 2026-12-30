import { cookies } from "next/headers";
import { ADMIN_TOKEN_COOKIE } from "@/lib/auth/admin-token";
import { getKitDigitalEnv } from "@/lib/config/env";
import { DUMMY_ASSETS } from "@/lib/dummy/store";
import {
  AssetSchema,
  AssetsResponseSchema,
  type Asset,
} from "@/lib/schemas/asset";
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

const CACHE_TTL_MS = 20_000;
let borrowingsCache: { data: KitDigitalBorrowingListResult; expiresAt: number } | null = null;
let inflightBorrowings: Promise<KitDigitalBorrowingListResult> | null = null;
let rawAssetsCache: { data: Asset[]; expiresAt: number } | null = null;
let inflightRawAssets: Promise<{ items?: Asset[]; error?: string }> | null = null;

async function getAdminBearerToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const fromCookie = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value?.trim();
    if (fromCookie) return fromCookie;
  } catch {
    // Outside request scope
  }
  return process.env.KIT_DIGITAL_BEARER_TOKEN?.trim() || null;
}

async function buildKitDigitalHeaders(
  adminApiKey: string | null
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (adminApiKey) {
    headers["X-Admin-Api-Key"] = adminApiKey;
  }
  const bearerToken = await getAdminBearerToken();
  if (bearerToken) {
    headers["Authorization"] = `Bearer ${bearerToken}`;
  }
  return headers;
}

/**
 * Clears cached borrowing list after mutations so subsequent reads fetch fresh data.
 */
export function invalidateBorrowingsCache(): void {
  borrowingsCache = null;
}

/**
 * Clears cached asset list after mutations so subsequent reads fetch fresh data.
 */
export function invalidateAssetsCache(): void {
  rawAssetsCache = null;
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
  if (borrowingsCache && Date.now() < borrowingsCache.expiresAt) {
    return borrowingsCache.data;
  }
  if (inflightBorrowings) {
    return inflightBorrowings;
  }

  inflightBorrowings = (async () => {
    const { baseUrl, adminApiKey } = getKitDigitalEnv();
    if (!baseUrl) {
      return {
        borrowings: [],
        error:
          "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
      };
    }

    const headers = await buildKitDigitalHeaders(adminApiKey);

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

      const result: KitDigitalBorrowingListResult = { borrowings };
      borrowingsCache = { data: result, expiresAt: Date.now() + CACHE_TTL_MS };
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
      return {
        borrowings: [],
        error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
      };
    } finally {
      inflightBorrowings = null;
    }
  })();

  return inflightBorrowings;
}

/**
 * Fetches digital kit assets from the Kit Digital API.
 * By default returns only active assets (`isActive !== false`); pass `includeInactive: true` for admin views.
 */
export async function getAssets(options?: {
  includeInactive?: boolean;
}): Promise<KitDigitalAssetsResult> {
  const includeInactive = options?.includeInactive ?? false;
  const { baseUrl, adminApiKey, useDummyMode } = getKitDigitalEnv();

  if (useDummyMode) {
    return {
      assets: includeInactive
        ? DUMMY_ASSETS
        : DUMMY_ASSETS.filter((item) => item.isActive !== false),
    };
  }

  if (rawAssetsCache && Date.now() < rawAssetsCache.expiresAt) {
    const items = includeInactive
      ? rawAssetsCache.data
      : rawAssetsCache.data.filter((item) => item.isActive !== false);
    return { assets: items };
  }

  if (!inflightRawAssets) {
    inflightRawAssets = (async () => {
      if (!baseUrl) {
        return {
          error:
            "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
        };
      }

      const headers = await buildKitDigitalHeaders(adminApiKey);

      try {
        const response = await fetch(`${baseUrl}/api/v1/assets`, {
          method: "GET",
          headers,
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });

        if (!response.ok) {
          return {
            error: `Gagal mengambil daftar barang dari Kit Digital API (${response.status}).`,
          };
        }

        const json: unknown = await response.json();
        const parsed = AssetsResponseSchema.safeParse(json);

        if (!parsed.success) {
          return {
            error: "Format data aset dari Kit Digital API tidak sesuai.",
          };
        }

        rawAssetsCache = {
          data: parsed.data.data.items,
          expiresAt: Date.now() + CACHE_TTL_MS,
        };
        return { items: parsed.data.data.items };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Koneksi ke Kit Digital API gagal.";
        return {
          error: `Tidak dapat terhubung ke Kit Digital API (${message}).`,
        };
      } finally {
        inflightRawAssets = null;
      }
    })();
  }

  const res = await inflightRawAssets;
  if (res.error || !res.items) {
    return { assets: [], error: res.error };
  }

  const items = includeInactive
    ? res.items
    : res.items.filter((item) => item.isActive !== false);
  return { assets: items };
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

  const headers = await buildKitDigitalHeaders(adminApiKey);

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

  const headers = await buildKitDigitalHeaders(adminApiKey);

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

  const headers = await buildKitDigitalHeaders(adminApiKey);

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

  const headers = await buildKitDigitalHeaders(adminApiKey);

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

export interface KitDigitalAssetMutationResult {
  asset?: Asset;
  error?: string;
}

/**
 * Creates a new asset via `POST /api/v1/assets`.
 */
export async function createAsset(
  formData: FormData
): Promise<KitDigitalAssetMutationResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers = await buildKitDigitalHeaders(adminApiKey);

  try {
    const response = await fetch(`${baseUrl}/api/v1/assets`, {
      method: "POST",
      headers,
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          `Gagal menambahkan aset (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;
    const parsed = AssetSchema.safeParse(rawData);
    return parsed.success ? { asset: parsed.data } : { asset: undefined };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat menambahkan aset (${message}).`,
    };
  }
}

/**
 * Updates an existing asset via `PATCH /api/v1/assets/:id`.
 */
export async function updateAsset(
  id: string,
  formData: FormData
): Promise<KitDigitalAssetMutationResult> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers = await buildKitDigitalHeaders(adminApiKey);

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/assets/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers,
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        error: extractApiErrorMessage(
          json,
          `Gagal memperbarui aset (${response.status}).`
        ),
      };
    }

    const rawData =
      json && typeof json === "object" && "data" in json
        ? (json as Record<string, unknown>).data
        : json;
    const parsed = AssetSchema.safeParse(rawData);
    return parsed.success ? { asset: parsed.data } : { asset: undefined };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      error: `Tidak dapat memperbarui aset (${message}).`,
    };
  }
}

/**
 * Deletes an asset via `DELETE /api/v1/assets/:id`.
 */
export async function deleteAsset(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const { baseUrl, adminApiKey } = getKitDigitalEnv();
  if (!baseUrl) {
    return {
      success: false,
      error:
        "KIT_DIGITAL_API_BASE_URL belum dikonfigurasi di environment server.",
    };
  }

  const headers = await buildKitDigitalHeaders(adminApiKey);

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/assets/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        success: false,
        error: extractApiErrorMessage(
          json,
          `Gagal menghapus aset (${response.status}).`
        ),
      };
    }
    return { success: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke Kit Digital API gagal.";
    return {
      success: false,
      error: `Tidak dapat menghapus aset (${message}).`,
    };
  }
}
