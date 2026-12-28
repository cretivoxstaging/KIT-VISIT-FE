import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { StatusBadge } from "@/components/admin/status-badge";
import { ReturnDetailForm } from "@/components/return-detail-form";
import { getBorrowingByNumber } from "@/lib/api/kit-digital";
import {
  formatDateTimeDisplay,
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Proses Pengembalian (Admin)",
};

interface PageProps {
  params: Promise<{ borrowingNumber: string }>;
}

export default async function AdminTransactionReturnPage({
  params,
}: PageProps) {
  const { borrowingNumber } = await params;
  const decoded = decodeURIComponent(borrowingNumber);
  const res = await getBorrowingByNumber(decoded);

  if (!res.borrowing) {
    notFound();
  }

  const b = res.borrowing;
  const badgeStatus = isBorrowingCompleted(b)
    ? "Selesai"
    : isBorrowingPartiallyReturned(b)
      ? "Sebagian"
      : "Dipinjam";

  return (
    <AdminShell active="transaksi">
      <div className="space-y-5">
        <div className="space-y-1.5">
          <Link
            href="/admin/transaksi"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Daftar Transaksi</span>
          </Link>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                Proses Pengembalian — {b.borrowingNumber}
              </h1>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {b.borrowerName} ({b.department} • {b.branch}) • Jadwal kembali:{" "}
                {formatDateTimeDisplay(b.returnDate)}
              </p>
            </div>
            <StatusBadge status={badgeStatus} />
          </div>
        </div>

        <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
          <ReturnDetailForm
            borrowing={b}
            redirectOnSuccess={`/admin/transaksi/${encodeURIComponent(
              b.borrowingNumber
            )}`}
          />
        </section>
      </div>
    </AdminShell>
  );
}
