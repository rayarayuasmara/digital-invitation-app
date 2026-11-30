# Checklist Sebelum Rilis

Hal-hal yang **tidak bisa dikerjakan dari kode** dan harus disetel manual.

---

## 1. Supabase → Authentication → URL Configuration

**Wajib.** Tanpa ini, link konfirmasi email dan reset password mengarah ke
`http://localhost:3000` dan gagal untuk semua pengguna sungguhan.

| Field | Isi |
|---|---|
| Site URL | `https://<domain-produksi>` (domain Vercel, tanpa garis miring di akhir) |
| Redirect URLs | `https://<domain-produksi>/**` |
| Redirect URLs | `http://localhost:3000/**` (khusus development) |

Kode auth Next.js mengirim dua tujuan redirect:

| Alur | `emailRedirectTo` |
|---|---|
| Konfirmasi pendaftaran | `<origin>/dashboard` |
| Reset password | `<origin>/reset-password` |

Supabase hanya memakai nilai itu kalau origin-nya ada di daftar Redirect URLs.
Kalau tidak cocok, Supabase diam-diam jatuh ke Site URL.

**Cek:** daftar akun uji baru → email konfirmasi harus menuju domain produksi,
bukan localhost. Lalu coba "Lupa password?" di `/login`.

---

## 2. Konfirmasi email: nyala atau mati?

Cek di Authentication → Providers → Email → *Confirm email*.

| Pilihan | Konsekuensi |
|---|---|
| Mati | Daftar langsung bisa masuk. Risiko: orang mendaftar dengan email milik orang lain |
| Nyala | Perlu klik email. Risiko: email masuk spam dan pengguna tidak bisa masuk |

Kalau dinyalakan, pastikan nomor 1 sudah benar lebih dulu.

---

## 3. Reset password

Uji "Lupa password?" di `/login` terhadap Supabase staging, termasuk tautan
salah, kedaluwarsa, dan sudah dipakai. Masukkan origin preview yang dipakai
ke daftar Redirect URLs staging sebelum menguji.

---

## 4. Nomor WhatsApp

CTA konsultasi custom memakai `NEXT_PUBLIC_CUSTOM_SALES_WHATSAPP` bila diisi.
Alur distribusi undangan memakai nomor pada data tamu, bukan nomor konsultasi.

---

## 5. Uji sebelum deploy

- [ ] Jalankan `SMOKE_APP_URL=http://localhost:3000 npm run test:smoke` terhadap build
      dengan konfigurasi Supabase staging atau fixture. Tes HTTP tidak memvalidasi token ke Supabase.
- [ ] Buka `/<slug>/<token>` dan `/invitation.html?token=…` — keduanya memuat undangan personal.
- [ ] Daftar akun baru → konfirmasi email menuju domain produksi.
- [ ] Login → dashboard hanya menampilkan **Home**, tidak menembus tab lain saat scroll.
- [ ] Tab Acara → tombol share menyalin tautan pratinjau, bukan tautan mati.
- [ ] Akun Free: kuota 30 tamu, badge RayaRayu muncul di undangan.
- [ ] Akun Free: tombol Terbitkan mengisi masa aktif (60 hari / H+7).
- [ ] Tambah tamu ke-31 ditolak dengan pesan upgrade.
- [ ] Tautan pratinjau `/pratinjau/<slug>/<token>` terbuka tanpa login,
      menampilkan "Nama Tamu", dan RSVP-nya mati.
- [ ] Pratinjau tetap bisa dibuka sebelum undangan diterbitkan.
- [ ] Slug dikunci di form Acara setelah undangan terbit.
- [ ] Daftar akun baru: isi nama mempelai → slug → tanggal → undangan jadi.
- [ ] `/login` dan `/register` membuka form yang benar tanpa klik tambahan.
- [ ] Sudah login lalu buka `/login` → langsung dilempar ke `/dashboard`.
- [ ] "Lupa password?" → email masuk → tautan membuka `/reset-password` →
      password baru tersimpan dan langsung masuk dashboard.
- [ ] Tautan reset yang sudah dipakai/kedaluwarsa menampilkan pesan yang jelas,
      bukan halaman kosong.
- [ ] Dua akun staging tidak bisa melihat atau mengubah data acara satu sama lain.
- [ ] Ringkasan publik hanya menampilkan agregat untuk undangan aktif; RPC
      ringkasan lama tidak dapat diakses oleh `anon` atau `authenticated`.
- [ ] Acara baru bisa membuat kode petugas dari menu Akun. Tautan lama berhenti
      berfungsi setelah kode diganti; tautan baru membuka acara yang benar.
- [ ] Di dua perangkat, check-in tamu yang sama menghasilkan satu sukses dan
      satu duplikat. Timestamp pertama tetap, termasuk saat daftar belum diperbarui.
- [ ] Di Safari iOS dan Chrome Android via HTTPS, uji izin kamera, QR fisik,
      pencarian manual, dan pembukaan WhatsApp saat koneksi lambat.

---

## 6. Urutan deploy

1. Uji dari kandidat commit yang sama: `npm ci`, `npm run build`, `npm run typecheck`, dan `npm run lint`.
2. Siapkan Vercel Preview untuk root repo dan Next.js. Pastikan
   `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` tersedia
   di Preview dan menunjuk ke Supabase staging.
3. Terapkan migrasi yang diperlukan di staging, lalu selesaikan checklist
   perangkat. Pastikan frontend lama masih bisa membuka undangan jika rollback;
   cabut akses ringkasan RSVP individual secara permanen.
4. Setelah pengguna menyatakan **aman** dan menyetujui rilis, jadwalkan migrasi
   produksi, promosi kandidat ke `main` dengan `--ff-only`, dan smoke test produksi.
