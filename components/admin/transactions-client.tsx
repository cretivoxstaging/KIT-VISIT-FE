"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { DateRangeCalendar } from "@/components/admin/date-range-calendar";
import {
  StatusBadge,
  type BorrowingBadgeStatus,
} from "@/components/admin/status-badge";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import { formatDateTimeDisplay } from "@/lib/schemas/borrowing";
import { exportStyledXlsx } from "@/lib/utils/export-xlsx";

export interface TransactionRow {
  borrowingNumber: string;
  borrowerName: string;
  branch: string;
  department: string;
  contentName: string;
  destination: string;
  borrowingDate: string;
  returnDate: string;
  returnedCount: number;
  totalItems: number;
  batterySummary: string;
  status: BorrowingBadgeStatus;
  hasReturnPdf: boolean;
  borrowingPdfUrl?: string | null;
  returnPdfUrl?: string | null;
}

interface TransactionsClientProps {
  rows: TransactionRow[];
}

const PAGE_SIZE = 6;

type ExportRangeKey = "today" | "3d" | "7d" | "14d" | "30d" | "all" | "custom";

function parseYmd(dateStr: string): Date | null {
  const m = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) {
    const d = new Date(`${m[1]}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function getTodayYmd(): string {
  const n = new Date();
  const p = (v: number) => String(v).padStart(2, "0");
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
}

function getPresetDates(key: ExportRangeKey): { start: string; end: string } {
  const n = new Date();
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const p = (v: number) => String(v).padStart(2, "0");
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;

  const end = fmt(today);
  const startDate = new Date(today);
  if (key === "3d") startDate.setDate(startDate.getDate() - 2);
  else if (key === "7d") startDate.setDate(startDate.getDate() - 6);
  else if (key === "14d") startDate.setDate(startDate.getDate() - 13);
  else if (key === "30d") startDate.setDate(startDate.getDate() - 29);

  return { start: fmt(startDate), end };
}

/**
 * Interactive Transaksi directory matching Fix - Transaksi (Design 1).
 */
export function TransactionsClient({ rows }: TransactionsClientProps) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | BorrowingBadgeStatus
  >("ALL");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRange, setExportRange] = useState<ExportRangeKey>("7d");
  const [exportStatus, setExportStatus] = useState<
    "ALL" | BorrowingBadgeStatus
  >("ALL");
  const [customStart, setCustomStart] = useState(
    () => getPresetDates("7d").start
  );
  const [customEnd, setCustomEnd] = useState(() => getPresetDates("7d").end);

  useBodyScrollLock(exportOpen);

  useEffect(() => {
    if (!exportOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExportOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exportOpen]);

  function handleSelectPreset(key: ExportRangeKey) {
    setExportRange(key);
    if (key !== "all" && key !== "custom") {
      const { start, end } = getPresetDates(key);
      setCustomStart(start);
      setCustomEnd(end);
    }
  }

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.department.trim()) set.add(r.department.trim());
    }
    return [...set].sort();
  }, [rows]);

  const counts = useMemo(() => {
    let active = 0;
    let partial = 0;
    let done = 0;
    for (const r of rows) {
      if (r.status === "Dipinjam") active++;
      else if (r.status === "Sebagian") partial++;
      else done++;
    }
    return { total: rows.length, active, partial, done };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (department !== "ALL" && r.department !== department) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.borrowingNumber.toLowerCase().includes(q) ||
        r.borrowerName.toLowerCase().includes(q) ||
        r.contentName.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q)
      );
    });
  }, [department, query, rows, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const exportRows = useMemo(() => {
    const statusFiltered =
      exportStatus === "ALL"
        ? filtered
        : filtered.filter((r) => r.status === exportStatus);

    if (exportRange === "all") return statusFiltered;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let start: Date | null = null;
    let end: Date | null = todayStart;

    if (exportRange === "today") {
      start = todayStart;
    } else if (exportRange === "3d") {
      start = new Date(todayStart);
      start.setDate(start.getDate() - 2);
    } else if (exportRange === "7d") {
      start = new Date(todayStart);
      start.setDate(start.getDate() - 6);
    } else if (exportRange === "14d") {
      start = new Date(todayStart);
      start.setDate(start.getDate() - 13);
    } else if (exportRange === "30d") {
      start = new Date(todayStart);
      start.setDate(start.getDate() - 29);
    } else if (exportRange === "custom") {
      start = customStart ? new Date(`${customStart}T00:00:00`) : null;
      end = customEnd ? new Date(`${customEnd}T00:00:00`) : null;
    }

    return statusFiltered.filter((r) => {
      const d = parseYmd(r.borrowingDate || r.returnDate);
      if (!d) return false;
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });
  }, [customEnd, customStart, exportRange, exportStatus, filtered]);

  async function handleExportXlsx() {
    if (exporting) return;
    setExporting(true);
    const rangeLabels: Record<ExportRangeKey, string> = {
      today: "Hari Ini",
      "3d": "3 Hari Terakhir",
      "7d": "7 Hari Terakhir",
      "14d": "14 Hari Terakhir",
      "30d": "Sebulan Terakhir (30 Hari)",
      all: "Semua Waktu",
      custom: `${customStart || "—"} s.d. ${customEnd || "—"}`,
    };
    try {
      await exportStyledXlsx({
        fileName: `kit-digital-transaksi-${exportRange}-${getTodayYmd()}.xlsx`,
        sheetName: "Transaksi Kit Digital",
        title: "Laporan Transaksi Peminjaman & Pengembalian Kit Digital",
        subtitle: `Periode: ${rangeLabels[exportRange]} • Status: ${exportStatus === "ALL" ? "Semua" : exportStatus} • Diekspor: ${new Date().toLocaleString("id-ID")} • Total: ${exportRows.length} transaksi`,
        columns: [
          { header: "No", key: "no", width: 6, align: "center" },
          { header: "No. Surat", key: "borrowingNumber", width: 22 },
          { header: "Peminjam", key: "borrowerName", width: 24 },
          { header: "Cabang", key: "branch", width: 14 },
          { header: "Departemen", key: "department", width: 16 },
          { header: "Kegiatan", key: "contentName", width: 24 },
          { header: "Tujuan", key: "destination", width: 18 },
          { header: "Jadwal Kembali", key: "returnDate", width: 22 },
          { header: "Kelengkapan", key: "items", width: 14, align: "center" },
          { header: "Baterai", key: "battery", width: 15, align: "center" },
          { header: "Status", key: "status", width: 14, align: "center" },
        ],
        rows: exportRows.map((r, idx) => [
          idx + 1,
          r.borrowingNumber,
          r.borrowerName,
          r.branch,
          r.department,
          r.contentName,
          r.destination,
          formatDateTimeDisplay(r.returnDate),
          `${r.returnedCount}/${r.totalItems} item`,
          r.batterySummary,
          r.status,
        ]),
        statusColumnIndex: 10,
      });
      setExportOpen(false);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Daftar Transaksi Peminjaman &amp; Pengembalian
          </h1>
          <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
            Pantau peminjaman berjalan, verifikasi bukti foto PAP &amp; tanda
            tangan, serta unduh surat PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <Link
            href="/admin/transaksi/baru"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buat Transaksi</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Total Transaksi
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.total}
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            Seluruh surat tercatat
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
            {counts.active}
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            {counts.active} kit sedang di lapangan
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Sebagian Kembali
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.partial}
          </p>
          <p className="mt-1 text-xs font-medium text-amber-700">
            Menunggu sisa pengembalian item
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Selesai Kembali
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.done}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            Seluruh item sudah dikembalikan
          </p>
        </div>
      </div>

      {/* Main Table Card */}
      <section className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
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
                placeholder="Cari nomor surat, peminjam, kegiatan..."
                aria-label="Cari transaksi"
                className="h-9 w-full rounded-lg border border-border-subtle bg-canvas pr-3 pl-9 text-xs text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none"
              />
            </div>

            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              aria-label="Filter departemen"
              className="h-9 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="ALL">Semua Departemen</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: `Semua (${counts.total})` },
                { key: "Dipinjam", label: `Dipinjam (${counts.active})` },
                { key: "Sebagian", label: `Sebagian (${counts.partial})` },
                { key: "Selesai", label: `Selesai (${counts.done})` },
              ] as const
            ).map((pill) => {
              const active = statusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.key);
                    setPage(1);
                  }}
                  className={`min-h-8 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-blue-200 bg-accent-soft text-accent"
                      : "border-border-subtle bg-canvas text-ink-secondary hover:bg-surface-muted"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden">
          {pageRows.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-ink-secondary">
              Belum ada transaksi yang sesuai filter.
            </p>
          ) : (
            pageRows.map((r) => (
              <div key={r.borrowingNumber} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/admin/transaksi/${encodeURIComponent(
                        r.borrowingNumber
                      )}`}
                      prefetch={false}
                      className="text-xs font-semibold tabular-nums text-accent hover:underline"
                    >
                      {r.borrowingNumber}
                    </Link>
                    <p className="mt-0.5 text-xs font-semibold text-ink">
                      {r.borrowerName}
                    </p>
                    <p className="text-[11px] text-ink-secondary">
                      {r.department} • {r.branch}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="space-y-0.5 text-[11px] text-ink-secondary">
                  <p className="font-medium text-ink">
                    {r.contentName} — {r.destination}
                  </p>
                  <p className="tabular-nums">
                    Kembali: {formatDateTimeDisplay(r.returnDate)} •{" "}
                    {r.returnedCount}/{r.totalItems} item
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {r.borrowingPdfUrl ? (
                    <a
                      href={r.borrowingPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-md bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      PDF Pinjam
                    </a>
                  ) : (
                    <Link
                      href={`/surat/${encodeURIComponent(r.borrowingNumber)}`}
                      className="inline-flex min-h-9 items-center rounded-md bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      PDF Pinjam
                    </Link>
                  )}

                  {r.hasReturnPdf ? (
                    <a
                      href={`/admin/transaksi/${encodeURIComponent(
                        r.borrowingNumber
                      )}/return-pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-md bg-yellow-400 px-3 py-1.5 text-[11px] font-semibold text-ink"
                    >
                      PDF Return
                    </a>
                  ) : (
                    <Link
                      href={`/admin/transaksi/${encodeURIComponent(
                        r.borrowingNumber
                      )}/return`}
                      prefetch={false}
                      className="inline-flex min-h-9 items-center rounded-md border border-border-subtle bg-canvas px-3 py-1.5 text-[11px] font-semibold text-ink"
                    >
                      Proses Return
                    </Link>
                  )}

                  <Link
                    href={`/admin/transaksi/${encodeURIComponent(
                      r.borrowingNumber
                    )}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink-secondary"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Detail</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold text-ink-secondary">
                <th className="px-5 py-3">No. Surat</th>
                <th className="px-4 py-3">Peminjam</th>
                <th className="px-4 py-3">Kegiatan &amp; Tujuan</th>
                <th className="px-4 py-3">Jadwal Kembali</th>
                <th className="px-4 py-3">Item &amp; Baterai</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Dokumen &amp; Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-secondary"
                  >
                    Belum ada transaksi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => (
                  <tr
                    key={r.borrowingNumber}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 font-semibold tabular-nums">
                      <Link
                        href={`/admin/transaksi/${encodeURIComponent(
                          r.borrowingNumber
                        )}`}
                        className="text-accent hover:underline"
                      >
                        {r.borrowingNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{r.borrowerName}</p>
                      <p className="text-[11px] text-ink-secondary">
                        {r.department} • {r.branch}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{r.contentName}</p>
                      <p className="text-[11px] text-ink-secondary">
                        {r.destination}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink-secondary">
                      {formatDateTimeDisplay(r.returnDate)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink-secondary">
                      {r.returnedCount}/{r.totalItems} item • {r.batterySummary}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {r.borrowingPdfUrl ? (
                          <a
                            href={r.borrowingPdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-8 items-center rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800"
                          >
                            PDF Pinjam
                          </a>
                        ) : (
                          <Link
                            href={`/surat/${encodeURIComponent(
                              r.borrowingNumber
                            )}`}
                            className="inline-flex min-h-8 items-center rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800"
                          >
                            PDF Pinjam
                          </Link>
                        )}
                        {r.hasReturnPdf ? (
                          <a
                            href={`/admin/transaksi/${encodeURIComponent(
                              r.borrowingNumber
                            )}/return-pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-8 items-center rounded-md bg-yellow-400 px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-yellow-500"
                          >
                            PDF Return
                          </a>
                        ) : (
                          <Link
                            href={`/admin/transaksi/${encodeURIComponent(
                              r.borrowingNumber
                            )}/return`}
                            prefetch={false}
                            className="inline-flex min-h-8 items-center rounded-md border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-surface-muted"
                          >
                            Proses Return
                          </Link>
                        )}
                        <Link
                          href={`/admin/transaksi/${encodeURIComponent(
                            r.borrowingNumber
                          )}`}
                          prefetch={false}
                          aria-label={`Detail dan edit ${r.borrowingNumber}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-canvas text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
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
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-8 rounded-md border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-45"
            >
              Sebelumnya
            </button>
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

      {/* Export Excel Date Range Modal */}
      {exportOpen && (
        <div
          onClick={() => setExportOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border-subtle bg-surface shadow-xl sm:rounded-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Calendar className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="export-modal-title"
                    className="text-sm font-bold text-ink"
                  >
                    Ekspor Transaksi ke Excel (.xlsx)
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Pilih preset cepat atau tentukan rentang tanggal di kalender.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                aria-label="Tutup dialog ekspor"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* 2-Column Body: Preset List + Visual Calendar */}
            <div className="grid grid-cols-1 divide-y divide-border-subtle overflow-y-auto sm:grid-cols-12 sm:divide-x sm:divide-y-0">
              <div className="space-y-3 p-4 sm:col-span-5">
                <p className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                  Rentang Waktu
                </p>
                <div className="flex flex-wrap gap-1.5 sm:flex-col sm:gap-1">
                  {(
                    [
                      { key: "today", label: "Hari Ini" },
                      { key: "3d", label: "3 Hari Terakhir" },
                      { key: "7d", label: "7 Hari Terakhir" },
                      { key: "14d", label: "14 Hari Terakhir" },
                      { key: "30d", label: "Sebulan Terakhir" },
                      { key: "all", label: "Semua Waktu" },
                      { key: "custom", label: "Custom Kalender" },
                    ] as const
                  ).map((opt) => {
                    const active = exportRange === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleSelectPreset(opt.key)}
                        className={`flex min-h-9 items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-semibold transition-colors ${
                          active
                            ? "bg-accent-soft text-accent"
                            : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5 border-t border-border-subtle pt-3">
                  <p className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                    Status Transaksi
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { key: "ALL", label: "Semua" },
                        { key: "Dipinjam", label: "Dipinjam" },
                        { key: "Sebagian", label: "Sebagian" },
                        { key: "Selesai", label: "Selesai" },
                      ] as const
                    ).map((st) => {
                      const active = exportStatus === st.key;
                      return (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setExportStatus(st.key)}
                          className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                            active
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border-subtle bg-canvas text-ink-secondary hover:bg-surface-muted"
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 sm:col-span-7">
                {exportRange === "all" ? (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle bg-canvas px-4 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                      <Calendar className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-3 text-xs font-bold text-ink">
                      Semua Riwayat Transaksi
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                      Seluruh {exportRows.length} transaksi yang sesuai filter
                      tabel akan disertakan ke dalam file Excel.
                    </p>
                  </div>
                ) : (
                  <DateRangeCalendar
                    startDate={customStart}
                    endDate={customEnd}
                    onChangeRange={(start, end) => {
                      setExportRange("custom");
                      setCustomStart(start);
                      setCustomEnd(end);
                    }}
                  />
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col gap-3 border-t border-border-subtle bg-canvas px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    exportRows.length > 0 ? "bg-emerald-600" : "bg-slate-400"
                  }`}
                />
                <span className="font-medium tabular-nums text-ink-secondary">
                  {exportRows.length} transaksi siap diekspor
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExportOpen(false)}
                  className="min-h-9 rounded-lg border border-border-subtle bg-surface px-4 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={exporting || exportRows.length === 0}
                  onClick={handleExportXlsx}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{exporting ? "Menyiapkan..." : "Unduh .xlsx"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
