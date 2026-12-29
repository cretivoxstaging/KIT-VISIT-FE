"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BatteryWarning,
  CheckCircle2,
  Clock,
  Package,
  Plus,
  Search,
} from "lucide-react";
import {
  AdminAnalyticsCharts,
  type DepartmentShare,
  type MonthlyPoint,
} from "@/components/admin/admin-analytics-charts";
import {
  StatusBadge,
  type BorrowingBadgeStatus,
} from "@/components/admin/status-badge";
import { formatDateTimeDisplay } from "@/lib/schemas/borrowing";

export interface OverviewBorrowingRow {
  borrowingNumber: string;
  borrowerName: string;
  department: string;
  contentName: string;
  destination: string;
  returnDate: string;
  status: BorrowingBadgeStatus;
}

interface OverviewClientProps {
  totalActiveAssets: number;
  batteryAssetsCount: number;
  availableAssetsCount: number;
  activeBorrowedCount: number;
  activeCount: number;
  partialCount: number;
  lowBatteryCount: number;
  lowBatteryNames: string[];
  monthlyData: MonthlyPoint[];
  departmentData: DepartmentShare[];
  year: number;
  rows: OverviewBorrowingRow[];
}

const PAGE_SIZE = 4;

/**
 * Interactive Overview dashboard client view matching Fix - Overview (Design 1).
 */
export function OverviewClient({
  totalActiveAssets,
  batteryAssetsCount,
  availableAssetsCount,
  activeBorrowedCount,
  activeCount,
  partialCount,
  lowBatteryCount,
  lowBatteryNames,
  monthlyData,
  departmentData,
  year,
  rows,
}: OverviewClientProps) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.borrowingNumber.toLowerCase().includes(q) ||
        r.borrowerName.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.contentName.toLowerCase().includes(q)
    );
  }, [query, rows]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <>
      {/* Topbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Overview Operasional Kit Digital
          </h1>
          <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
            Pantau ketersediaan aset, status baterai, dan transaksi Visit/Return
            secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nomor surat / peminjam..."
              aria-label="Cari nomor surat atau peminjam"
              className="h-10 w-full rounded-lg border border-border-subtle bg-surface pr-3 pl-9 text-xs text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none"
            />
          </div>

          <Link
            href="/admin/aset/baru"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah Aset</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Total Aset Aktif
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Package className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {totalActiveAssets}
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            Status aktif ({batteryAssetsCount} pakai baterai)
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Tersedia di Kantor
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {availableAssetsCount}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            {availableAssetsCount > 0
              ? "Siap dibawa untuk 1 kit lengkap"
              : "Semua unit sedang di lapangan"}
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Sedang Dipinjam
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {activeBorrowedCount}
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            {activeCount} Dipinjam • {partialCount} Sebagian
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Perlu Charge (&lt;50%)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-danger">
              <BatteryWarning className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {lowBatteryCount}
          </p>
          <p className="mt-1 truncate text-xs font-medium text-danger">
            {lowBatteryCount > 0
              ? `${lowBatteryNames.slice(0, 2).join(", ")} perlu charge 100%`
              : "Semua baterai dalam kondisi baik"}
          </p>
        </div>
      </div>

      {/* Design 8 Analytics Row */}
      <AdminAnalyticsCharts
        monthlyData={monthlyData}
        departmentData={departmentData}
        year={year}
      />

      {/* Recent Borrowings Table */}
      <section className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">
            Transaksi Peminjaman Terbaru
          </h2>
          <Link
            href="/admin/transaksi"
            className="text-xs font-semibold text-accent hover:underline"
          >
            Lihat Semua
          </Link>
        </div>

        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden">
          {pageRows.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-ink-secondary">
              Tidak ada transaksi yang cocok dengan pencarian.
            </p>
          ) : (
            pageRows.map((row) => (
              <Link
                key={row.borrowingNumber}
                href={`/admin/transaksi/${encodeURIComponent(
                  row.borrowingNumber
                )}`}
                prefetch={false}
                className="block space-y-2 px-4 py-3.5 transition-colors hover:bg-canvas/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tabular-nums text-accent">
                    {row.borrowingNumber}
                  </span>
                  <StatusBadge status={row.status} />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-ink">{row.borrowerName}</p>
                  <p className="text-[11px] text-ink-secondary">
                    {row.department} • {row.contentName} ({row.destination})
                  </p>
                </div>
                <p className="text-[11px] tabular-nums text-ink-secondary">
                  Kembali: {formatDateTimeDisplay(row.returnDate)}
                </p>
              </Link>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold text-ink-secondary">
                <th className="px-5 py-3">No. Surat</th>
                <th className="px-4 py-3">Peminjam</th>
                <th className="px-4 py-3">Departemen</th>
                <th className="px-4 py-3">Kegiatan</th>
                <th className="px-4 py-3">Tujuan</th>
                <th className="px-4 py-3">Jadwal Kembali</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-secondary"
                  >
                    Tidak ada transaksi yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr
                    key={row.borrowingNumber}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-ink">
                      <Link
                        href={`/admin/transaksi/${encodeURIComponent(
                          row.borrowingNumber
                        )}`}
                        prefetch={false}
                        className="text-accent hover:underline"
                      >
                        {row.borrowingNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink">
                      {row.borrowerName}
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      {row.department}
                    </td>
                    <td className="px-4 py-3.5 text-ink">{row.contentName}</td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      {row.destination}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink-secondary">
                      {formatDateTimeDisplay(row.returnDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-border-subtle bg-canvas px-5 py-3 text-xs text-ink-secondary sm:flex-row">
          <span className="tabular-nums">
            Menampilkan{" "}
            {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} dari{" "}
            {filtered.length} transaksi
          </span>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`min-h-8 min-w-8 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                  p === safePage
                    ? "border-accent bg-accent text-white"
                    : "border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-8 rounded-md border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-45"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
