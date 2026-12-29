import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTransactionForm } from "@/components/admin/transaction-form";
import {
  getAssets,
  getBorrowingByNumber,
  getReturnByNumber,
} from "@/lib/api/kit-digital";
import {
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail Transaksi",
};

interface PageProps {
  params: Promise<{ borrowingNumber: string }>;
}

export default async function AdminTransactionDetailPage({ params }: PageProps) {
  const { borrowingNumber } = await params;
  const decoded = decodeURIComponent(borrowingNumber);

  const [borrowingRes, assetsRes] = await Promise.all([
    getBorrowingByNumber(decoded),
    getAssets(),
  ]);

  if (!borrowingRes.borrowing) {
    notFound();
  }

  const b = borrowingRes.borrowing;
  const hasAnyReturn =
    isBorrowingCompleted(b) || isBorrowingPartiallyReturned(b);
  const returnRes = hasAnyReturn
    ? await getReturnByNumber(b.borrowingNumber)
    : null;

  return (
    <AdminShell active="transaksi">
      <AdminTransactionForm
        assets={assetsRes.assets}
        existingBorrowing={b}
        returnDocumentUrl={returnRes?.borrowing?.document?.fileUrl ?? null}
      />
    </AdminShell>
  );
}
