"use client";

import { useState } from "react";

export interface MonthlyPoint {
  month: string;
  count: number;
  isCurrent: boolean;
}

export interface DepartmentShare {
  department: string;
  count: number;
  percent: number;
  barClass: string;
}

interface AdminAnalyticsChartsProps {
  monthlyData: MonthlyPoint[];
  departmentData: DepartmentShare[];
  year: number;
}

/**
 * Design 8 analytics row integrated into Design 1 Overview:
 * 12-month transaction bar chart on the left, department share progress bars on the right.
 */
export function AdminAnalyticsCharts({
  monthlyData,
  departmentData,
  year,
}: AdminAnalyticsChartsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxCount = Math.max(1, ...monthlyData.map((d) => d.count));

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left: Total Transaksi Kit Digital per Bulan */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 xl:col-span-8">
        <div className="flex min-h-7 items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">
            Total Transaksi Kit Digital per Bulan ({year})
          </h2>
          <span
            aria-live="polite"
            className={`inline-flex h-7 items-center rounded-md bg-accent-soft px-2.5 text-xs font-semibold tabular-nums text-accent transition-opacity duration-150 ${
              hoveredIdx !== null && monthlyData[hoveredIdx]
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            {hoveredIdx !== null && monthlyData[hoveredIdx]
              ? `${monthlyData[hoveredIdx].month}: ${monthlyData[hoveredIdx].count} transaksi`
              : "0 transaksi"}
          </span>
        </div>

        <div className="mt-6 overflow-x-auto pb-1">
          <div className="grid h-48 min-w-[380px] grid-cols-12 items-end gap-2 sm:min-w-0 sm:gap-3">
            {monthlyData.map((item, idx) => {
              const pct = Math.max(8, Math.round((item.count / maxCount) * 100));
              const isHighlighted = item.isCurrent || hoveredIdx === idx;
              return (
                <div
                  key={item.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      style={{ height: `${pct}%` }}
                      title={`${item.month}: ${item.count} transaksi`}
                      className={`w-full max-w-7 rounded-t-md transition-colors ${
                        isHighlighted
                          ? "bg-accent"
                          : "bg-slate-300/80 hover:bg-slate-400"
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-ink-secondary">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right: Porsi Peminjaman per Department */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 xl:col-span-4">
        <h2 className="text-sm font-bold text-ink">
          Porsi Peminjaman per Department
        </h2>

        {departmentData.length === 0 ? (
          <p className="mt-6 text-xs text-ink-secondary">
            Belum ada data peminjaman per departemen.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {departmentData.map((dept) => (
              <div key={dept.department} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">
                    {dept.department}
                  </span>
                  <span className="font-medium tabular-nums text-ink-secondary">
                    {dept.count} visit ({dept.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    style={{ width: `${Math.max(4, dept.percent)}%` }}
                    className={`h-full rounded-full ${dept.barClass}`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
