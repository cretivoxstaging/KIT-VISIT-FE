import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminAssetForm } from "@/components/admin/asset-form";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import { isBorrowingCompleted } from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Aset",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditAssetPage({ params }: PageProps) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const [res, borrowingsRes] = await Promise.all([
    getAssets({ includeInactive: true }),
    getAllBorrowings(),
  ]);
  const asset = res.assets.find((a) => a.id === decoded);

  if (!asset) {
    notFound();
  }

  const isCurrentlyBorrowed = borrowingsRes.borrowings.some(
    (b) =>
      !isBorrowingCompleted(b) &&
      b.assetItems.some((item) => !item.isReturned && item.assetId === asset.id)
  );

  return (
    <AdminShell active="aset">
      <AdminAssetForm
        existingAsset={asset}
        isCurrentlyBorrowed={isCurrentlyBorrowed}
      />
    </AdminShell>
  );
}
