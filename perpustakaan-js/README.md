# Sistem Informasi Perpustakaan — Node.js + Express

Project ini mengikuti struktur Bagian 6 materi Praktikum Basis Data dan menyertakan latihan JavaScript yang relevan: CRUD Anggota, pagination buku 5 baris, validasi tahun terbit, batas tiga peminjaman aktif, serta endpoint riwayat anggota.

## Struktur

```text
perpus-js/
├── package.json
├── .env.example
├── .gitignore
├── server.js
├── src/
│   ├── db.js
│   └── routes/
│       ├── buku.js
│       ├── anggota.js
│       └── peminjaman.js
└── public/
    ├── index.html
    ├── anggota.html
    ├── peminjaman.html
    ├── css/style.css
    └── js/
        ├── api.js
        ├── buku.js
        ├── anggota.js
        └── peminjaman.js
```

## Prasyarat

- Node.js versi LTS (disarankan 20 atau lebih baru) dan npm.
- MySQL/MariaDB aktif, misalnya melalui XAMPP.
- Database `db_perpustakaan` sudah dibuat dari skrip SQL materi dan berisi tabel `anggota`, `buku`, serta `peminjaman`.

## Menjalankan di Windows / VS Code

1. Ekstrak ZIP ini dan buka folder `perpus-js-lengkap` di VS Code.
2. Buka **Terminal → New Terminal** dan pastikan lokasinya folder project ini.
3. Periksa Node/npm:

   ```powershell
   node --version
   npm --version
   ```

4. Buat file konfigurasi lokal `.env` dari contoh:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Buka `.env`. Sesuaikan konfigurasi dengan MySQL lokalmu. Contoh XAMPP dengan root tanpa password:

   ```text
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=db_perpustakaan
   ```

6. Instal dependensi:

   ```powershell
   npm install
   ```

7. Nyalakan MySQL di XAMPP, kemudian jalankan server:

   ```powershell
   npm start
   ```

   Alternatif mode pengembangan dengan restart saat file berubah:

   ```powershell
   npm run dev
   ```

8. Buka di browser:
   - Buku: http://localhost:3000/
   - Anggota: http://localhost:3000/anggota.html
   - Peminjaman: http://localhost:3000/peminjaman.html

Biarkan terminal server tetap terbuka selama aplikasi digunakan. Untuk menghentikannya, tekan `Ctrl+C` di terminal.

## Fitur

- Buku: daftar, pencarian judul/pengarang, tambah, edit, hapus, validasi ID `Bxxx`, tahun terbit tidak melebihi tahun berjalan, dan pagination 5 baris menggunakan `LIMIT`/`OFFSET`.
- Anggota: daftar, tambah, edit, hapus; ID `Axxx`; nama wajib diisi; tanggal daftar otomatis hari ini jika dikosongkan; anggota dengan riwayat tidak dapat dihapus.
- Riwayat anggota: `GET /api/anggota/:id/peminjaman`.
- Peminjaman: daftar dengan `JOIN`, filter status, catat peminjaman, pengembalian, hapus transaksi, jaga stok dengan transaksi database, dan batas maksimal 3 peminjaman aktif per anggota.

## Endpoint API utama

- `GET /api/buku?page=1&q=` — daftar buku berpaginasi.
- `GET /api/buku?forDropdown=1` — daftar buku untuk dropdown peminjaman.
- `GET /api/buku/:id`, `POST /api/buku`, `PUT /api/buku/:id`, `DELETE /api/buku/:id`.
- `GET /api/anggota`, `GET /api/anggota/:id`, `POST /api/anggota`, `PUT /api/anggota/:id`, `DELETE /api/anggota/:id`.
- `GET /api/anggota/:id/peminjaman` — detail anggota serta riwayat pinjam.
- `GET /api/peminjaman?status=dipinjam`, `POST /api/peminjaman`, `PATCH /api/peminjaman/:id/kembali`, `DELETE /api/peminjaman/:id`.

## Mengunggah ke GitHub

Jangan unggah folder `node_modules` atau file `.env`. File `.gitignore` sudah mengabaikan keduanya. Unggah source project, `package.json`, dan `.env.example` (tanpa password rahasia). Jumlah file source project ini kurang dari 100, jadi dapat diunggah melalui halaman Upload files GitHub tanpa menyertakan dependensi yang terpasang di komputer.

## Pengujian penting

1. Buka halaman Buku: data awal seharusnya memuat 5 baris pada halaman pertama dan sisa buku pada halaman berikutnya.
2. Cari `munir` dan periksa apakah hasil pencarian terfilter.
3. Tambah buku dengan tahun lebih besar dari tahun berjalan; server harus menolak.
4. Tambah anggota baru dan biarkan tanggal daftar kosong; tanggal hari ini seharusnya dipakai.
5. Coba hapus anggota yang memiliki riwayat; server harus menolak.
6. Anggota yang sudah memiliki 3 transaksi `dipinjam` harus ditolak saat membuat transaksi keempat.
7. Buka daftar anggota, klik **Riwayat** dan periksa hasil endpoint riwayat.

Catatan: aplikasi memerlukan koneksi ke database lokal agar tampilan berisi data. Halaman laporan Soal 1c, 1e, dan 1j belum dibuat karena pertanyaan dari lembar latihan Kasus 1 tidak tercantum dalam materi yang tersedia.
