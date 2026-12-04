require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/buku', require('./src/routes/buku'));
app.use('/api/anggota', require('./src/routes/anggota'));
app.use('/api/peminjaman', require('./src/routes/peminjaman'));

app.use('/api', (req, res) => {
  res.status(404).json({ errors: ['Endpoint tidak ditemukan.'] });
});
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).json({ errors: ['Terjadi kesalahan pada server. Periksa konfigurasi database dan terminal.'] });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
