/* Reservation, Co-working seat map, and Meeting Room booking. */
(async () => {
  const user = await JAS.init();
  if (!user) return;
  const page = document.body.dataset.page;
  const today = new Date().toISOString().slice(0, 10);

  const opt = (arr, val, lbl, sel) => arr.map((o) => `<option value="${o[val]}" ${sel === o[val] ? 'selected' : ''}>${JAS.esc(o[lbl] || o.name || o.code)}</option>`).join('');

  async function loadRefs() {
    const [emp, ses, loc] = await Promise.all([
      JAS.api('/master/employee?limit=300'),
      JAS.api('/master/session?limit=50'),
      JAS.api('/master/location?limit=50'),
    ]);
    return { employees: emp.data, sessions: ses.data, locations: loc.data };
  }

  // ---------- Booking modal ----------
  async function bookModal(type, presetId) {
    const refs = await loadRefs();
    const { value: v } = await Swal.fire({
      title: `Booking ${type === 'Seat' ? 'Seat' : 'Meeting Room'}`, width: 600,
      html: `<form id="bf" class="text-start">
        <div class="mb-2"><label class="form-label fw-semibold">Karyawan *</label><select class="form-select" name="employee" required>${opt(refs.employees, '_id', 'fullName')}</select></div>
        <div class="row"><div class="col mb-2"><label class="form-label fw-semibold">Tanggal *</label><input class="form-control" type="date" name="date" value="${today}" required></div>
        <div class="col mb-2"><label class="form-label fw-semibold">Sesi</label><select class="form-select" name="session"><option value="">—</option>${opt(refs.sessions, '_id', 'name')}</select></div></div>
        <div class="mb-2"><label class="form-label fw-semibold">Lokasi</label><select class="form-select" name="location"><option value="">—</option>${opt(refs.locations, '_id', 'name')}</select></div>
        <div id="targetPick"></div>
        <div class="mb-2"><label class="form-label fw-semibold">Catatan</label><textarea class="form-control" name="notes"></textarea></div>
      </form>`,
      didOpen: async () => {
        const av = await JAS.api(`/reservations/availability?type=${type}&date=${today}`);
        const items = av.data.filter((x) => x.available);
        const label = type === 'Seat' ? 'Seat tersedia' : 'Meeting room tersedia';
        const valAttr = type === 'Seat' ? 'seat' : 'meetingRoom';
        document.getElementById('targetPick').innerHTML = `<div class="mb-2"><label class="form-label fw-semibold">${label} *</label><select class="form-select" name="${valAttr}" required>${items.map((i) => `<option value="${i._id}" ${presetId === i._id ? 'selected' : ''}>${JAS.esc(i.code || i.name)}${i.area ? ' · ' + JAS.esc(i.area.name) : ''}</option>`).join('') || '<option value="">(tidak ada yang tersedia)</option>'}</select></div>`;
      },
      showCancelButton: true, confirmButtonText: 'Booking', confirmButtonColor: '#f47b20', focusConfirm: false,
      preConfirm: () => { const fd = new FormData(document.getElementById('bf')); const o = { type }; fd.forEach((val, k) => { if (val) o[k] = val; }); return o; },
    });
    if (!v) return;
    try { const r = await JAS.api('/reservations', { method: 'POST', body: v }); JAS.toast('Reservasi dibuat: ' + r.data.code); render(); }
    catch (e) { Swal.fire({ icon: 'error', title: 'Gagal booking', text: e.message }); }
  }

  async function act(id, action) {
    try {
      if (action === 'cancel') {
        const { value: reason } = await Swal.fire({ title: 'Batalkan reservasi?', input: 'select', inputOptions: { 'Schedule changed': 'Jadwal berubah', 'Meeting cancelled': 'Meeting dibatalkan', 'Wrong booking': 'Salah booking', 'Other': 'Lainnya' }, showCancelButton: true, confirmButtonText: 'Batalkan', confirmButtonColor: '#e05252' });
        if (!reason) return;
        await JAS.api(`/reservations/${id}/cancel`, { method: 'POST', body: { reason } });
        JAS.toast('Reservasi dibatalkan.');
      } else if (action === 'checkin') {
        await JAS.api(`/reservations/${id}/checkin`, { method: 'POST', body: { method: 'Manual' } });
        JAS.toast('Check-in berhasil.');
      } else if (action === 'extend') {
        const { value: t } = await Swal.fire({ title: 'Perpanjang sampai jam?', input: 'text', inputPlaceholder: 'mis. 18:00', showCancelButton: true, confirmButtonText: 'Perpanjang' });
        if (!t) return;
        await JAS.api(`/reservations/${id}/extend`, { method: 'POST', body: { newEndTime: t } });
        JAS.toast('Reservasi diperpanjang.');
      }
      render();
    } catch (e) { JAS.toast('Gagal: ' + e.message, 'error'); }
  }
  window.__resAct = act;

  // ---------- Renderers ----------
  const root = document.getElementById('resRoot');

  async function renderList() {
    root.innerHTML = `<div class="page-head mb-3 d-flex justify-content-between align-items-end flex-wrap gap-2">
      <div><h1>Reservation</h1><p>Kelola seluruh reservasi seat & meeting room.</p></div>
      <div class="btn-group"><button class="btn btn-accent" id="bkSeat"><i class="fa-solid fa-chair me-1"></i>Booking Seat</button><button class="btn btn-navy" id="bkMR"><i class="fa-solid fa-users-rectangle me-1"></i>Booking Room</button></div></div>
      <div class="card p-3"><div class="table-responsive"><table class="table align-middle"><thead><tr><th>Kode</th><th>Karyawan</th><th>Tipe</th><th>Ruang</th><th>Tanggal</th><th>Sesi</th><th>Status</th><th class="text-end">Aksi</th></tr></thead><tbody id="rb"><tr><td colspan="8" class="text-center text-muted py-4">Memuat…</td></tr></tbody></table></div></div>`;
    document.getElementById('bkSeat').onclick = () => bookModal('Seat');
    document.getElementById('bkMR').onclick = () => bookModal('MeetingRoom');
    const { data } = await JAS.api('/reservations?limit=50');
    const rb = document.getElementById('rb');
    if (!data.length) { rb.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Belum ada reservasi.</td></tr>'; return; }
    rb.innerHTML = data.map((r) => {
      const canCI = r.status === 'Confirmed';
      const canCancel = ['Confirmed', 'Checked-In'].includes(r.status);
      return `<tr><td><code>${JAS.esc(r.code)}</code></td><td>${JAS.esc(r.employee?.fullName || '-')}</td><td>${JAS.esc(r.type)}</td>
        <td>${JAS.esc(r.seat?.code || r.meetingRoom?.name || '-')}</td><td>${new Date(r.date).toLocaleDateString('id-ID')}</td><td>${JAS.esc(r.session?.name || '-')}</td><td>${JAS.badge(r.status)}</td>
        <td class="text-end text-nowrap">${canCI ? `<button class="btn btn-sm btn-success me-1" onclick="__resAct('${r._id}','checkin')"><i class="fa-solid fa-check"></i></button>` : ''}
        ${r.status === 'Checked-In' ? `<button class="btn btn-sm btn-outline-primary me-1" onclick="__resAct('${r._id}','extend')"><i class="fa-solid fa-clock"></i></button>` : ''}
        ${canCancel ? `<button class="btn btn-sm btn-outline-danger" onclick="__resAct('${r._id}','cancel')"><i class="fa-solid fa-xmark"></i></button>` : '<span class="text-muted">—</span>'}</td></tr>`;
    }).join('');
  }

  async function renderSeatMap() {
    root.innerHTML = `<div class="page-head mb-3"><h1>Co-working Space</h1><p>Peta seat realtime — klik seat tersedia untuk booking.</p></div>
      <div class="d-flex gap-3 mb-3 small"><span><span class="seat available" style="display:inline-block;width:16px;height:16px"></span> Available</span><span><span class="seat occupied" style="display:inline-block;width:16px;height:16px"></span> Occupied</span><span><span class="seat maintenance" style="display:inline-block;width:16px;height:16px"></span> Maintenance</span></div>
      <div class="card p-3"><div class="seat-map" id="seatMap">Memuat…</div></div>`;
    const { data } = await JAS.api(`/reservations/availability?type=Seat&date=${today}`);
    document.getElementById('seatMap').innerHTML = data.map((s) => {
      const st = s.status === 'Maintenance' ? 'maintenance' : (s.available ? 'available' : 'occupied');
      return `<div class="seat ${st}" title="${JAS.esc(s.code)} · ${JAS.esc(s.area?.name || '')}" ${st === 'available' ? `onclick="__book('${s._id}')"` : ''}>${JAS.esc(s.code)}</div>`;
    }).join('');
  }
  window.__book = (id) => bookModal('Seat', id);

  async function renderMeetingRooms() {
    root.innerHTML = `<div class="page-head mb-3"><h1>Meeting Room</h1><p>Ketersediaan meeting room hari ini.</p></div><div class="row g-3" id="mrGrid">Memuat…</div>`;
    const { data } = await JAS.api(`/reservations/availability?type=MeetingRoom&date=${today}`);
    document.getElementById('mrGrid').innerHTML = data.map((m) => `
      <div class="col-md-6 col-xl-4"><div class="card p-3 h-100">
        <div class="d-flex justify-content-between align-items-start"><div><h5 class="mb-1">${JAS.esc(m.name)}</h5><div class="text-muted small">${JAS.esc(m.room?.name || '')} · Lt.${JAS.esc(m.room?.floor ?? '-')} · Kapasitas ${m.capacity || '-'}</div></div>${JAS.badge(m.available ? 'Available' : 'Occupied')}</div>
        <button class="btn btn-accent btn-sm mt-3" ${m.available ? `onclick="__bookMR('${m._id}')"` : 'disabled'}>${m.available ? 'Booking' : 'Tidak tersedia'}</button>
      </div></div>`).join('') || '<p class="text-muted">Belum ada meeting room.</p>';
  }
  window.__bookMR = (id) => bookModal('MeetingRoom', id);

  function render() {
    if (page === 'coworking') return renderSeatMap();
    if (page === 'meetingroom') return renderMeetingRooms();
    return renderList();
  }
  render();
})();
