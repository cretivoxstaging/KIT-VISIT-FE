import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { ReturnLookupForm } from "@/components/return-lookup-form";

export const metadata: Metadata = {
  title: "Pengembalian Barang",
  description:
    "Masukkan nomor surat peminjaman untuk memproses pengembalian perlengkapan Kit Digital Cretivox.",
};

export default function ReturnPage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="return" />

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <section className="rounded-xl border border-border-subtle bg-surface">
          <header className="border-b border-border-subtle px-6 py-5 sm:px-8">
            <h1 className="text-xl font-bold tracking-tight text-ink">
              Pengembalian Barang
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Masukkan nomor peminjaman yang tertera pada Surat Peminjaman.
            </p>
          </header>

          <div className="space-y-5 px-6 py-6 sm:px-8">
            <ReturnLookupForm />

            <div className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-surface-muted/60 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
              <Mail
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                Lupa nomor peminjaman? Cek <strong>email kantor</strong> kamu
                untuk melihat Surat Peminjaman (PDF) yang berisi kode{" "}
                <span className="font-mono font-medium text-ink">KIT-...</span>.
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
