const tbodyAnggota = document.querySelector('#tabel-anggota tbody');
const formAnggota = document.getElementById('form-anggota');
const modalAnggota = new bootstrap.Modal(document.getElementById('modal-anggota'));
const modalRiwayat = new bootstrap.Modal(document.getElementById('modal-riwayat'));
let modeEditAnggota = false;
async function muatAnggota() {
  try {
    const rows = await api('/api/anggota');
    tbodyAnggota.innerHTML = rows.length ? rows.map(a => `<tr><td>${escapeHtml(a.id_anggota)}</td><td>${escapeHtml(a.nama)}</td><td>${escapeHtml(a.alamat || '-')}</td><td>${escapeHtml(a.tgl_daftar)}</td><td class="text-nowrap">
      <button class="btn btn-sm btn-warning" data-edit="${escapeHtml(a.id_anggota)}">Edit</button>
      <button class="btn btn-sm btn-info" data-riwayat="${escapeHtml(a.id_anggota)}">Riwayat</button>
      <button class="btn btn-sm btn-danger" data-hapus="${escapeHtml(a.id_anggota)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="5" class="text-center">Belum ada anggota</td></tr>';
  } catch (err) { tampilPesan(err.message, 'danger'); }
}
document.getElementById('btn-tambah').addEventListener('click', () => {
  modeEditAnggota = false; formAnggota.reset(); formAnggota.elements.id_anggota.readOnly = false;
  document.getElementById('judul-modal').textContent = 'Tambah Anggota'; document.getElementById('pesan-modal').innerHTML = ''; modalAnggota.show();
});
tbodyAnggota.addEventListener('click', async (e) => {
  const editId = e.target.dataset.edit; const deleteId = e.target.dataset.hapus; const historyId = e.target.dataset.riwayat;
  try {
    if (editId) {
      const a = await api(`/api/anggota/${encodeURIComponent(editId)}`); modeEditAnggota = true;
      for (const key of ['id_anggota', 'nama', 'alamat', 'tgl_daftar']) formAnggota.elements[key].value = a[key] ?? '';
      formAnggota.elements.id_anggota.readOnly = true; document.getElementById('judul-modal').textContent = 'Edit Anggota';
      document.getElementById('pesan-modal').innerHTML = ''; modalAnggota.show();
    } else if (historyId) {
      const data = await api(`/api/anggota/${encodeURIComponent(historyId)}/peminjaman`);
      document.getElementById('judul-riwayat').textContent = `Riwayat: ${data.anggota.nama} (${data.anggota.id_anggota})`;
      const isi = document.getElementById('isi-riwayat');
      isi.innerHTML = data.riwayat.length ? `<div class="table-responsive"><table class="table table-bordered"><thead><tr><th>ID Pinjam</th><th>Buku</th><th>Tgl Pinjam</th><th>Tgl Kembali</th><th>Status</th></tr></thead><tbody>${data.riwayat.map(p => `<tr><td>${escapeHtml(p.id_pinjam)}</td><td>${escapeHtml(p.judul)} (${escapeHtml(p.id_buku)})</td><td>${escapeHtml(p.tgl_pinjam)}</td><td>${escapeHtml(p.tgl_kembali || '-')}</td><td>${escapeHtml(p.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Anggota ini belum memiliki riwayat peminjaman.</p>';
      modalRiwayat.show();
    } else if (deleteId && confirm(`Hapus anggota ${deleteId}?`)) {
      const result = await api(`/api/anggota/${encodeURIComponent(deleteId)}`, { method: 'DELETE' }); tampilPesan(result.message); await muatAnggota();
    }
  } catch (err) { tampilPesan(err.message, 'danger'); }
});
formAnggota.addEventListener('submit', async (e) => {
  e.preventDefault(); const body = Object.fromEntries(new FormData(formAnggota));
  try {
    const result = modeEditAnggota
      ? await api(`/api/anggota/${encodeURIComponent(body.id_anggota)}`, { method: 'PUT', body })
      : await api('/api/anggota', { method: 'POST', body });
    modalAnggota.hide(); tampilPesan(result.message); await muatAnggota();
  } catch (err) { tampilPesan(err.message, 'danger', 'pesan-modal'); }
});
muatAnggota();
