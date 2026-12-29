import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTransactionForm } from "@/components/admin/transaction-form";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import { isBorrowingCompleted } from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buat Transaksi Baru",
};

export default async function AdminNewTransactionPage() {
  const [assetsRes, borrowingsRes] = await Promise.all([
    getAssets({ includeInactive: true }),
    getAllBorrowings(),
  ]);

  const borrowedByMap: Record<
    string,
    { borrowerName: string; returnDate: string }
  > = {};

  for (const b of borrowingsRes.borrowings) {
    if (isBorrowingCompleted(b)) continue;
    for (const item of b.assetItems) {
      if (!item.isReturned && !borrowedByMap[item.assetId]) {
        borrowedByMap[item.assetId] = {
          borrowerName: b.borrowerName,
          returnDate: b.returnDate,
        };
      }
    }
  }

  return (
    <AdminShell active="transaksi">
      <AdminTransactionForm
        assets={assetsRes.assets}
        borrowedByMap={borrowedByMap}
      />
    </AdminShell>
  );
}
