# DESIGN.md — Sistem Kit Digital (`kit-digital`)

## Identity & Mood
Alat operasional internal Cretivox untuk peminjaman dan pengembalian tas/perlengkapan perjalanan (*"TAS CC UNTUK BERPERGIAN"*).
Karakter visual: **Editorial Check-In Desk** — bersih, cepat dipindai, kontras tinggi, terasa seperti formulir operasional fisik yang presisi, bukan template SaaS generik.

## Palette (Crisp Slate & Cobalt)
- **Canvas**: `#F8FAFC` (cool off-white)
- **Surface**: `#FFFFFF` (kartu & input)
- **Surface Muted**: `#F1F5F9` (state hover / area metadata)
- **Ink Primary**: `#0F172A`
- **Ink Secondary**: `#475569`
- **Border Subtle**: `#E2E8F0`
- **Border Interactive**: `#7C8B9E` (memenuhi >= 3:1 non-text contrast)
- **Accent Primary**: `#1D4ED8` (*Deep Cobalt* — aksi primer, fokus keyboard, dan item terpilih; hover `#1E40AF`)
- **Danger / Error**: `#DC2626` (khusus validasi error, penanda wajib `*`, dan aksi hapus)

## Typography
- **Primary & All Text**: `Plus Jakarta Sans` (weights 400, 500, 600, 700), dengan `tabular-nums` untuk angka/tanggal agar tetap sejajar.

## Geometry & Elevation
- Radius terukur: `8px` untuk input & tombol, `12px` untuk kartu utama. Tidak menggunakan bentuk pill seragam pada semua elemen.
- Elevasi datar: kartu menggunakan border `1px` tegas; bayangan hanya dipakai pada dropdown/popover melayang (`NameCombobox`).

## Guardrails (`antislop` During)
- Tanpa gradasi biru-ungu, tanpa *glow*, tanpa *background grid* dekoratif.
- Semua target sentuh interaktif minimal `44px x 44px`.
- Setiap status/error disertai teks + ikon (bukan hanya warna).
- Fokus keyboard (`:focus-visible`) jelas dengan ring kontras tinggi.
