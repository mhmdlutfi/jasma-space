(async () => {
  const user = await JAS.init();
  if (!user) return;
  const root = document.getElementById('auditRoot');
  root.innerHTML = `<div class="page-head mb-3"><h1>Audit Log</h1><p>Jejak seluruh aktivitas pengguna pada sistem.</p></div>
    <div class="card p-3"><div class="table-responsive"><table class="table align-middle"><thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Entity</th><th>Deskripsi</th><th>IP</th></tr></thead><tbody id="ab"><tr><td colspan="6" class="text-center text-muted py-4">Memuat…</td></tr></tbody></table></div>
    <div class="d-flex justify-content-between align-items-center"><small class="text-muted" id="ai"></small><div class="btn-group"><button class="btn btn-outline-secondary btn-sm" id="pv">← Prev</button><button class="btn btn-outline-secondary btn-sm" id="nx">Next →</button></div></div></div>`;
  let page = 1, totalPages = 1;
  async function load() {
    try {
      const { data, pagination } = await JAS.api(`/audit?page=${page}&limit=15`);
      totalPages = pagination.totalPages;
      document.getElementById('ai').textContent = `Halaman ${pagination.page}/${totalPages} · ${pagination.total} entri`;
      const ab = document.getElementById('ab');
      ab.innerHTML = data.length ? data.map((a) => `<tr><td class="text-nowrap">${new Date(a.createdAt).toLocaleString('id-ID')}</td><td>${JAS.esc(a.username)}</td><td><span class="badge bg-light text-dark border">${JAS.esc(a.action)}</span></td><td>${JAS.esc(a.entity || '-')}</td><td>${JAS.esc(a.description || '-')}</td><td class="small text-muted">${JAS.esc(a.ip || '-')}</td></tr>`).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada log.</td></tr>';
    } catch (e) { JAS.toast('Gagal memuat audit: ' + e.message, 'error'); }
  }
  document.getElementById('pv').onclick = () => { if (page > 1) { page--; load(); } };
  document.getElementById('nx').onclick = () => { if (page < totalPages) { page++; load(); } };
  load();
})();
