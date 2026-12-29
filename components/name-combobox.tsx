"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Loader2, Search } from "lucide-react";
import { searchEmployeesAction } from "@/app/actions/borrowing";
import type { Employee } from "@/lib/schemas/employee";
import { cn } from "@/lib/utils";

interface NameComboboxProps {
  value: string;
  onChangeValue: (nextName: string) => void;
  onSelectEmployee: (employee: Employee) => void;
  selectedEmployeeId?: string;
  initialEmployees?: Employee[];
  initialError?: string;
  error?: string;
  hideLabel?: boolean;
  compact?: boolean;
}

/**
 * Searchable employee name input backed by preloaded HRIS directory (instant filter)
 * with Server Action fallback when directory is not preloaded.
 */
export function NameCombobox({
  value,
  onChangeValue,
  onSelectEmployee,
  selectedEmployeeId,
  initialEmployees = [],
  initialError,
  error,
  hideLabel = false,
  compact = false,
}: NameComboboxProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<Employee[]>([]);
  const [apiError, setApiError] = useState<string | null>(initialError ?? null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const hasPreloaded = initialEmployees.length > 0;

  const localResults = useMemo(() => {
    if (!hasPreloaded) return [];
    const trimmed = value.trim().toLowerCase();
    if (trimmed.length < 2) return [];
    return initialEmployees
      .filter((emp) => emp.name.toLowerCase().includes(trimmed))
      .slice(0, 20);
  }, [hasPreloaded, initialEmployees, value]);

  const results = hasPreloaded ? localResults : remoteResults;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (hasPreloaded) return;

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setApiError(null);

      const res = await searchEmployeesAction(trimmed);
      if (cancelled) return;

      setIsLoading(false);
      if (!res.success) {
        setRemoteResults([]);
        setApiError(res.error);
        return;
      }

      setRemoteResults(res.data);
      setActiveIndex(res.data.length > 0 ? 0 : -1);
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasPreloaded, value]);

  function handleSelect(employee: Employee) {
    onSelectEmployee(employee);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }

    if (!isOpen) return;

    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      }
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      handleSelect(results[activeIndex]);
    }
  }

  const showDropdown = isOpen && value.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative">
      {!hideLabel && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-ink"
        >
          Nama Peminjam <span className="text-danger">*</span>
        </label>
      )}

      <div className={cn("relative", !hideLabel && "mt-2")}>
        <Search
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-secondary",
            compact ? "left-3 h-3.5 w-3.5" : "left-3.5 h-4 w-4"
          )}
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 && results[activeIndex]
              ? `${listboxId}-opt-${results[activeIndex].id}`
              : undefined
          }
          value={value}
          onChange={(e) => {
            const nextValue = e.target.value;
            onChangeValue(nextValue);
            setIsOpen(true);
            if (nextValue.trim().length < 2) {
              setRemoteResults([]);
              setApiError(initialError ?? null);
              setIsLoading(false);
            } else if (hasPreloaded) {
              setActiveIndex(0);
            }
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Cari nama karyawan..."
          autoComplete="off"
          className={cn(
            "w-full rounded-lg border bg-surface text-ink placeholder:text-ink-secondary/70",
            compact
              ? "h-10 py-2 pr-9 pl-8.5 text-xs"
              : "min-h-11 py-2.5 pr-10 pl-10 text-sm",
            error ? "border-danger" : "border-border-strong"
          )}
        />
        {isLoading && (
          <Loader2
            className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-ink-secondary"
            aria-label="Mencari karyawan"
          />
        )}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-lg border border-border-strong bg-surface shadow-lg"
        >
          {isLoading && results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-ink-secondary">
              Mencari data karyawan...
            </div>
          ) : apiError ? (
            <div className="flex items-start gap-2.5 px-4 py-3 text-xs text-danger">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{apiError}</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-ink-secondary">
              Nama tidak ditemukan.
            </div>
          ) : (
            results.map((emp, idx) => {
              const isSelected = selectedEmployeeId === emp.id;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={emp.id}
                  id={`${listboxId}-opt-${emp.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(emp)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5 text-left text-sm last:border-b-0",
                    isActive ? "bg-surface-muted" : "hover:bg-surface-muted/60"
                  )}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">
                      {emp.name}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-ink-secondary">
                      {emp.branch || "-"} / {emp.department || "-"}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
