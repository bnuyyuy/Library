async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  let body = options.body;
  if (body && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch(url, { ...options, headers, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.errors || ['Terjadi kesalahan.']).join('\n'));
  return data;
}
function escapeHtml(s) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(s ?? '').replace(/[&<>"']/g, (c) => map[c]);
}
function tampilPesan(pesan, tipe = 'success', target = 'pesan') {
  const el = document.getElementById(target);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${escapeHtml(tipe)}">${escapeHtml(pesan).replace(/\n/g, '<br>')}</div>`;
  if (tipe === 'success') setTimeout(() => { el.innerHTML = ''; }, 3500);
}
function hariIni() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
