const express = require('express');
const pool = require('../db');
const router = express.Router();

function inputAnggota(body) {
  return {
    id_anggota: String(body.id_anggota ?? '').trim().toUpperCase(),
    nama: String(body.nama ?? '').trim(),
    alamat: String(body.alamat ?? '').trim(),
    tgl_daftar: String(body.tgl_daftar ?? '').trim()
  };
}
function validasi(a, butuhId = true) {
  const errors = [];
  if (butuhId && !/^A\d{3}$/.test(a.id_anggota)) errors.push('ID anggota harus berformat Axxx, contoh A007.');
  if (!a.nama) errors.push('Nama wajib diisi.');
  if (a.nama.length > 50) errors.push('Nama maksimal 50 karakter.');
  if (a.alamat.length > 100) errors.push('Alamat maksimal 100 karakter.');
  if (a.tgl_daftar && !/^\d{4}-\d{2}-\d{2}$/.test(a.tgl_daftar)) errors.push('Tanggal daftar harus berformat YYYY-MM-DD.');
  return errors;
}

// READ: daftar anggota untuk halaman Anggota dan dropdown pinjam
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota ORDER BY id_anggota');
    res.json(rows);
  } catch (err) { next(err); }
});

// READ: riwayat peminjaman seorang anggota (latihan Bagian 9)
router.get('/:id/peminjaman', async (req, res, next) => {
  try {
    const [anggotaRows] = await pool.execute('SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota WHERE id_anggota = ?', [req.params.id]);
    if (!anggotaRows.length) return res.status(404).json({ errors: ['Anggota tidak ditemukan.'] });
    const [riwayat] = await pool.execute(
      `SELECT p.id_pinjam, b.id_buku, b.judul, p.tgl_pinjam, p.tgl_kembali, p.status
       FROM peminjaman p INNER JOIN buku b ON b.id_buku = p.id_buku
       WHERE p.id_anggota = ? ORDER BY p.tgl_pinjam DESC, p.id_pinjam DESC`,
      [req.params.id]);
    res.json({ anggota: anggotaRows[0], riwayat });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota WHERE id_anggota = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ errors: ['Anggota tidak ditemukan.'] });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  const a = inputAnggota(req.body || {});
  const errors = validasi(a);
  if (errors.length) return res.status(422).json({ errors });
  try {
    if (a.tgl_daftar) {
      await pool.execute('INSERT INTO anggota (id_anggota, nama, alamat, tgl_daftar) VALUES (?, ?, ?, ?)', [a.id_anggota, a.nama, a.alamat || null, a.tgl_daftar]);
    } else {
      await pool.execute('INSERT INTO anggota (id_anggota, nama, alamat, tgl_daftar) VALUES (?, ?, ?, CURDATE())', [a.id_anggota, a.nama, a.alamat || null]);
    }
    res.status(201).json({ message: 'Anggota berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ errors: ['ID anggota sudah digunakan.'] });
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  const a = inputAnggota(req.body || {});
  const errors = validasi(a, false);
  if (errors.length) return res.status(422).json({ errors });
  try {
    const [exists] = await pool.execute('SELECT id_anggota FROM anggota WHERE id_anggota = ?', [req.params.id]);
    if (!exists.length) return res.status(404).json({ errors: ['Anggota tidak ditemukan.'] });
    if (a.tgl_daftar) {
      await pool.execute('UPDATE anggota SET nama = ?, alamat = ?, tgl_daftar = ? WHERE id_anggota = ?', [a.nama, a.alamat || null, a.tgl_daftar, req.params.id]);
    } else {
      await pool.execute('UPDATE anggota SET nama = ?, alamat = ? WHERE id_anggota = ?', [a.nama, a.alamat || null, req.params.id]);
    }
    res.json({ message: 'Data anggota berhasil diperbarui.' });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM anggota WHERE id_anggota = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ errors: ['Anggota tidak ditemukan.'] });
    res.json({ message: 'Anggota berhasil dihapus.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ errors: ['Anggota tidak dapat dihapus karena memiliki riwayat peminjaman.'] });
    next(err);
  }
});

module.exports = router;
