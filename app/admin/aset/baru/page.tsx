import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminAssetForm } from "@/components/admin/asset-form";

export const metadata: Metadata = {
  title: "Tambah Aset Baru",
};

export default function AdminNewAssetPage() {
  return (
    <AdminShell active="aset">
      <AdminAssetForm />
    </AdminShell>
  );
}
