"use server";

import { revalidatePath } from "next/cache";
import {
  createAsset,
  deleteAsset,
  getAllBorrowings,
  invalidateAssetsCache,
  updateAsset,
} from "@/lib/api/kit-digital";
import { UpsertAssetInputSchema, type Asset } from "@/lib/schemas/asset";
import { isBorrowingCompleted } from "@/lib/schemas/borrowing";
import type { ActionResponse } from "@/lib/types/action";

async function findActiveBorrowingForAsset(
  assetId: string
): Promise<{ borrowingNumber: string; borrowerName: string } | null> {
  const borrowingsRes = await getAllBorrowings();
  if (borrowingsRes.error) return null;
  for (const b of borrowingsRes.borrowings) {
    if (isBorrowingCompleted(b)) continue;
    const activeItem = b.assetItems.find(
      (item) => !item.isReturned && item.assetId === assetId
    );
    if (activeItem) {
      return {
        borrowingNumber: b.borrowingNumber,
        borrowerName: b.borrowerName,
      };
    }
  }
  return null;
}

/**
 * Creates or updates a Kit Digital asset via Server Action.
 */
export async function upsertAssetAction(
  formData: FormData
): Promise<ActionResponse<Asset | null>> {
  const assetId = formData.get("id");
  const parsed = UpsertAssetInputSchema.safeParse({
    name: formData.get("name"),
    owner: formData.get("owner"),
    description: formData.get("description") ?? "",
    hasBattery: formData.get("hasBattery") === "true",
    isActive: formData.get("isActive") === "true",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data aset belum valid.",
      code: "VALIDATION_ERROR",
    };
  }

  const trimmedId = typeof assetId === "string" ? assetId.trim() : "";
  if (trimmedId && !parsed.data.isActive) {
    const activeBorrowing = await findActiveBorrowingForAsset(trimmedId);
    if (activeBorrowing) {
      return {
        success: false,
        error: `Aset tidak dapat dinonaktifkan karena sedang dipinjam pada surat ${activeBorrowing.borrowingNumber} (${activeBorrowing.borrowerName}).`,
        code: "ASSET_IN_USE",
      };
    }
  }

  const outbound = new FormData();
  outbound.append("name", parsed.data.name);
  outbound.append("owner", parsed.data.owner);
  outbound.append("description", parsed.data.description);
  outbound.append("hasBattery", String(parsed.data.hasBattery));
  outbound.append("isActive", String(parsed.data.isActive));

  const pictureFile = formData.get("picture");
  if (pictureFile instanceof File && pictureFile.size > 0) {
    outbound.append("picture", pictureFile);
  }

  const result = trimmedId
    ? await updateAsset(trimmedId, outbound)
    : await createAsset(outbound);

  if (result.error) {
    return {
      success: false,
      error: result.error,
      code: "API_ERROR",
    };
  }

  invalidateAssetsCache();
  revalidatePath("/admin");
  revalidatePath("/admin/aset");
  revalidatePath("/pinjam");

  return {
    success: true,
    data: result.asset ?? null,
  };
}

/**
 * Toggles an asset's active status in the Visit checklist.
 */
export async function toggleAssetActiveAction(
  id: string,
  nextActive: boolean
): Promise<ActionResponse<Asset | null>> {
  if (!id.trim()) {
    return { success: false, error: "ID aset tidak valid.", code: "VALIDATION_ERROR" };
  }

  if (!nextActive) {
    const activeBorrowing = await findActiveBorrowingForAsset(id.trim());
    if (activeBorrowing) {
      return {
        success: false,
        error: `Aset tidak dapat dinonaktifkan karena sedang dipinjam pada surat ${activeBorrowing.borrowingNumber} (${activeBorrowing.borrowerName}).`,
        code: "ASSET_IN_USE",
      };
    }
  }

  const outbound = new FormData();
  outbound.append("isActive", String(nextActive));

  const result = await updateAsset(id.trim(), outbound);
  if (result.error) {
    return { success: false, error: result.error, code: "API_ERROR" };
  }

  invalidateAssetsCache();
  revalidatePath("/admin");
  revalidatePath("/admin/aset");
  revalidatePath("/pinjam");

  return { success: true, data: result.asset ?? null };
}

/**
 * Deletes an asset after verifying it is not part of any active borrowing.
 */
export async function deleteAssetAction(
  id: string
): Promise<ActionResponse<{ deletedId: string }>> {
  if (!id.trim()) {
    return { success: false, error: "ID aset tidak valid.", code: "VALIDATION_ERROR" };
  }

  const activeBorrowing = await findActiveBorrowingForAsset(id.trim());
  if (activeBorrowing) {
    return {
      success: false,
      error: `Aset tidak dapat dihapus karena sedang dipinjam pada surat ${activeBorrowing.borrowingNumber} (${activeBorrowing.borrowerName}).`,
      code: "ASSET_IN_USE",
    };
  }

  const result = await deleteAsset(id.trim());
  if (!result.success) {
    return {
      success: false,
      error: result.error ?? "Gagal menghapus aset.",
      code: "API_ERROR",
    };
  }

  invalidateAssetsCache();
  revalidatePath("/admin");
  revalidatePath("/admin/aset");
  revalidatePath("/pinjam");

  return { success: true, data: { deletedId: id } };
}
