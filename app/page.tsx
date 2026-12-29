import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import {
  ReturnIllustration,
  VisitIllustration,
} from "@/components/home-illustrations";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import {
  formatDateTimeDisplay,
  isBorrowingCompleted,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

async function HomeDeskContent() {
  const [assetsRes, borrowingsRes] = await Promise.all([
    getAssets(),
    getAllBorrowings(),
  ]);

  const activeAssets = assetsRes.assets.filter(
    (asset) => asset.isActive !== false
  );
  const totalAssets = activeAssets.length;
  const activeBorrowings = borrowingsRes.borrowings.filter(
    (b) => !isBorrowingCompleted(b)
  );
  const borrowedAssetIds = new Set<string>();
  for (const borrowing of activeBorrowings) {
    for (const item of borrowing.assetItems) {
      if (!item.isReturned) {
        borrowedAssetIds.add(item.assetId);
      }
    }
  }
  const availableAssetsCount = activeAssets.filter(
    (asset) => !borrowedAssetIds.has(asset.id)
  ).length;
  const returnedCount = borrowingsRes.borrowings.filter((b) =>
    isBorrowingCompleted(b)
  ).length;

  const hasLiveData = !assetsRes.error || !borrowingsRes.error;
  const isReturnPrimary =
    !assetsRes.error && totalAssets > 0 && availableAssetsCount === 0;

  const primaryBtnClass =
    "inline-flex min-h-11 items-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-accent-hover";
  const secondaryBtnClass =
    "inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors group-hover:bg-surface-muted";

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Peminjaman Kit Digital
          </h1>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-secondary">
            Catat alat yang kamu bawa, cek baterai sebelum berangkat, lalu
            kembalikan saat selesai.
          </p>
        </div>

        {hasLiveData && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
            <span>
              <strong className="font-mono font-semibold tabular-nums text-ink">
                {totalAssets}
              </strong>{" "}
              aset aktif
            </span>
            <span aria-hidden="true" className="text-border-strong">
              /
            </span>
            <span>
              <strong className="font-mono font-semibold tabular-nums text-emerald-700">
                {returnedCount}
              </strong>{" "}
              selesai return
            </span>
          </div>
        )}
      </div>

      {/* Equal Side-by-Side Visit & Return Cards */}
      <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Link
          href="/pinjam"
          className={`group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface transition-colors ${
            isReturnPrimary
              ? "hover:border-border-strong"
              : "hover:border-accent/60"
          }`}
        >
          <div className="relative h-48 w-full overflow-hidden border-b border-border-subtle bg-accent-soft">
            <VisitIllustration />
          </div>

          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold tracking-tight text-ink">
                  Visit
                </h2>
                {!assetsRes.error && (
                  <span
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums ${
                      availableAssetsCount > 0
                        ? "bg-surface-muted text-ink-secondary"
                        : "bg-danger/10 text-danger"
                    }`}
                  >
                    {availableAssetsCount}/{totalAssets} tersedia
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Pilih perlengkapan yang dibawa, cek kondisi baterai, tanda
                tangan, dan buat surat peminjaman.
              </p>
            </div>

            <div className="mt-6">
              <span
                className={isReturnPrimary ? secondaryBtnClass : primaryBtnClass}
              >
                Mulai Form Visit
              </span>
            </div>
          </div>
        </Link>

        <Link
          href="/return"
          className={`group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface transition-colors ${
            isReturnPrimary
              ? "hover:border-accent/60"
              : "hover:border-border-strong"
          }`}
        >
          <div className="relative h-48 w-full overflow-hidden border-b border-border-subtle bg-surface-muted">
            <ReturnIllustration />
          </div>

          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-ink">
                Return
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Masukkan nomor surat, pastikan baterai terisi penuh 100%, lalu
                selesaikan pengembalian barang.
              </p>
            </div>

            <div className="mt-6">
              <span
                className={isReturnPrimary ? primaryBtnClass : secondaryBtnClass}
              >
                Proses Pengembalian
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Compact Full-Width Active Borrowings Bar */}
      <section className="mt-5 rounded-xl border border-border-subtle bg-surface px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeBorrowings.length > 0 ? (
              <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
            ) : (
              <CheckCircle2
                className="h-4 w-4 text-emerald-700"
                aria-hidden="true"
              />
            )}
            <h3 className="text-sm font-bold text-ink">Sedang Dipinjam</h3>
          </div>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
              activeBorrowings.length > 0
                ? "bg-accent-soft font-mono tabular-nums text-accent"
                : "bg-emerald-700/10 text-emerald-800"
            }`}
          >
            {activeBorrowings.length > 0
              ? `${activeBorrowings.length} berjalan`
              : "Semua kembali"}
          </span>
        </div>

        {activeBorrowings.length === 0 ? (
          <p className="mt-3 border-t border-border-subtle pt-3 text-xs leading-relaxed text-ink-secondary">
            Tidak ada peminjaman aktif. Seluruh perlengkapan siap digunakan.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border-subtle border-t border-border-subtle">
            {activeBorrowings.slice(0, 5).map((item) => {
              const unreturnedCount = item.assetItems.filter(
                (asset) => !asset.isReturned
              ).length;
              const isPartial = unreturnedCount < item.assetItems.length;
              return (
                <li key={item.id}>
                  <Link
                    href={`/surat/${encodeURIComponent(item.borrowingNumber)}`}
                    className="group -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-surface-muted/60"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-sm font-semibold text-ink group-hover:text-accent">
                          {item.borrowerName}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-medium text-ink">
                            {item.department}
                          </span>
                          <span>
                            {isPartial
                              ? `${unreturnedCount} dari ${item.assetItems.length} barang belum kembali`
                              : `${unreturnedCount} barang`}
                          </span>
                        </span>
                      </div>

                      <p className="font-mono text-xs text-ink-secondary">
                        Jadwal kembali:{" "}
                        <span className="text-ink">
                          {formatDateTimeDisplay(item.returnDate)}
                        </span>
                      </p>
                    </div>

                    <span className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors group-hover:border-accent/40 group-hover:bg-accent-soft">
                      Lihat Surat
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <span className="sr-only">Memuat data peminjaman Kit Digital...</span>
      <div className="h-14 w-72 animate-pulse rounded-lg bg-surface-muted" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="h-96 animate-pulse rounded-xl bg-surface-muted" />
        <div className="h-96 animate-pulse rounded-xl bg-surface-muted" />
      </div>
      <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="home" wide />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeDeskContent />
        </Suspense>
      </main>
    </div>
  );
}
