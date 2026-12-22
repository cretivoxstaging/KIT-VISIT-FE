import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { ReturnDetailForm } from "@/components/return-detail-form";
import { getBorrowingByNumber } from "@/lib/api/kit-digital";
import {
  formatDateTimeDisplay,
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

interface ReturnDetailPageProps {
  params: Promise<{ borrowingNumber: string }>;
}

export async function generateMetadata({
  params,
}: ReturnDetailPageProps): Promise<Metadata> {
  const { borrowingNumber } = await params;
  const decodedNumber = decodeURIComponent(borrowingNumber);
  return {
    title: `Return ${decodedNumber}`,
    description: `Detail pengembalian perlengkapan Kit Digital untuk nomor ${decodedNumber}.`,
  };
}

export default async function ReturnDetailPage({
  params,
}: ReturnDetailPageProps) {
  const { borrowingNumber } = await params;
  const decodedNumber = decodeURIComponent(borrowingNumber);
  const { borrowing, error } = await getBorrowingByNumber(decodedNumber);

  if (error || !borrowing) {
    return (
      <div className="flex flex-1 flex-col">
        <AppHeader active="return" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <div className="rounded-xl border border-border-subtle bg-surface p-6 sm:p-8">
            <h1 className="text-lg font-bold text-ink">
              Data Peminjaman Tidak Ditemukan
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              {error ?? `Nomor "${decodedNumber}" tidak tersedia.`}
            </p>
            <div className="mt-6">
              <Link
                href="/return"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Cari Ulang</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isReturned = isBorrowingCompleted(borrowing);
  const isPartial = isBorrowingPartiallyReturned(borrowing);

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="return" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-5">
          <Link
            href="/return"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Cari nomor lain</span>
          </Link>
        </div>

        <section className="rounded-xl border border-border-subtle bg-surface">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle px-6 py-5 sm:px-8">
            <div>
              <p className="text-xs font-medium text-ink-secondary">
                Detail Pengembalian
              </p>
              <h1 className="mt-1 font-mono text-xl font-bold text-ink sm:text-2xl">
                {borrowing.borrowingNumber}
              </h1>
            </div>
            <span
              className={`rounded-md px-3 py-1 font-mono text-xs font-semibold uppercase ${
                isReturned
                  ? "bg-emerald-700 text-white"
                  : isPartial
                    ? "bg-warning text-white"
                    : "bg-accent text-white"
              }`}
            >
              {borrowing.status}
            </span>
          </header>

        <div className="space-y-6 px-6 py-6 sm:px-8">
          <dl className="grid grid-cols-1 gap-4 rounded-lg border border-border-subtle bg-canvas/50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-ink-secondary">Nama</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {borrowing.borrowerName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-secondary">
                Branch / Department
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {borrowing.branch} / {borrowing.department}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-secondary">
                Tanggal Pinjam
              </dt>
              <dd className="mt-1 font-mono text-sm text-ink">
                {formatDateTimeDisplay(borrowing.borrowingDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-secondary">
                Tanggal Kembali
              </dt>
              <dd className="mt-1 font-mono text-sm text-ink">
                {formatDateTimeDisplay(borrowing.returnDate)}
              </dd>
            </div>
          </dl>

          <ReturnDetailForm borrowing={borrowing} />
        </div>
      </section>
    </main>
    </div>
  );
}
