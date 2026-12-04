const express = require('express');
const pool = require('../db');
const router = express.Router();

function ambilInput(body) {
  return {
    id_buku: String(body.id_buku ?? '').trim().toUpperCase(),
    judul: String(body.judul ?? '').trim(),
    pengarang: String(body.pengarang ?? '').trim(),
    penerbit: String(body.penerbit ?? '').trim(),
    tahun_terbit: String(body.tahun_terbit ?? '').trim(),
    stok: String(body.stok ?? '0').trim()
  };
}
function validasi(b) {
  const err = [];
  if (!/^B\d{3}$/.test(b.id_buku)) err.push('ID buku harus berformat Bxxx, contoh B008.');
  if (!b.judul) err.push('Judul wajib diisi.');
  if (!b.pengarang) err.push('Pengarang wajib diisi.');
  if (b.tahun_terbit && !/^\d+$/.test(b.tahun_terbit)) err.push('Tahun terbit harus berupa angka.');
  if (b.tahun_terbit && /^\d+$/.test(b.tahun_terbit) && Number(b.tahun_terbit) > new Date().getFullYear()) {
    err.push('Tahun terbit tidak boleh melebihi tahun berjalan.');
  }
  if (!/^\d+$/.test(b.stok)) err.push('Stok harus bilangan bulat >= 0.');
  return err;
}
const nilai = (b) => [b.judul, b.pengarang, b.penerbit || null,
  b.tahun_terbit ? Number(b.tahun_terbit) : null, Number(b.stok), b.id_buku];

// READ: tabel mendukung LIMIT/OFFSET 5 baris per halaman. forDropdown mengambil semua buku untuk pilihan pinjam.
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (req.query.forDropdown === '1') {
      let sql = 'SELECT id_buku, judul, stok FROM buku';
      const params = [];
      if (q) { sql += ' WHERE judul LIKE ? OR pengarang LIKE ?'; params.push(`%${q}%`, `%${q}%`); }
      sql += ' ORDER BY judul';
      const [items] = await pool.execute(sql, params);
      return res.json(items);
    }
    const requestedPage = Number.parseInt(req.query.page || '1', 10);
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const where = q ? ' WHERE judul LIKE ? OR pengarang LIKE ?' : '';
    const params = q ? [`%${q}%`, `%${q}%`] : [];
    const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM buku${where}`, params);
    const total = Number(countRows[0].total);
    const limit = 5;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    const [items] = await pool.execute(
      `SELECT * FROM buku${where} ORDER BY id_buku LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ items, page: safePage, totalPages, total });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM buku WHERE id_buku = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  const b = ambilInput(req.body || {}); const errors = validasi(b);
  if (errors.length) return res.status(422).json({ errors });
  try {
    await pool.execute('INSERT INTO buku (judul, pengarang, penerbit, tahun_terbit, stok, id_buku) VALUES (?, ?, ?, ?, ?, ?)', nilai(b));
    res.status(201).json({ message: 'Buku berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ errors: ['ID buku sudah digunakan.'] });
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  const b = ambilInput(req.body || {}); b.id_buku = String(req.params.id).trim().toUpperCase();
  const errors = validasi(b);
  if (errors.length) return res.status(422).json({ errors });
  try {
    const [exists] = await pool.execute('SELECT id_buku FROM buku WHERE id_buku = ?', [req.params.id]);
    if (!exists.length) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    await pool.execute('UPDATE buku SET judul = ?, pengarang = ?, penerbit = ?, tahun_terbit = ?, stok = ? WHERE id_buku = ?', nilai(b));
    res.json({ message: 'Data buku berhasil diperbarui.' });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM buku WHERE id_buku = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    res.json({ message: `Buku ${req.params.id} berhasil dihapus.` });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ errors: ['Buku tidak dapat dihapus karena memiliki riwayat peminjaman.'] });
    next(err);
  }
});

module.exports = router;
