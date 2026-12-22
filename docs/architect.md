# Architecture — Sistem Kit Digital (`kit-digital`)

## Overview
Aplikasi Frontend berbasis **Next.js App Router** (TypeScript strict) yang bertindak sebagai antarmuka operasional peminjaman perlengkapan (*Kit Digital*), dengan lapisan *Backend-for-Frontend* (Server Components & Server Actions) untuk menghubungkan dua API eksternal tanpa mengekspos token ke browser.

## Dual-API Pattern
1. **HRIS API** (`HRIS_API_BASE_URL`): Sumber data karyawan (*read-only* pada Tahap 1) untuk pencarian nama (`search name`) dan *auto-fill* `branch` & `department`.
2. **Kit Digital API** (`KIT_DIGITAL_API_BASE_URL`): Sumber data aset/barang (`GET /api/v1/assets`) untuk checklist peminjaman.

## Conventions
- Server Components sebagai default; `'use client'` hanya pada leaf component interaktif (`NameCombobox`, `AssetChecklist`, `BorrowingForm`).
- Semua input dan respons eksternal divalidasi dengan **Zod** di `lib/schemas/`.
- Seluruh mutasi dan *client-triggered server calls* menggunakan Server Actions (`app/actions/`) yang mengembalikan `ActionResponse<T>`.
- Tidak ada barrel files (`index.ts`).
- Tidak ada `<img>` mentah; gunakan `next/image` atau placeholder ikon bila aset tidak memiliki gambar.
