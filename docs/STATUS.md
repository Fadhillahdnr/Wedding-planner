# STATUS (jujur)

## Selesai
Login tanpa pendaftaran publik; onboarding; undangan pasangan; anggaran (kategori, item, pembayaran, dana, tabungan);
timeline + template + ubah Hari H dengan pratinjau; vendor (slot, kandidat, skor, pertemuan, perbandingan, pilih vendor);
dashboard; pengaturan; seeder demo (dev saja); 102 test Pest di PostgreSQL (termasuk IDOR); CI PostgreSQL; `composer audit` & `npm audit` bersih.

## Our Little World (docs/OUR_LITTLE_WORLD.md)
Selesai & diuji (Pest, 128 lulus): landing publik `/`, Kenangan (foto lewat Cloudinary privat), Catatan (privat/bersama + tanggal buka, dipaksa di server), countdown hidup, hero dashboard.
Kode selesai tetapi **belum dilihat di browser**: dunia 3D (lihat `docs/WORLD_3D.md`).
Keputusan: Hari H tetap `date` (aturan AGENTS.md), bukan datetime; palet pastel hanya untuk landing & dunia 3D, halaman fungsional tetap memakai token MASTER.md.
Foto dan **video** di Kenangan: unggah HEIC/MOV dengan kompresi di browser (`resources/js/lib/compress-media.ts`), pemutar video, sampul video; ada test (fake). Alur sungguhan ke Cloudinary belum diuji (lihat "Sebagian").
Belum: audio di Kenangan, tag/kategori kenangan, notifikasi, sidebar (navigasi tetap top bar + bottom bar), Vitest/axe.

## Data pribadi (seeder)
`database/seeders/ReginaPadilSeeder.php`: memasukkan rencana pernikahan dari dokumen pribadi (anggaran, sumber dana, tugas) ke workspace pengguna. Dijalankan manual: `PLAN_OWNER_EMAIL=... php artisan db:seed --class=ReginaPadilSeeder`; idempotent. **Belum ada test**, dan belum dijalankan terhadap DB sungguhan. Angka berasal dari dokumen, bukan dari kode.

## Landing sinematik (docs/LANDING_CINEMATIC.md)
Selesai dan dilihat di browser (desktop + mobile 390): video `public/videos/our-little-world.mp4` sebagai stage sticky, video ber-scrub mengikuti scroll, (GSAP ScrollTrigger), 6 adegan.
Video disajikan scrub (all-intra + route berdukungan Range). Belum: uji reduced motion/tablet/Safari/jaringan lambat.

## Timeline sebagai kalender (2026-12-12)
Tab Kalender (sekarang tampilan awal) punya skala **Tahun / Bulan / Hari**. Tahun: 12 bulan mini dengan titik pada tanggal bertugas; Bulan: grid dengan judul tugas (titik di ponsel); Hari: strip pekan + daftar tugas + tambah tugas di tanggal itu. Di bawah kalender ada **Keterangan** yang ikut periode yang dilihat (semua tanggal bertugas, dikelompokkan per bulan di skala Tahun). Hari H ditandai lingkaran penuh + baris khusus "Hari pernikahan …" (seperti tanggal merah); bila baru bulan perkiraan, hanya ada catatan, tanpa penanda tanggal.
Kode: `components/timeline/calendar-view.tsx`, `lib/calendar.ts`; `TaskController@index` mengirim prop `wedding` (`date`, `estimated_month`, `couple`). Form "Tambah tugas" di atas halaman hanya tampil di Roadmap dan Fokus; di Kalender lewat tombol "Tambah tugas" (membuka tampilan Hari).
Diverifikasi: tsc, eslint, prettier, pint, Pest (136 lulus), dan dilihat di Chromium (desktop dan 390 px, mode gelap) dengan data DemoSeeder di DB uji. Belum: mode terang, tablet, Safari, uji keyboard/axe otomatis. Belum ada tugas lain (pembayaran, pertemuan vendor) di kalender; hanya tugas timeline dan Hari H.

## Sebagian
- Cloudinary: foto pertemuan, dokumen kandidat, serta foto/video Kenangan selesai dan diuji dengan fake; **belum diverifikasi ke Cloudinary sungguhan** (termasuk alur HEIC/MOV) — jalankan `php artisan media:check`, lalu coba unggah satu MOV dan satu HEIC dari UI.
- Angka jumlah test (102 / 128) di dokumen ini berasal dari sebelum commit media. Dihitung ulang 2026-12-12: 136 lulus.
- Satu Playwright smoke test (`tests/e2e/smoke.spec.ts`) lulus lokal terhadap server dev + Chromium yang sudah ada (`E2E_CHROMIUM`); **belum masuk CI**. Belum ada Vitest/axe.
- Tinjauan visual dilakukan (lihat PROGRESS.md); pemeriksaan keyboard/axe belum otomatis.

## Belum
- Moodboard dan dokumen umum (selain penawaran kandidat).
- Fase 2/3: pengingat pembayaran, ekspor `.ics`/CSV/PDF, PWA, daftar tamu, ekspor semua data, hapus workspace.
- 2FA (starter kit tanpa Fortify); header keamanan/CSP.
- Template tabel `task_templates` diganti konstanta PHP.

## Risiko
Kredensial DB & Cloudinary sempat terekspos di chat → rotasi. Belum diuji terhadap Supabase sungguhan selain `migrate:fresh`.
