"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Package, Upload, X } from "lucide-react";
import { upsertAssetAction } from "@/app/actions/admin";
import { ASSET_OWNER_OPTIONS, type Asset } from "@/lib/schemas/asset";
import { compressImageFile } from "@/lib/utils/compress-image";

interface AdminAssetFormProps {
  existingAsset?: Asset;
  isCurrentlyBorrowed?: boolean;
}

/**
 * Create/Edit Asset form matching Fix - Inventaris Aset CREATE/EDIT (Design 1).
 */
export function AdminAssetForm({
  existingAsset,
  isCurrentlyBorrowed = false,
}: AdminAssetFormProps) {
  const router = useRouter();
  const isEdit = Boolean(existingAsset);

  const [name, setName] = useState(existingAsset?.name ?? "");
  const [owner, setOwner] = useState(existingAsset?.owner ?? "Cretivox");
  const [description, setDescription] = useState(
    existingAsset?.description ?? ""
  );
  const [hasBattery, setHasBattery] = useState(
    existingAsset?.hasBattery ?? true
  );
  const [isActive, setIsActive] = useState(existingAsset?.isActive ?? true);

  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    existingAsset?.pictureUrl ?? null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    setErrorMsg(null);
    const compressed = await compressImageFile(file);
    setPictureFile(compressed);
    setPreviewUrl(URL.createObjectURL(compressed));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("Nama aset wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (existingAsset?.id) {
        fd.append("id", existingAsset.id);
      }
      fd.append("name", name.trim());
      fd.append("owner", owner);
      fd.append("description", description.trim());
      fd.append("hasBattery", String(hasBattery));
      fd.append("isActive", String(isActive));
      if (pictureFile) {
        fd.append("picture", pictureFile);
      }

      const res = await upsertAssetAction(fd);
      if (!res.success) {
        setErrorMsg(res.error);
        return;
      }

      router.push("/admin/aset");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan aset.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header */}
      <div className="space-y-1.5">
        <Link
          href="/admin/aset"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Inventaris Aset</span>
        </Link>

        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {isEdit
              ? "Edit Aset Kit Digital"
              : "Tambah / Edit Aset Kit Digital"}
          </h1>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Aset berstatus aktif otomatis masuk ke daftar wajib bawa saat
            Visit.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMsg}
        </div>
      )}

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Form Card */}
        <div className="space-y-4 rounded-xl border border-border-subtle bg-surface p-5 xl:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="asset-name"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Nama Aset <span className="text-danger">*</span>
              </label>
              <input
                id="asset-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: iPhone 16 Pro"
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="asset-owner"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Pemilik / Unit <span className="text-danger">*</span>
              </label>
              <select
                id="asset-owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {ASSET_OWNER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="asset-desc"
              className="mb-1.5 block text-xs font-semibold text-ink"
            >
              Keterangan &amp; Kelengkapan
            </label>
            <textarea
              id="asset-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Termasuk 2 baterai cadangan, kabel USB-C, dan pouch pelindung"
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {/* Photo Upload */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink">
              Unggah Foto Aset
            </span>
            {previewUrl ? (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-3.5">
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                    <Image
                      src={previewUrl}
                      alt={name || "Preview aset"}
                      width={56}
                      height={56}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {pictureFile?.name || "Foto aset tersimpan"}
                    </p>
                    <label className="mt-1 inline-block cursor-pointer text-[11px] font-semibold text-accent hover:underline">
                      Ganti foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleFileSelect(e.target.files?.[0] ?? null)
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPictureFile(null);
                    setPreviewUrl(null);
                  }}
                  aria-label="Hapus foto"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-canvas px-4 py-7 text-center transition-colors hover:border-accent">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-ink">
                  Unggah Foto Aset
                </span>
                <span className="text-[11px] text-ink-secondary">
                  Klik atau seret gambar JPG, PNG, WEBP — otomatis dikompresi
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleFileSelect(e.target.files?.[0] ?? null)
                  }
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Perangkat Menggunakan Baterai
                </p>
                <p className="text-[11px] text-ink-secondary">
                  Jika aktif, wajib cek baterai saat Visit dan charge 100% saat
                  Return.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={hasBattery}
                onClick={() => setHasBattery((v) => !v)}
                className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  hasBattery ? "bg-accent" : "bg-slate-300"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white transition-transform ${
                    hasBattery ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-ink">Status Aset</p>
                <p className="text-[11px] text-ink-secondary">
                  {isCurrentlyBorrowed
                    ? "Sedang dipinjam — status tidak dapat dinonaktifkan hingga barang dikembalikan."
                    : "Aset aktif dapat dipinjam dan tampil di formulir peminjaman. Nonaktifkan jika sedang rusak atau servis."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                disabled={isCurrentlyBorrowed}
                onClick={() => setIsActive((v) => !v)}
                className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                  isActive ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white transition-transform ${
                    isActive ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Link
              href="/admin/aset"
              className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-muted"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isEdit ? "Simpan Perubahan" : "Simpan Aset"}</span>
            </button>
          </div>
        </div>

        {/* Right Live Preview Card */}
        <aside className="space-y-4 xl:col-span-4">
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-5">
            <h2 className="text-sm font-bold text-ink">
              Pratinjau di Checklist Visit
            </h2>

            <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-accent-soft/50 p-3.5">
              {previewUrl ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                  <Image
                    src={previewUrl}
                    alt={name || "Preview"}
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-xs">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">
                  {name.trim() || "Nama Perangkat"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                    {owner}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      hasBattery
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-surface-muted text-ink-secondary"
                    }`}
                  >
                    {hasBattery ? "Pakai Baterai" : "Non-Baterai"}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary">
              Catatan Operasional: Karena peminjaman Kit Digital bersifat 1 kit
              lengkap, aset baru berstatus aktif akan langsung masuk ke daftar
              wajib bawa saat Visit.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
