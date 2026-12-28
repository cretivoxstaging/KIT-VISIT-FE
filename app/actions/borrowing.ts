"use server";

import { searchEmployeesByName } from "@/lib/api/hris";
import {
  createBorrowing,
  getAllBorrowings,
  getAssets,
  getBorrowingByNumber,
  invalidateBorrowingsCache,
  submitReturnBorrowing,
} from "@/lib/api/kit-digital";
import {
  CreateBorrowingPayloadSchema,
  ReturnBorrowingInputSchema,
  isBorrowingCompleted,
  type BorrowingRecord,
} from "@/lib/schemas/borrowing";
import type { Employee } from "@/lib/schemas/employee";
import type { ActionResponse } from "@/lib/types/action";

/**
 * Searches employees by name for auto-filling branch and department.
 */
export async function searchEmployeesAction(
  query: string
): Promise<ActionResponse<Employee[]>> {
  const result = await searchEmployeesByName(query);

  if (result.error) {
    return {
      success: false,
      error: result.error,
      code: result.statusCode ? String(result.statusCode) : "HRIS_ERROR",
    };
  }

  return {
    success: true,
    data: result.employees,
  };
}

/**
 * Validates multipart FormData and submits a new borrowing to Kit Digital API.
 */
export async function createBorrowingAction(
  formData: FormData
): Promise<ActionResponse<BorrowingRecord>> {
  const rawAssetItems = formData.get("assetItems");
  let parsedAssetItems: unknown = [];
  if (typeof rawAssetItems === "string") {
    try {
      parsedAssetItems = JSON.parse(rawAssetItems);
    } catch {
      return {
        success: false,
        error: "Format daftar barang tidak valid.",
        code: "VALIDATION_ERROR",
      };
    }
  }

  const parsed = CreateBorrowingPayloadSchema.safeParse({
    borrowerName: formData.get("borrowerName"),
    branch: formData.get("branch"),
    department: formData.get("department"),
    borrowingDate: formData.get("borrowingDate"),
    returnDate: formData.get("returnDate"),
    contentName: formData.get("contentName"),
    destination: formData.get("destination"),
    assetItems: parsedAssetItems,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Data formulir belum valid.",
      code: "VALIDATION_ERROR",
    };
  }

  const signatureFile = formData.get("borrowerSignature");
  if (!(signatureFile instanceof File) || signatureFile.size === 0) {
    return {
      success: false,
      error: "Tanda tangan peminjam wajib diisi.",
      code: "VALIDATION_ERROR",
    };
  }

  const proofFile = formData.get("borrowingProofPicture");
  if (!(proofFile instanceof File) || proofFile.size === 0) {
    return {
      success: false,
      error: "Foto bukti peminjaman wajib diunggah.",
      code: "VALIDATION_ERROR",
    };
  }

  // Server-side guard against inactive (`isActive: false`) and currently borrowed assets.
  const [assetsCheck, activeCheck] = await Promise.all([
    getAssets({ includeInactive: true }),
    getAllBorrowings(),
  ]);
  const requestedIds = new Set(parsed.data.assetItems.map((i) => i.assetId));

  if (!assetsCheck.error) {
    const inactiveAsset = assetsCheck.assets.find(
      (a) => requestedIds.has(a.id) && a.isActive === false
    );
    if (inactiveAsset) {
      return {
        success: false,
        error: `Barang "${inactiveAsset.name}" sedang nonaktif dan tidak dapat dipinjam.`,
        code: "ASSET_INACTIVE",
      };
    }
  }

  if (!activeCheck.error) {
    for (const existing of activeCheck.borrowings) {
      if (isBorrowingCompleted(existing)) continue;
      const conflict = existing.assetItems.find(
        (item) => !item.isReturned && requestedIds.has(item.assetId)
      );
      if (conflict) {
        return {
          success: false,
          error: `Barang "${conflict.name}" sedang dipinjam oleh ${existing.borrowerName}. Silakan muat ulang halaman.`,
          code: "ASSET_UNAVAILABLE",
        };
      }
    }
  }

  const result = await createBorrowing(formData);
  if (result.error || !result.borrowing) {
    return {
      success: false,
      error: result.error ?? "Gagal membuat peminjaman.",
      code: "API_ERROR",
    };
  }

  invalidateBorrowingsCache();
  return {
    success: true,
    data: result.borrowing,
  };
}

/**
 * Looks up a borrowing record by Borrowing Number for the Return flow.
 */
export async function lookupBorrowingAction(
  borrowingNumber: string
): Promise<ActionResponse<BorrowingRecord>> {
  const trimmed = borrowingNumber.trim();
  if (!trimmed) {
    return {
      success: false,
      error: "Masukkan Borrowing Number terlebih dahulu.",
      code: "VALIDATION_ERROR",
    };
  }

  const result = await getBorrowingByNumber(trimmed);
  if (result.error || !result.borrowing) {
    return {
      success: false,
      error: result.error ?? "Data peminjaman tidak ditemukan.",
      code: "NOT_FOUND",
    };
  }

  invalidateBorrowingsCache();
  return {
    success: true,
    data: result.borrowing,
  };
}

/**
 * Submits returned asset conditions, signature, and proof photo to Kit Digital API (multipart/form-data).
 */
export async function submitReturnAction(
  formData: FormData
): Promise<ActionResponse<BorrowingRecord>> {
  const borrowingNumber = formData.get("borrowingNumber");
  const rawReturnedAssets = formData.get("returnedAssets");

  let parsedReturnedAssets: unknown = [];
  if (typeof rawReturnedAssets === "string") {
    try {
      parsedReturnedAssets = JSON.parse(rawReturnedAssets);
    } catch {
      return {
        success: false,
        error: "Format daftar barang pengembalian tidak valid.",
        code: "VALIDATION_ERROR",
      };
    }
  }

  const parsed = ReturnBorrowingInputSchema.safeParse({
    borrowingNumber,
    returnedAssets: parsedReturnedAssets,
  });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Data pengembalian belum valid.",
      code: "VALIDATION_ERROR",
    };
  }

  const signatureFile = formData.get("borrowerSignature");
  if (!(signatureFile instanceof File) || signatureFile.size === 0) {
    return {
      success: false,
      error: "Tanda tangan peminjam wajib diisi.",
      code: "VALIDATION_ERROR",
    };
  }

  const proofFile = formData.get("returnProofPicture");
  if (!(proofFile instanceof File) || proofFile.size === 0) {
    return {
      success: false,
      error: "Foto bukti pengembalian wajib diunggah.",
      code: "VALIDATION_ERROR",
    };
  }

  const apiFormData = new FormData();
  apiFormData.append(
    "returnedAssets",
    JSON.stringify(parsed.data.returnedAssets)
  );
  apiFormData.append("borrowerSignature", signatureFile);
  apiFormData.append("returnProofPicture", proofFile);

  const result = await submitReturnBorrowing(
    parsed.data.borrowingNumber,
    apiFormData
  );

  if (result.error || !result.borrowing) {
    return {
      success: false,
      error: result.error ?? "Gagal memproses pengembalian.",
      code: "API_ERROR",
    };
  }

  invalidateBorrowingsCache();
  return {
    success: true,
    data: result.borrowing,
  };
}
