(async () => {
  const user = await JAS.init();
  if (!user) return;
  const root = document.getElementById('reportRoot');
  root.innerHTML = `<div class="page-head mb-3"><h1>Report</h1><p>Ringkasan tren & okupansi reservasi.</p></div>
    <div class="row g-3" id="repCards"></div>
    <div class="row g-3 mt-1">
      <div class="col-lg-6"><div class="card p-3"><h5>Reservasi per Status</h5><div id="byStatus"></div></div></div>
      <div class="col-lg-6"><div class="card p-3"><h5>Top Meeting Room</h5><div id="topRooms"></div></div></div>
    </div>`;
  try {
    const { data } = await JAS.api('/reports/summary');
    document.getElementById('repCards').innerHTML = [
      ['Total Reservasi', data.total ?? 0, 'fa-calendar-check', 'ico-blue'],
      ['Aktif', data.active ?? 0, 'fa-bolt', 'ico-orange'],
      ['Selesai', data.completed ?? 0, 'fa-flag-checkered', 'ico-green'],
      ['Okupansi Seat', (data.occupancy ?? 0) + '%', 'fa-chair', 'ico-grey'],
    ].map((c) => `<div class="col-6 col-xl-3"><div class="stat-card"><div class="ico ${c[3]}"><i class="fa-solid ${c[2]}"></i></div><div class="lbl">${c[0]}</div><div class="val">${c[1]}</div></div></div>`).join('');
    const total = (data.byStatus || []).reduce((s, x) => s + x.count, 0) || 1;
    document.getElementById('byStatus').innerHTML = (data.byStatus || []).map((s) => `<div class="mb-2"><div class="d-flex justify-content-between small mb-1"><span>${JAS.badge(s._id)}</span><b>${s.count}</b></div><div class="progress" style="height:7px"><div class="progress-bar" style="width:${Math.round(s.count / total * 100)}%;background:var(--navy-700)"></div></div></div>`).join('') || '<p class="text-muted small">Belum ada data.</p>';
    document.getElementById('topRooms').innerHTML = (data.topRooms || []).map((r, i) => `<div class="d-flex justify-content-between border-bottom py-2"><span>${i + 1}. ${JAS.esc(r.name || '-')}</span><b>${r.count}x</b></div>`).join('') || '<p class="text-muted small">Belum ada data.</p>';
  } catch (e) { JAS.toast('Gagal memuat report: ' + e.message, 'error'); }
})();
