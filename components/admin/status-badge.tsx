import { AlertCircle, CheckCircle2, Clock } from "lucide-react";

export type BorrowingBadgeStatus = "Dipinjam" | "Sebagian" | "Selesai";

interface StatusBadgeProps {
  status: BorrowingBadgeStatus | "Tersedia" | "Maintenance";
}

const BADGE_STYLES: Record<
  StatusBadgeProps["status"],
  { bg: string; text: string; icon: "clock" | "alert" | "check" }
> = {
  Dipinjam: {
    bg: "bg-accent-soft",
    text: "text-accent",
    icon: "clock",
  },
  Sebagian: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: "alert",
  },
  Selesai: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: "check",
  },
  Tersedia: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: "check",
  },
  Maintenance: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: "alert",
  },
};

/**
 * Operational status pill pairing color with a semantic icon and text label.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = BADGE_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text}`}
    >
      {cfg.icon === "clock" && <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {cfg.icon === "alert" && (
        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      {cfg.icon === "check" && (
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{status}</span>
    </span>
  );
}
