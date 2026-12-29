# Kit Digital — Sistem Peminjaman & Pengembalian Perlengkapan

Aplikasi frontend internal **Cretivox** untuk pencatatan peminjaman (**Visit**), pengecekan kondisi baterai, dan pengembalian (**Return**) perlengkapan Kit Digital, terintegrasi dengan **HRIS API** dan **Kit Digital API**.

## Fitur Utama

- **Beranda (`/`)**
  - Kartu aksi **Visit** & **Return** adaptif sesuai ketersediaan perlengkapan (`available/total tersedia`).
  - Ringkasan peminjaman aktif (**Sedang Dipinjam**) dengan tautan langsung ke detail surat.
- **Form Peminjaman / Visit (`/pinjam`)**
  - Pencarian karyawan real-time dari **HRIS API** (otomatis mengisi `branch`, `department`, dan `borrowerEmail`, menyembunyikan karyawan berstatus `Resign`).
  - Input jadwal pinjam & kembali (`datetime-local`) yang diformat otomatis ke `YYYY-MM-DD, HH:MM WIB` (24 jam).
  - Checklist barang dari **Kit Digital API** dengan filter, pratinjau gambar modal, penguncian barang yang sedang dipinjam (anti *double-booking* di UI & server), serta validasi **Wajib Bawa 1 Kit Lengkap**.
  - Tanda tangan digital (`SignaturePad` canvas responsif, ekspor JPEG) dan upload foto bukti dengan kompresi otomatis (`image/jpeg`).
  - Auto-save draft formulir di `localStorage`.
  - Modal pengecekan kondisi baterai / fisik barang sebelum submit.
- **Pengembalian / Return (`/return` & `/return/[borrowingNumber]`)**
  - Pencarian berdasarkan **Borrowing Number** (`KIT-...`) dengan pengingat cek email kantor.
  - Mendukung pengembalian penuh (`RETURNED`) maupun sebagian (`PARTIALLY_RETURNED`) untuk memproses sisa barang yang belum kembali.
  - Pengingat wajib charge baterai 100%, tanda tangan pengembalian, foto bukti pengembalian, dan modal cek kondisi akhir.
- **Detail Surat (`/surat/[borrowingNumber]`)**
  - Menampilkan ringkasan peminjaman, tombol **Salin ID**, daftar barang lengkap dengan foto & kondisi baterai, bukti peminjaman & pengembalian (bisa diklik untuk perbesar), serta tautan unduh PDF **Surat Peminjaman** & **Surat Pengembalian**.
- **Dashboard Admin (`/admin`)**
  - **Overview (`/admin`)**: 4 KPI operasional real-time, grafik analitik *Total Transaksi per Bulan* & *Porsi Peminjaman per Department*, serta tabel transaksi terbaru dengan pencarian & pagination.
  - **Manajemen Transaksi (`/admin/transaksi`, `/admin/transaksi/baru`, `/admin/transaksi/[borrowingNumber]`, `/admin/transaksi/[borrowingNumber]/return`)**: Filter departemen & status, tombol langsung ke **PDF Pinjam** & **PDF Return**, proses pengembalian langsung di dalam dashboard admin, form transaksi baru dengan penguncian aset `Dipinjam`/`Maintenance` & preview foto PAP, serta ekspor **Excel (`.xlsx`)** dengan filter rentang waktu (*Hari Ini, 3/7/14/30 Hari, Semua, Custom Kalender*) dan status transaksi.
  - **Inventaris Aset (`/admin/aset`, `/admin/aset/baru`, `/admin/aset/[id]`)**: Kelola daftar perangkat dalam kit, toggle status `Aktif`/`Nonaktif` (terkunci otomatis bila barang sedang dipinjam), proteksi hapus barang aktif dipinjam, pratinjau kartu Visit, serta ekspor **Excel (`.xlsx`)** dengan filter ketersediaan & status.
  - **Shell Responsif**: Sidebar desktop dapat diperkecil (*collapsible*), drawer mobile halus dengan *scroll lock*, tampilan kartu mobile (`md:hidden`), footer **CreTech** + hash commit Git otomatis, serta cache TTL 20 detik + *in-flight deduplication* untuk mencegah *rate limit* API.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Actions, Turbopack)
- **UI & Styling**: React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans
- **Validation & Export**: Zod v4, ExcelJS (`.xlsx`)

## Struktur Proyek

```text
kit-digital/
├── app/
│   ├── actions/
│   │   ├── admin.ts                # Server Actions admin (CRUD aset, toggle status, guard aset dipinjam)
│   │   └── borrowing.ts            # Server Actions (HRIS search, create borrowing, lookup, return)
│   ├── admin/
│   │   ├── page.tsx                # Admin Overview (KPI, grafik bulanan & departemen, transaksi terbaru)
│   │   ├── transaksi/              # Daftar transaksi, buat transaksi, detail, proses return & PDF redirect
│   │   └── aset/                   # Daftar inventaris aset, tambah & edit aset
│   ├── pinjam/page.tsx             # Halaman Form Visit
│   ├── return/
│   │   ├── page.tsx                # Pencarian Borrowing Number
│   │   └── [borrowingNumber]/      # Detail & form pengembalian
│   ├── surat/[borrowingNumber]/    # Ringkasan surat & dokumen PDF
│   ├── icon.svg & favicon.ico      # Favicon Cretivox
│   ├── opengraph-image.tsx         # OG image 1200x630
│   ├── globals.css                 # Theme tokens (Crisp Slate & Cobalt) & animasi
│   ├── layout.tsx                  # Root layout, font, metadata
│   └── page.tsx                    # Beranda
├── components/
│   ├── admin/                      # Komponen dashboard admin (shell, charts, date-range calendar, forms, tables)
│   └── ...                         # Komponen portal user (checklist, modal, signature pad, header/footer)
├── lib/
│   ├── api/                        # Client server-side untuk HRIS API & Kit Digital API (cache + dedup)
│   ├── config/env.ts               # Validasi & pembacaan environment variables
│   ├── hooks/                      # useAnimatedPresence, useBodyScrollLock
│   ├── schemas/                    # Zod schemas & helpers (borrowing, asset, employee)
│   └── utils/                      # cn, compressImageFile, exportStyledXlsx
├── docs/                           # Dokumentasi arsitektur & tech spec
└── DESIGN.md                       # Panduan visual & sistem desain
```

## Konfigurasi Environment

Salin `.env.example` menjadi `.env.local` lalu isi nilai yang sesuai:

```bash
cp .env.example .env.local
```

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `USE_DUMMY_MODE` | Opsional | `false` untuk API live, `true` untuk fallback daftar aset dummy lokal |
| `HRIS_API_BASE_URL` | Ya | Base URL HRIS API untuk pencarian data karyawan |
| `HRIS_API_TOKEN` | Ya | Bearer token autentikasi HRIS API |
| `KIT_DIGITAL_API_BASE_URL` | Ya | Base URL Kit Digital API |
| `KIT_DIGITAL_ADMIN_API_KEY` | Ya | Nilai header `X-Admin-Api-Key` untuk autentikasi Kit Digital API |
| `NEXT_PUBLIC_SITE_URL` | Opsional | URL production untuk `metadataBase` Open Graph (default `http://localhost:3000`) |

> Semua kredensial API hanya diakses di sisi server (Server Components & Server Actions) dan tidak pernah diekspos ke client.

## Menjalankan Lokal

```bash
# Install dependencies
bun install

# Jalankan development server
bun run dev

# Typecheck & lint
bunx tsc --noEmit
bun run lint

# Build production
bun run build
bun run start
```

Aplikasi berjalan secara default di `http://localhost:3000`.
