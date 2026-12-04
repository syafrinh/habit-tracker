# Habit Tracker

Dashboard pelacak kebiasaan harian ringan berbasis web (PWA) dengan sinkronisasi realtime menggunakan Supabase dan hosting statis di GitHub Pages.

## Fitur
- Tampilan **Hari ini** dengan centang sekali ketuk dan progress harian
- Streak saat ini & streak terbaik (menghitung hari terjadwal saja)
- Grid 7 hari terakhir (bisa ketuk hari lalu untuk backfill)
- Heatmap bulanan per kebiasaan + tingkat penyelesaian 30 hari
- Tambah, edit, arsip, pulihkan, dan atur urutan kebiasaan
- Jadwal per hari dalam seminggu (Sen–Min)
- Mode gelap otomatis mengikuti sistem
- Sinkronisasi realtime antar perangkat (laptop & Android)

## Setup Supabase
1. Buat project baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor**, lalu jalankan seluruh isi file `supabase/schema.sql`.
3. Buka **Authentication → URL Configuration**, atur **Site URL** menjadi URL GitHub Pages Anda (misalnya `https://syafrinh.github.io/habit-tracker/`).
4. (Opsional) Untuk mempermudah pendaftaran pertama, buka **Authentication → Sign In / Providers → Email**: pastikan **Enable Email provider** tetap **ON**, matikan hanya **Confirm email**, lalu klik **Save**.
5. Salin **Project URL** dan **anon / publishable key** ke `config.js`.

## Pasang di Android (PWA)
1. Buka URL dashboard di Google Chrome Android.
2. Ketuk menu `⋮` → **Tambahkan ke layar utama** (*Add to Home screen*) atau **Install app**.
3. Login dengan email & password yang sama seperti di laptop.
