import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  OverviewClient,
  type OverviewBorrowingRow,
} from "@/components/admin/overview-client";
import type {
  DepartmentShare,
  MonthlyPoint,
} from "@/components/admin/admin-analytics-charts";
import type { BorrowingBadgeStatus } from "@/components/admin/status-badge";
import { getAllBorrowings, getAssets } from "@/lib/api/kit-digital";
import { assetHasBattery } from "@/lib/schemas/asset";
import {
  isBorrowingCompleted,
  isBorrowingPartiallyReturned,
} from "@/lib/schemas/borrowing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Overview",
};

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const DEPT_BAR_CLASSES = [
  "bg-accent",
  "bg-indigo-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-slate-500",
];

function mapBadgeStatus(
  b: Parameters<typeof isBorrowingCompleted>[0]
): BorrowingBadgeStatus {
  if (isBorrowingCompleted(b)) return "Selesai";
  if (isBorrowingPartiallyReturned(b)) return "Sebagian";
  return "Dipinjam";
}

export default async function AdminOverviewPage() {
  const [assetsRes, borrowingsRes] = await Promise.all([
    getAssets({ includeInactive: true }),
    getAllBorrowings(),
  ]);

  const assets = assetsRes.assets;
  const borrowings = borrowingsRes.borrowings;

  const activeAssets = assets.filter((a) => a.isActive !== false);
  const batteryAssetsCount = activeAssets.filter((a) =>
    assetHasBattery(a)
  ).length;

  const borrowedAssetIds = new Set<string>();
  let activeCount = 0;
  let partialCount = 0;
  const lowBatteryNames: string[] = [];

  for (const b of borrowings) {
    if (isBorrowingPartiallyReturned(b)) partialCount++;
    else if (!isBorrowingCompleted(b)) activeCount++;

    if (!isBorrowingCompleted(b)) {
      for (const item of b.assetItems) {
        if (!item.isReturned) {
          borrowedAssetIds.add(item.assetId);
        }
      }
    }

    for (const item of b.assetItems) {
      const cond = (
        item.returnBatteryCondition ||
        item.batteryCondition ||
        ""
      ).toLowerCase();
      if (cond.includes("perlu charge") || cond.includes("low")) {
        if (!lowBatteryNames.includes(item.name)) {
          lowBatteryNames.push(item.name);
        }
      }
    }
  }

  const availableAssetsCount = activeAssets.filter(
    (a) => !borrowedAssetIds.has(a.id)
  ).length;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const monthCounts = new Array<number>(12).fill(0);
  const deptCounts = new Map<string, number>();

  for (const b of borrowings) {
    const parsedDate = new Date(b.createdAt || b.borrowingDate);
    if (!Number.isNaN(parsedDate.getTime())) {
      if (parsedDate.getFullYear() === currentYear) {
        monthCounts[parsedDate.getMonth()] += 1;
      }
    }
    const dept = b.department?.trim() || "Lainnya";
    deptCounts.set(dept, (deptCounts.get(dept) ?? 0) + 1);
  }

  const monthlyData: MonthlyPoint[] = MONTHS_ID.map((m, idx) => ({
    month: m,
    count: monthCounts[idx],
    isCurrent: idx === currentMonth,
  }));

  const totalBorrowings = Math.max(1, borrowings.length);
  const departmentData: DepartmentShare[] = [...deptCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([dept, count], idx) => ({
      department: dept,
      count,
      percent: Math.round((count / totalBorrowings) * 100),
      barClass: DEPT_BAR_CLASSES[idx % DEPT_BAR_CLASSES.length],
    }));

  const rows: OverviewBorrowingRow[] = borrowings.map((b) => ({
    borrowingNumber: b.borrowingNumber,
    borrowerName: b.borrowerName,
    department: b.department,
    contentName: b.contentName ?? "—",
    destination: b.destination ?? "—",
    returnDate: b.returnDate,
    status: mapBadgeStatus(b),
  }));

  return (
    <AdminShell active="overview">
      <OverviewClient
        totalActiveAssets={activeAssets.length}
        batteryAssetsCount={batteryAssetsCount}
        availableAssetsCount={availableAssetsCount}
        activeBorrowedCount={activeCount + partialCount}
        activeCount={activeCount}
        partialCount={partialCount}
        lowBatteryCount={lowBatteryNames.length}
        lowBatteryNames={lowBatteryNames}
        monthlyData={monthlyData}
        departmentData={departmentData}
        year={currentYear}
        rows={rows}
      />
    </AdminShell>
  );
}
