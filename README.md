# T.E.M.U

**Satu undangan, banyak pertemuan.**

T.E.M.U adalah platform undangan digital mandiri untuk berbagai momen: pernikahan, ulang tahun, acara keluarga, keagamaan, hingga acara profesional.

## Tech stack

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS + Lucide React
- Supabase PostgreSQL
- Vercel (deployment)

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env.local`, lalu isi URL project Supabase dan service-role key.
3. Jalankan SQL pada `supabase/schema.sql` melalui Supabase SQL Editor.
4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

5. Buka http://localhost:3000.

## MVP status

- [x] Landing page responsif
- [x] Tiga pilihan template awal
- [x] Form informasi undangan
- [x] API untuk menyimpan dan menerbitkan undangan
- [x] Halaman publik unik di `/i/[slug]`
- [x] Tombol berbagi WhatsApp
- [x] Petunjuk skema database dan environment
- [ ] Live preview sebelum publish
- [ ] QR Code undangan
- [ ] Token privat untuk mengedit undangan
- [ ] Dashboard pemilik undangan dan fitur hapus

## Environment variables

| Variable | Kegunaan |
| --- | --- |
| `SUPABASE_URL` | URL project Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci server untuk operasi database |
| `NEXT_PUBLIC_SITE_URL` | URL publik aplikasi (opsional saat lokal) |

**Security:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada variable berawalan `NEXT_PUBLIC_`, mengirimkannya ke browser, atau meng-commit file `.env.local`. API menggunakan service-role key hanya di sisi server. RLS tetap aktif; pengunjung publik hanya dapat membaca undangan berstatus published.

## Design direction

Modern Local Editorial: forest green, warm ivory, muted gold, dan sage; tipografi editorial; layout lapang; aksen grafis minimal; desain mobile-first.

## Important

Jangan masukkan data pribadi sensitif sampai konfigurasi database, kebijakan akses, dan alur pengelolaan undangan sudah ditinjau.
