import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BorrowingForm } from "@/components/borrowing-form";
import { getEmployeeDirectory } from "@/lib/api/hris";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import { isBorrowingCompleted } from "@/lib/schemas/borrowing";

export const metadata: Metadata = {
  title: "Form Peminjaman",
  description:
    "Formulir peminjaman perlengkapan Kit Digital Cretivox beserta pengecekan baterai dan bukti serah terima.",
};

export const dynamic = "force-dynamic";

async function PinjamFormLoader() {
  const [assetsResult, employeesResult, borrowingsResult] = await Promise.all([
    getAssets(),
    getEmployeeDirectory(),
    getAllBorrowings(),
  ]);

  const borrowedByMap: Record<
    string,
    { borrowerName: string; returnDate: string }
  > = {};

  for (const borrowing of borrowingsResult.borrowings) {
    if (isBorrowingCompleted(borrowing)) continue;
    for (const item of borrowing.assetItems) {
      if (!item.isReturned && !borrowedByMap[item.assetId]) {
        borrowedByMap[item.assetId] = {
          borrowerName: borrowing.borrowerName,
          returnDate: borrowing.returnDate,
        };
      }
    }
  }

  const activeAssets = assetsResult.assets.filter(
    (asset) => asset.isActive !== false
  );

  return (
    <BorrowingForm
      assets={activeAssets}
      assetsError={assetsResult.error}
      initialEmployees={employeesResult.employees}
      employeesError={employeesResult.error}
      borrowedByMap={borrowedByMap}
    />
  );
}

function PinjamFormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat form">
      <span className="sr-only">Memuat daftar karyawan dan perlengkapan...</span>
      <div className="h-14 animate-pulse rounded-lg bg-surface-muted" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="h-14 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-14 animate-pulse rounded-lg bg-surface-muted" />
      </div>
      <div className="h-40 animate-pulse rounded-lg bg-surface-muted" />
    </div>
  );
}

export default function PinjamPage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="visit" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <section className="rounded-xl border border-border-subtle bg-surface">
          <header className="border-b border-border-subtle px-6 py-5 sm:px-8">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Form Peminjaman
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Lengkapi data peminjam, jadwal, perlengkapan, tanda tangan, dan
              foto bukti.
            </p>
          </header>

          <div className="px-6 py-6 sm:px-8 sm:py-8">
            <Suspense fallback={<PinjamFormSkeleton />}>
              <PinjamFormLoader />
            </Suspense>
          </div>
        </section>
      </main>
    </div>
  );
}
