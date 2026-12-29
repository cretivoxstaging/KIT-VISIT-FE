# Technical Specification — Sistem Kit Digital (Tahap 1)

## Scope Tahap 1
Mencakup alur dari halaman awal (`/`) hingga Form Peminjaman (`/pinjam`), serta placeholder rute `/return` untuk Tahap 2.

## Routes
- `/`: Tampilan Awal `"TAS CC UNTUK BERPERGIAN"` dengan tombol **Pinjam** (`/pinjam`) dan **Return** (`/return`).
- `/pinjam`: Form Peminjaman:
  - `Nama` (searchable combobox via HRIS API) → mengisi otomatis `Branch` dan `Department`.
  - `Date` (tanggal pinjam) dan `Return Date` (tanggal kembali, wajib `>= Date`).
  - `Checklist Barang` (daftar aset dari Kit Digital API `GET /api/v1/assets`).
  - `Submit` → validasi Zod via Server Action dan menampilkan ringkasan tervalidasi.
- `/return`: Placeholder Tahap 2.

## Environment Variables
Lihat `.env.example` untuk daftar variabel server-side (`HRIS_API_BASE_URL`, `HRIS_API_TOKEN`, `KIT_DIGITAL_API_BASE_URL`, `KIT_DIGITAL_ADMIN_API_KEY`).
