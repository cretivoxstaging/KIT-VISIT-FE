"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DateRangeCalendarProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onChangeRange: (start: string, end: string) => void;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

function toYmd(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function formatReadable(ymd: string): string {
  if (!ymd) return "—";
  const d = new Date(`${ymd}T00:00:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

/**
 * Interactive visual calendar for picking a start–end date range (`YYYY-MM-DD`).
 */
export function DateRangeCalendar({
  startDate,
  endDate,
  onChangeRange,
}: DateRangeCalendarProps) {
  const initialDate = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [pickingEnd, setPickingEnd] = useState(false);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const list: Array<{ ymd: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        ymd: toYmd(new Date(viewYear, viewMonth, d)),
        day: d,
      });
    }
    return list;
  }, [viewMonth, viewYear]);

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleDayClick(ymd: string) {
    if (!pickingEnd) {
      onChangeRange(ymd, ymd);
      setPickingEnd(true);
      return;
    }

    if (ymd < startDate) {
      onChangeRange(ymd, startDate);
    } else {
      onChangeRange(startDate, ymd);
    }
    setPickingEnd(false);
    setHoverDate(null);
  }

  const effectiveEnd =
    pickingEnd && hoverDate
      ? hoverDate >= startDate
        ? hoverDate
        : startDate
      : endDate;
  const effectiveStart =
    pickingEnd && hoverDate && hoverDate < startDate ? hoverDate : startDate;

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-3.5">
      {/* Selected Range Summary */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs">
        <div>
          <span className="text-[10px] font-medium text-ink-secondary">
            Dari
          </span>
          <p className="font-semibold tabular-nums text-ink">
            {formatReadable(effectiveStart)}
          </p>
        </div>
        <span className="text-ink-secondary">→</span>
        <div className="text-right">
          <span className="text-[10px] font-medium text-ink-secondary">
            Sampai
          </span>
          <p className="font-semibold tabular-nums text-ink">
            {formatReadable(effectiveEnd)}
          </p>
        </div>
      </div>

      {/* Month Header */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Bulan sebelumnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <span className="text-xs font-bold text-ink">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Bulan berikutnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Day Grid */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {DAY_HEADERS.map((dh) => (
          <span
            key={dh}
            className="py-1 text-[10px] font-semibold text-ink-secondary"
          >
            {dh}
          </span>
        ))}

        {cells.map((cell, idx) => {
          if (!cell) {
            return <span key={`empty-${idx}`} className="h-8" />;
          }

          const isStart = cell.ymd === effectiveStart;
          const isEnd = cell.ymd === effectiveEnd;
          const inRange =
            Boolean(effectiveStart && effectiveEnd) &&
            cell.ymd > effectiveStart &&
            cell.ymd < effectiveEnd;

          return (
            <button
              key={cell.ymd}
              type="button"
              onClick={() => handleDayClick(cell.ymd)}
              onMouseEnter={() => {
                if (pickingEnd) setHoverDate(cell.ymd);
              }}
              className={`h-8 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                isStart || isEnd
                  ? "bg-accent font-semibold text-white"
                  : inRange
                    ? "bg-accent-soft font-semibold text-accent"
                    : "text-ink hover:bg-surface-muted"
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <p className="text-center text-[11px] text-ink-secondary">
        {pickingEnd
          ? "Klik tanggal akhir untuk melengkapi rentang."
          : "Klik tanggal awal, lalu klik tanggal akhir."}
      </p>
    </div>
  );
}
