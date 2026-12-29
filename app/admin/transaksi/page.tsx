import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  TransactionsClient,
  type TransactionRow,
} from "@/components/admin/transactions-client";
import type { BorrowingBadgeStatus } from "@/components/admin/status-badge";
import { getAllBorrowings } from "@/lib/api/kit-digital";
import {
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Transaksi",
};

function mapStatus(
  b: Parameters<typeof isBorrowingCompleted>[0]
): BorrowingBadgeStatus {
  if (isBorrowingCompleted(b)) return "Selesai";
  if (isBorrowingPartiallyReturned(b)) return "Sebagian";
  return "Dipinjam";
}

export default async function AdminTransactionsPage() {
  const res = await getAllBorrowings();

  const rows: TransactionRow[] = res.borrowings.map((b) => {
    const completed = isBorrowingCompleted(b);
    const totalItems = b.assetItems.length;
    const returnedCount = b.assetItems.filter((i) => i.isReturned).length;
    const hasLow = b.assetItems.some((i) =>
      (i.returnBatteryCondition || i.batteryCondition || "")
        .toLowerCase()
        .includes("perlu")
    );

    return {
      borrowingNumber: b.borrowingNumber,
      borrowerName: b.borrowerName,
      branch: b.branch,
      department: b.department,
      contentName: b.contentName ?? "—",
      destination: b.destination ?? "—",
      borrowingDate: b.borrowingDate,
      returnDate: b.returnDate,
      returnedCount,
      totalItems,
      batterySummary: completed
        ? "100% Full"
        : hasLow
          ? "Perlu Charge"
          : "Baik",
      status: mapStatus(b),
      hasReturnPdf: completed || Boolean(b.returnedAt),
      borrowingPdfUrl: b.document?.fileUrl ?? null,
    };
  });

  return (
    <AdminShell active="transaksi">
      <TransactionsClient rows={rows} />
    </AdminShell>
  );
}
