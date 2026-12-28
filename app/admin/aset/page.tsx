import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AssetsClient,
  type AdminAssetRow,
} from "@/components/admin/assets-client";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import { assetHasBattery } from "@/lib/schemas/asset";
import { isBorrowingCompleted } from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inventaris Aset",
};

export default async function AdminAssetsPage() {
  const [assetsRes, borrowingsRes] = await Promise.all([
    getAssets({ includeInactive: true }),
    getAllBorrowings(),
  ]);

  const borrowedIds = new Set<string>();
  const latestBatteryMap = new Map<string, string>();

  for (const b of borrowingsRes.borrowings) {
    const completed = isBorrowingCompleted(b);
    for (const item of b.assetItems) {
      if (!completed && !item.isReturned) {
        borrowedIds.add(item.assetId);
      }
      if (!latestBatteryMap.has(item.assetId)) {
        const cond = item.returnBatteryCondition || item.batteryCondition;
        if (cond) latestBatteryMap.set(item.assetId, cond);
      }
    }
  }

  const rows: AdminAssetRow[] = assetsRes.assets.map((asset) => {
    const usesBattery = assetHasBattery(asset);
    const isActive = asset.isActive !== false;
    const cond = latestBatteryMap.get(asset.id);
    const batteryLow = Boolean(
      cond &&
        (cond.toLowerCase().includes("perlu") ||
          cond.toLowerCase().includes("low"))
    );

    return {
      id: asset.id,
      name: asset.name,
      description: asset.description ?? "",
      owner: asset.owner ?? "Cretivox",
      pictureUrl: asset.pictureUrl,
      hasBattery: usesBattery,
      isActive,
      batteryLabel: !usesBattery ? "—" : cond || "Baik (100% Full)",
      batteryLow,
      availability: borrowedIds.has(asset.id)
        ? "Dipinjam"
        : !isActive
          ? "Maintenance"
          : "Tersedia",
    };
  });

  return (
    <AdminShell active="aset">
      <AssetsClient rows={rows} />
    </AdminShell>
  );
}
