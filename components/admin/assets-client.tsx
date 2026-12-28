"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Battery,
  BatteryWarning,
  CheckCircle2,
  Download,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteAssetAction,
  toggleAssetActiveAction,
} from "@/app/actions/admin";
import { StatusBadge } from "@/components/admin/status-badge";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import { exportStyledXlsx } from "@/lib/utils/export-xlsx";

export interface AdminAssetRow {
  id: string;
  name: string;
  description: string;
  owner: string;
  pictureUrl?: string | null;
  hasBattery: boolean;
  isActive: boolean;
  batteryLabel: string;
  batteryLow: boolean;
  availability: "Tersedia" | "Dipinjam" | "Maintenance";
}

interface AssetsClientProps {
  rows: AdminAssetRow[];
}

const PAGE_SIZE = 6;

/**
 * Interactive Assets Inventory table matching Fix - Inventaris Aset (Design 1).
 */
export function AssetsClient({ rows }: AssetsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">(
    "ALL"
  );
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportAvail, setExportAvail] = useState<
    "ALL" | "Tersedia" | "Dipinjam" | "Maintenance"
  >("ALL");
  const [exportStatus, setExportStatus] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  useBodyScrollLock(exportOpen);

  useEffect(() => {
    if (!exportOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setExportOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exportOpen]);

  const owners = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.owner.trim()) set.add(r.owner.trim());
    }
    return [...set].sort();
  }, [rows]);

  const counts = useMemo(() => {
    const active = rows.filter((r) => r.isActive).length;
    const battery = rows.filter((r) => r.hasBattery).length;
    const low = rows.filter((r) => r.batteryLow).length;
    return {
      total: rows.length,
      active,
      inactive: rows.length - active,
      battery,
      low,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (ownerFilter !== "ALL" && r.owner !== ownerFilter) return false;
      if (activeFilter === "ACTIVE" && !r.isActive) return false;
      if (activeFilter === "INACTIVE" && r.isActive) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [activeFilter, ownerFilter, query, rows]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const exportRows = useMemo(() => {
    return filtered.filter((a) => {
      if (exportAvail !== "ALL" && a.availability !== exportAvail) return false;
      if (exportStatus === "ACTIVE" && !a.isActive) return false;
      if (exportStatus === "INACTIVE" && a.isActive) return false;
      return true;
    });
  }, [exportAvail, exportStatus, filtered]);

  async function handleExportXlsx() {
    if (exporting) return;
    setExporting(true);
    try {
      await exportStyledXlsx({
        fileName: `kit-digital-aset-${new Date().toISOString().slice(0, 10)}.xlsx`,
        sheetName: "Inventaris Aset",
        title: "Daftar Inventaris Aset Kit Digital — Cretivox",
        subtitle: `Ketersediaan: ${exportAvail === "ALL" ? "Semua" : exportAvail} • Status: ${exportStatus === "ALL" ? "Semua" : exportStatus === "ACTIVE" ? "Aktif" : "Nonaktif"} • Diekspor: ${new Date().toLocaleString("id-ID")} • Total: ${exportRows.length} aset`,
        columns: [
          { header: "No", key: "no", width: 6, align: "center" },
          { header: "Nama Perangkat", key: "name", width: 26 },
          { header: "Keterangan", key: "description", width: 34 },
          { header: "Pemilik / Unit", key: "owner", width: 16, align: "center" },
          { header: "Tipe Daya", key: "power", width: 15, align: "center" },
          { header: "Kondisi Baterai", key: "battery", width: 18, align: "center" },
          { header: "Ketersediaan", key: "availability", width: 15, align: "center" },
          { header: "Status", key: "status", width: 13, align: "center" },
        ],
        rows: exportRows.map((a, idx) => [
          idx + 1,
          a.name,
          a.description || "Perlengkapan Kit Digital",
          a.owner,
          a.hasBattery ? "Pakai Baterai" : "Non-Baterai",
          a.batteryLabel,
          a.availability,
          a.isActive ? "Aktif" : "Nonaktif",
        ]),
        statusColumnIndex: 7,
      });
      setExportOpen(false);
    } finally {
      setExporting(false);
    }
  }

  function handleToggleActive(row: AdminAssetRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleAssetActiveAction(row.id, !row.isActive);
      if (!res.success) {
        setFeedback(res.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(row: AdminAssetRow) {
    if (!window.confirm(`Hapus aset "${row.name}" dari daftar Kit Digital?`)) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteAssetAction(row.id);
      if (!res.success) {
        setFeedback(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Inventaris Aset Kit Digital
          </h1>
          <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
            Kelola perangkat dalam kit, ketersediaan, kondisi baterai, dan status
            aktif aset.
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
            href="/admin/aset/baru"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah Aset</span>
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-danger"
        >
          {feedback}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Total Aset Terdaftar
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Package className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.total}
          </p>
          <p className="mt-1 truncate text-xs font-medium text-accent">
            {owners.join(", ") || "Cretivox"}
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Status Aset Aktif
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.active}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            {counts.inactive} aset nonaktif / maintenance
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">
              Perangkat Pakai Baterai
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Battery className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
            {counts.battery}
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            Wajib charge 100% saat Return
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
            {counts.low}
          </p>
          <p className="mt-1 text-xs font-medium text-danger">
            {counts.low > 0
              ? `${counts.low} unit perlu di-charge penuh`
              : "Semua baterai siap pakai"}
          </p>
        </div>
      </div>

      {/* Assets Table Card */}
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
                placeholder="Cari nama perangkat atau pemilik..."
                aria-label="Cari perangkat"
                className="h-9 w-full rounded-lg border border-border-subtle bg-canvas pr-3 pl-9 text-xs text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none"
              />
            </div>

            <select
              value={ownerFilter}
              onChange={(e) => {
                setOwnerFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter pemilik"
              className="h-9 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="ALL">Semua Pemilik</option>
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: `Semua (${counts.total})` },
                { key: "ACTIVE", label: `Aktif (${counts.active})` },
                { key: "INACTIVE", label: `Nonaktif (${counts.inactive})` },
              ] as const
            ).map((pill) => {
              const active = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setActiveFilter(pill.key);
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
              Belum ada aset yang cocok dengan filter.
            </p>
          ) : (
            pageRows.map((a) => (
              <div key={a.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {a.pictureUrl ? (
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-canvas">
                        <Image
                          src={a.pictureUrl}
                          alt={a.name}
                          width={40}
                          height={40}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                        <Package className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        {a.name}
                      </p>
                      <p className="truncate text-[11px] text-ink-secondary">
                        {a.owner} • {a.hasBattery ? a.batteryLabel : "Non-Baterai"}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={a.availability} />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={a.isActive}
                    disabled={isPending || a.availability === "Dipinjam"}
                    title={
                      a.availability === "Dipinjam"
                        ? "Tidak dapat dinonaktifkan selama barang sedang dipinjam"
                        : undefined
                    }
                    onClick={() => handleToggleActive(a)}
                    className="inline-flex min-h-9 items-center gap-2 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <span
                      className={`inline-flex h-5.5 w-10 items-center rounded-full p-0.5 transition-colors ${
                        a.isActive ? "bg-emerald-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                          a.isActive ? "translate-x-4.5" : "translate-x-0"
                        }`}
                      />
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        a.isActive ? "text-emerald-700" : "text-ink-secondary"
                      }`}
                    >
                      {a.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/aset/${encodeURIComponent(a.id)}`}
                      prefetch={false}
                      className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isPending || a.availability === "Dipinjam"}
                      title={
                        a.availability === "Dipinjam"
                          ? "Tidak dapat dihapus selama barang sedang dipinjam"
                          : undefined
                      }
                      onClick={() => handleDelete(a)}
                      aria-label={`Hapus ${a.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-red-50 text-danger disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold text-ink-secondary">
                <th className="px-5 py-3">Perangkat / Aset</th>
                <th className="px-4 py-3">Pemilik / Unit</th>
                <th className="px-4 py-3">Tipe Daya</th>
                <th className="px-4 py-3">Kondisi Baterai</th>
                <th className="px-4 py-3">Ketersediaan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-secondary"
                  >
                    Belum ada aset yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((a) => (
                  <tr
                    key={a.id}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {a.pictureUrl ? (
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-canvas">
                            <Image
                              src={a.pictureUrl}
                              alt={a.name}
                              width={36}
                              height={36}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                            <Package className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{a.name}</p>
                          <p className="max-w-xs truncate text-[11px] text-ink-secondary">
                            {a.description || "Perlengkapan Kit Digital"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {a.owner}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary">
                      {a.hasBattery ? "Pakai Baterai" : "Non-Baterai"}
                    </td>
                    <td
                      className={`px-4 py-3.5 font-semibold ${
                        a.batteryLow
                          ? "text-danger"
                          : a.hasBattery
                            ? "text-emerald-700"
                            : "text-slate-400"
                      }`}
                    >
                      {a.batteryLabel}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={a.availability} />
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={a.isActive}
                        disabled={isPending || a.availability === "Dipinjam"}
                        title={
                          a.availability === "Dipinjam"
                            ? "Tidak dapat dinonaktifkan selama barang sedang dipinjam"
                            : undefined
                        }
                        onClick={() => handleToggleActive(a)}
                        className="inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <span
                          className={`inline-flex h-5.5 w-10 items-center rounded-full p-0.5 transition-colors ${
                            a.isActive ? "bg-emerald-600" : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                              a.isActive ? "translate-x-4.5" : "translate-x-0"
                            }`}
                          />
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            a.isActive
                              ? "text-emerald-700"
                              : "text-ink-secondary"
                          }`}
                        >
                          {a.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/admin/aset/${encodeURIComponent(a.id)}`}
                          prefetch={false}
                          className="inline-flex min-h-8 items-center gap-1 rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-surface-muted"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          disabled={isPending || a.availability === "Dipinjam"}
                          title={
                            a.availability === "Dipinjam"
                              ? "Tidak dapat dihapus selama barang sedang dipinjam"
                              : undefined
                          }
                          onClick={() => handleDelete(a)}
                          aria-label={`Hapus ${a.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-red-50 text-danger transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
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
            {filtered.length} aset terdaftar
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

      {/* Export Assets Modal */}
      {exportOpen && (
        <div
          onClick={() => setExportOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-assets-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-border-subtle bg-surface shadow-xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Package className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="export-assets-modal-title"
                    className="text-sm font-bold text-ink"
                  >
                    Ekspor Inventaris Aset (.xlsx)
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Filter ketersediaan dan status aset yang ingin diunduh.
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

            <div className="space-y-4 overflow-y-auto p-5">
              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                  Ketersediaan
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: "ALL", label: "Semua" },
                      { key: "Tersedia", label: "Tersedia" },
                      { key: "Dipinjam", label: "Dipinjam" },
                      { key: "Maintenance", label: "Maintenance" },
                    ] as const
                  ).map((opt) => {
                    const active = exportAvail === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setExportAvail(opt.key)}
                        className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border-subtle bg-canvas text-ink-secondary hover:bg-surface-muted"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                  Status Aset
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "ALL", label: "Semua" },
                      { key: "ACTIVE", label: "Aktif" },
                      { key: "INACTIVE", label: "Nonaktif" },
                    ] as const
                  ).map((opt) => {
                    const active = exportStatus === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setExportStatus(opt.key)}
                        className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border-subtle bg-canvas text-ink-secondary hover:bg-surface-muted"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border-subtle bg-canvas px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    exportRows.length > 0 ? "bg-emerald-600" : "bg-slate-400"
                  }`}
                />
                <span className="font-medium tabular-nums text-ink-secondary">
                  {exportRows.length} aset siap diekspor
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
