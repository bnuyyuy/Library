const tbodyPinjam = document.querySelector('#tabel-pinjam tbody');
const filterStatus = document.getElementById('filter-status');
const formPinjam = document.getElementById('form-pinjam');
async function muatPilihan() {
  const [anggota, buku] = await Promise.all([api('/api/anggota'), api('/api/buku?forDropdown=1')]);
  formPinjam.elements.id_anggota.innerHTML = '<option value="">-- pilih anggota --</option>' + anggota.map(a => `<option value="${escapeHtml(a.id_anggota)}">${escapeHtml(a.id_anggota)} - ${escapeHtml(a.nama)}</option>`).join('');
  formPinjam.elements.id_buku.innerHTML = '<option value="">-- pilih buku --</option>' + buku.filter(b => Number(b.stok) > 0).map(b => `<option value="${escapeHtml(b.id_buku)}">${escapeHtml(b.judul)} (stok ${escapeHtml(b.stok)})</option>`).join('');
}
function badgeStatus(p) {
  if (p.status === 'kembali') return '<span class="badge bg-success">kembali</span>';
  if (Number(p.hari_terlambat) > 0) return `<span class="badge bg-danger">terlambat ${escapeHtml(p.hari_terlambat)} hari</span>`;
  return '<span class="badge bg-warning text-dark">dipinjam</span>';
}
async function muatPeminjaman() {
  const data = await api('/api/peminjaman?status=' + encodeURIComponent(filterStatus.value));
  tbodyPinjam.innerHTML = data.length ? data.map(p => `<tr><td>${escapeHtml(p.id_pinjam)}</td><td>${escapeHtml(p.nama)}</td><td>${escapeHtml(p.judul)}</td><td>${escapeHtml(p.tgl_pinjam)}</td><td>${escapeHtml(p.tgl_kembali || '-')}</td><td>${badgeStatus(p)}</td><td class="text-nowrap">${p.status === 'dipinjam' ? `<button class="btn btn-sm btn-primary" data-kembali="${escapeHtml(p.id_pinjam)}">Kembalikan</button>` : ''} <button class="btn btn-sm btn-danger" data-hapus="${escapeHtml(p.id_pinjam)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="7" class="text-center">Belum ada transaksi</td></tr>';
}
async function muatSemua() { try { await Promise.all([muatPilihan(), muatPeminjaman()]); } catch (err) { tampilPesan(err.message, 'danger'); } }
formPinjam.elements.tgl_pinjam.value = hariIni();
formPinjam.addEventListener('submit', async (e) => {
  e.preventDefault(); const body = Object.fromEntries(new FormData(formPinjam));
  try { const result = await api('/api/peminjaman', { method: 'POST', body }); tampilPesan(result.message); formPinjam.reset(); formPinjam.elements.tgl_pinjam.value = hariIni(); await muatSemua(); }
  catch (err) { tampilPesan(err.message, 'danger'); }
});
tbodyPinjam.addEventListener('click', async (e) => {
  const kembali = e.target.dataset.kembali; const hapus = e.target.dataset.hapus;
  try {
    if (kembali) { const result = await api(`/api/peminjaman/${encodeURIComponent(kembali)}/kembali`, { method: 'PATCH' }); tampilPesan(result.message); }
    else if (hapus && confirm('Hapus transaksi ini?')) { const result = await api(`/api/peminjaman/${encodeURIComponent(hapus)}`, { method: 'DELETE' }); tampilPesan(result.message); }
    else return;
    await muatSemua();
  } catch (err) { tampilPesan(err.message, 'danger'); }
});
filterStatus.addEventListener('change', () => muatPeminjaman().catch(err => tampilPesan(err.message, 'danger')));
muatSemua();
