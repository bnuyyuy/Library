const tbody = document.querySelector('#tabel-buku tbody');
const form = document.getElementById('form-buku');
const modal = new bootstrap.Modal(document.getElementById('modal-buku'));
const pagination = document.getElementById('paginasi-buku');
const fields = ['id_buku', 'judul', 'pengarang', 'penerbit', 'tahun_terbit', 'stok'];
let modeEdit = false;
let halaman = 1;
let kataKunci = '';

function gambarPagination(data) {
  if (data.totalPages <= 1) { pagination.innerHTML = ''; return; }
  let html = `<li class="page-item ${data.page <= 1 ? 'disabled' : ''}"><button class="page-link" data-page="${data.page - 1}" ${data.page <= 1 ? 'disabled' : ''}>Sebelumnya</button></li>`;
  for (let p = 1; p <= data.totalPages; p++) {
    html += `<li class="page-item ${p === data.page ? 'active' : ''}"><button class="page-link" data-page="${p}">${p}</button></li>`;
  }
  html += `<li class="page-item ${data.page >= data.totalPages ? 'disabled' : ''}"><button class="page-link" data-page="${data.page + 1}" ${data.page >= data.totalPages ? 'disabled' : ''}>Berikutnya</button></li>`;
  pagination.innerHTML = html;
}
async function muatBuku(page = halaman) {
  try {
    halaman = page;
    const data = await api(`/api/buku?page=${halaman}&q=${encodeURIComponent(kataKunci)}`);
    halaman = data.page;
    if (!data.items.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center">Data tidak ditemukan</td></tr>';
    } else {
      tbody.innerHTML = data.items.map((b) => `<tr>
        <td>${escapeHtml(b.id_buku)}</td><td>${escapeHtml(b.judul)}</td><td>${escapeHtml(b.pengarang)}</td>
        <td>${escapeHtml(b.penerbit ?? '-')}</td><td>${escapeHtml(b.tahun_terbit ?? '-')}</td><td>${escapeHtml(b.stok)}</td>
        <td class="text-nowrap"><button class="btn btn-sm btn-warning" data-edit="${escapeHtml(b.id_buku)}">Edit</button>
        <button class="btn btn-sm btn-danger" data-hapus="${escapeHtml(b.id_buku)}">Hapus</button></td></tr>`).join('');
    }
    gambarPagination(data);
  } catch (err) { tampilPesan(err.message, 'danger'); }
}
pagination.addEventListener('click', (e) => {
  const page = Number(e.target.dataset.page);
  if (page > 0) muatBuku(page);
});
document.getElementById('btn-tambah').addEventListener('click', () => {
  modeEdit = false; form.reset(); form.elements.id_buku.readOnly = false;
  document.getElementById('judul-modal').textContent = 'Tambah Buku'; document.getElementById('pesan-modal').innerHTML = ''; modal.show();
});
tbody.addEventListener('click', async (e) => {
  const editId = e.target.dataset.edit; const deleteId = e.target.dataset.hapus;
  try {
    if (editId) {
      const b = await api(`/api/buku/${encodeURIComponent(editId)}`);
      modeEdit = true; fields.forEach((k) => { form.elements[k].value = b[k] ?? ''; });
      form.elements.id_buku.readOnly = true; document.getElementById('judul-modal').textContent = 'Edit Buku';
      document.getElementById('pesan-modal').innerHTML = ''; modal.show();
    } else if (deleteId && confirm(`Hapus buku ${deleteId}?`)) {
      const result = await api(`/api/buku/${encodeURIComponent(deleteId)}`, { method: 'DELETE' });
      tampilPesan(result.message); await muatBuku(halaman);
    }
  } catch (err) { tampilPesan(err.message, 'danger'); }
});
form.addEventListener('submit', async (e) => {
  e.preventDefault(); const body = Object.fromEntries(new FormData(form));
  try {
    const result = modeEdit
      ? await api(`/api/buku/${encodeURIComponent(body.id_buku)}`, { method: 'PUT', body })
      : await api('/api/buku', { method: 'POST', body });
    modal.hide(); tampilPesan(result.message); halaman = modeEdit ? halaman : 1; await muatBuku(halaman);
  } catch (err) { tampilPesan(err.message, 'danger', 'pesan-modal'); }
});
document.getElementById('form-cari').addEventListener('submit', (e) => {
  e.preventDefault(); kataKunci = document.getElementById('input-cari').value.trim(); muatBuku(1);
});
muatBuku();
