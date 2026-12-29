import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Package,
  RotateCcw,
} from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { CopyButton } from "@/components/copy-button";
import { ZoomableImage } from "@/components/zoomable-image";
import {
  getBorrowingByNumber,
  getReturnByNumber,
} from "@/lib/api/kit-digital";
import {
  formatDateTimeDisplay,
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

interface SuratPageProps {
  params: Promise<{ borrowingNumber: string }>;
}

export async function generateMetadata({
  params,
}: SuratPageProps): Promise<Metadata> {
  const { borrowingNumber } = await params;
  const decodedNumber = decodeURIComponent(borrowingNumber);
  return {
    title: `Surat ${decodedNumber}`,
    description: `Ringkasan surat peminjaman dan pengembalian Kit Digital untuk nomor ${decodedNumber}.`,
  };
}

export default async function SuratPage({ params }: SuratPageProps) {
  const { borrowingNumber } = await params;
  const decodedNumber = decodeURIComponent(borrowingNumber);
  const { borrowing, error } = await getBorrowingByNumber(decodedNumber);

  if (error || !borrowing) {
    return (
      <div className="flex flex-1 flex-col">
        <AppHeader active="visit" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <div className="rounded-xl border border-border-subtle bg-surface p-6 sm:p-8">
            <h1 className="text-lg font-bold text-ink">
              Surat Tidak Ditemukan
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              {error ?? `Data untuk nomor "${decodedNumber}" tidak tersedia.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Awal</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isReturned = isBorrowingCompleted(borrowing);
  const isPartial = isBorrowingPartiallyReturned(borrowing);
  const hasAnyReturn = isReturned || isPartial;
  const returnRecord = hasAnyReturn
    ? (await getReturnByNumber(borrowing.borrowingNumber)).borrowing ?? null
    : null;

  const borrowingDoc = borrowing.document ?? null;
  const returnDoc = returnRecord?.document ?? null;
  const returnProofUrl =
    returnRecord?.returnProofUrl ?? borrowing.returnProofUrl ?? null;

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active={isReturned ? "return" : "visit"} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={isReturned ? "/return" : "/"}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali</span>
          </Link>

          {!isReturned && (
            <Link
              href={`/return/${encodeURIComponent(borrowing.borrowingNumber)}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Proses Return</span>
            </Link>
          )}
        </div>

        <article className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
          <header className="space-y-2 border-b border-border-subtle px-5 py-5 sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-ink-secondary">
                {isReturned
                  ? "Surat Peminjaman & Pengembalian"
                  : "Surat Peminjaman"}
              </p>
              <span
                className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase ${
                  isReturned
                    ? "bg-emerald-700 text-white"
                    : isPartial
                      ? "bg-warning text-white"
                      : "bg-accent text-white"
                }`}
              >
                {borrowing.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
              <h1 className="font-mono text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {borrowing.borrowingNumber}
              </h1>
              <CopyButton
                value={borrowing.borrowingNumber}
                label="Salin ID"
              />
            </div>
          </header>

          <div className="space-y-6 px-6 py-6 sm:px-8">
            <dl className="grid grid-cols-1 gap-4 rounded-lg border border-border-subtle bg-canvas/50 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-ink-secondary">
                  Nama Peminjam
                </dt>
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
              {borrowing.contentName && (
                <div>
                  <dt className="text-xs font-medium text-ink-secondary">
                    Konten / Keperluan
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {borrowing.contentName}
                  </dd>
                </div>
              )}
              {borrowing.destination && (
                <div>
                  <dt className="text-xs font-medium text-ink-secondary">
                    Tujuan
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {borrowing.destination}
                  </dd>
                </div>
              )}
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

            {(borrowingDoc?.fileUrl || returnDoc?.fileUrl) && (
              <section>
                <h2 className="text-sm font-semibold text-ink">
                  Dokumen Surat (PDF)
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {borrowingDoc?.fileUrl && (
                    <a
                      href={borrowingDoc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-16 items-center justify-between gap-3 rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-3 text-white transition-colors hover:bg-emerald-800"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold">
                            Surat Peminjaman
                          </span>
                          <span className="block truncate font-mono text-[11px] text-white/85">
                            {borrowingDoc.documentNumber ||
                              borrowing.borrowingNumber}
                          </span>
                        </div>
                      </div>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 opacity-85"
                        aria-hidden="true"
                      />
                    </a>
                  )}

                  {returnDoc?.fileUrl && (
                    <a
                      href={returnDoc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-16 items-center justify-between gap-3 rounded-lg border border-amber-500 bg-amber-400 px-4 py-3 text-ink transition-colors hover:bg-amber-500"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold">
                            Surat Pengembalian
                          </span>
                          <span className="block truncate font-mono text-[11px] text-ink/80">
                            {returnDoc.documentNumber ||
                              `${borrowing.borrowingNumber}-RET`}
                          </span>
                        </div>
                      </div>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 opacity-85"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
              </section>
            )}

            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  Daftar Barang ({borrowing.assetItems.length})
                </h2>
              </div>
              <ul className="mt-3 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
                {borrowing.assetItems.map((item) => (
                  <li
                    key={item.assetId}
                    className="flex items-start justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {item.pictureUrl ? (
                        <ZoomableImage
                          src={item.pictureUrl}
                          alt={item.name}
                          title={item.name}
                          subtitle={item.owner ?? undefined}
                          width={48}
                          height={48}
                          buttonClassName="h-12 w-12 shrink-0 rounded-lg border border-border-subtle bg-surface-muted"
                          imageClassName="object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-ink-secondary">
                          <Package className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-ink">
                            {item.name}
                          </p>
                          {item.owner && (
                            <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                              {item.owner}
                            </span>
                          )}
                        </div>

                        {item.hasBattery ? (
                          <p className="mt-1 text-xs text-ink-secondary">
                            Pinjam:{" "}
                            <span className="font-medium text-ink">
                              {item.batteryCondition || "-"}
                            </span>
                            {item.batteryDescription
                              ? ` (${item.batteryDescription})`
                              : ""}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-ink-secondary">
                            Non-Baterai
                          </p>
                        )}

                        {item.isReturned && item.hasBattery && (
                          <p className="mt-0.5 text-xs text-emerald-800">
                            Kembali:{" "}
                            <span className="font-medium">
                              {item.returnBatteryCondition || "-"}
                            </span>
                            {item.returnBatteryDescription
                              ? ` (${item.returnBatteryDescription})`
                              : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold ${
                        item.isReturned
                          ? "bg-emerald-700/10 text-emerald-800"
                          : "bg-accent-soft text-accent"
                      }`}
                    >
                      {item.isReturned ? "Dikembalikan" : "Dipinjam"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {(borrowingDoc?.signatureUrl || borrowing.borrowingProofUrl) && (
              <section className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
                <div className="border-b border-border-subtle bg-canvas/50 px-4 py-3">
                  <h2 className="text-sm font-semibold text-ink">
                    Bukti Peminjaman
                  </h2>
                </div>
                <div
                  className={`grid grid-cols-1 divide-y divide-border-subtle ${
                    borrowingDoc?.signatureUrl && borrowing.borrowingProofUrl
                      ? "sm:grid-cols-2 sm:divide-x sm:divide-y-0"
                      : ""
                  }`}
                >
                  {borrowingDoc?.signatureUrl && (
                    <div className="p-4">
                      <p className="text-xs font-medium text-ink-secondary">
                        TTD Peminjaman
                      </p>
                      <ZoomableImage
                        src={borrowingDoc.signatureUrl}
                        alt="Tanda tangan saat peminjaman"
                        title="TTD Peminjaman"
                        subtitle={borrowing.borrowerName}
                        width={400}
                        height={200}
                        modalBgWhite
                        buttonClassName="mt-2 block h-32 w-full rounded border border-border-subtle bg-white"
                        imageClassName="object-contain"
                      />
                    </div>
                  )}
                  {borrowing.borrowingProofUrl && (
                    <div className="p-4">
                      <p className="text-xs font-medium text-ink-secondary">
                        Foto Bukti Peminjaman
                      </p>
                      <ZoomableImage
                        src={borrowing.borrowingProofUrl}
                        alt="Foto bukti peminjaman"
                        title="Foto Bukti Peminjaman"
                        subtitle={borrowing.borrowingNumber}
                        width={400}
                        height={200}
                        buttonClassName="mt-2 block h-32 w-full rounded border border-border-subtle bg-surface-muted"
                        imageClassName="object-cover"
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {(returnDoc?.signatureUrl || returnProofUrl) && (
              <section className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
                <div className="border-b border-border-subtle bg-canvas/50 px-4 py-3">
                  <h2 className="text-sm font-semibold text-ink">
                    Bukti Pengembalian
                  </h2>
                </div>
                <div
                  className={`grid grid-cols-1 divide-y divide-border-subtle ${
                    returnDoc?.signatureUrl && returnProofUrl
                      ? "sm:grid-cols-2 sm:divide-x sm:divide-y-0"
                      : ""
                  }`}
                >
                  {returnDoc?.signatureUrl && (
                    <div className="p-4">
                      <p className="text-xs font-medium text-ink-secondary">
                        TTD Pengembalian
                      </p>
                      <ZoomableImage
                        src={returnDoc.signatureUrl}
                        alt="Tanda tangan saat pengembalian"
                        title="TTD Pengembalian"
                        subtitle={borrowing.borrowerName}
                        width={400}
                        height={200}
                        modalBgWhite
                        buttonClassName="mt-2 block h-32 w-full rounded border border-border-subtle bg-white"
                        imageClassName="object-contain"
                      />
                    </div>
                  )}
                  {returnProofUrl && (
                    <div className="p-4">
                      <p className="text-xs font-medium text-ink-secondary">
                        Foto Bukti Pengembalian
                      </p>
                      <ZoomableImage
                        src={returnProofUrl}
                        alt="Foto bukti pengembalian"
                        title="Foto Bukti Pengembalian"
                        subtitle={borrowing.borrowingNumber}
                        width={400}
                        height={200}
                        buttonClassName="mt-2 block h-32 w-full rounded border border-border-subtle bg-surface-muted"
                        imageClassName="object-cover"
                      />
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
