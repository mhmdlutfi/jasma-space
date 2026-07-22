(async () => {
  const user = await JAS.init();
  if (!user) return;

  const cards = [
    { key: 'totalReservation', label: 'Total Reservation', icon: 'fa-calendar-check', cls: 'ico-blue' },
    { key: 'reservationToday', label: 'Reservasi Hari Ini', icon: 'fa-calendar-day', cls: 'ico-orange' },
    { key: 'checkInToday', label: 'Check-In Hari Ini', icon: 'fa-circle-check', cls: 'ico-green' },
    { key: 'totalEmployee', label: 'Total Employee', icon: 'fa-users', cls: 'ico-grey' },
    { key: 'totalSeat', label: 'Total Seat', icon: 'fa-chair', cls: 'ico-blue' },
    { key: 'seatAvailable', label: 'Seat Available', icon: 'fa-square-check', cls: 'ico-green' },
    { key: 'seatOccupied', label: 'Seat Occupied', icon: 'fa-square-xmark', cls: 'ico-grey' },
    { key: 'totalMeetingRoom', label: 'Total Meeting Room', icon: 'fa-users-rectangle', cls: 'ico-blue' },
    { key: 'meetingRoomAvailable', label: 'Meeting Room Available', icon: 'fa-door-open', cls: 'ico-green' },
  ];

  try {
    const { data } = await JAS.api('/dashboard/stats');
    document.getElementById('statCards').innerHTML = cards.map((c) => `
      <div class="col-6 col-md-4 col-xl-3">
        <div class="stat-card">
          <div class="ico ${c.cls}"><i class="fa-solid ${c.icon}"></i></div>
          <div class="lbl">${c.label}</div>
          <div class="val">${data[c.key] ?? 0}</div>
        </div>
      </div>`).join('');
  } catch (e) { JAS.toast('Gagal memuat statistik: ' + e.message, 'error'); }

  try {
    const { data } = await JAS.api('/dashboard/recent');
    const body = document.getElementById('recentBody');
    if (!data.recent.length) {
      body.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada reservasi hari ini.</td></tr>';
    } else {
      body.innerHTML = data.recent.map((r) => `
        <tr>
          <td><code>${JAS.esc(r.code)}</code></td>
          <td>${JAS.esc(r.employee?.fullName || '-')}</td>
          <td>${JAS.esc(r.type)}</td>
          <td>${JAS.esc(r.seat?.code || r.meetingRoom?.name || '-')}</td>
          <td>${JAS.esc(r.session?.name || '-')}</td>
          <td>${JAS.badge(r.status)}</td>
        </tr>`).join('');
    }
    const total = data.byStatus.reduce((s, x) => s + x.count, 0) || 1;
    document.getElementById('statusSplit').innerHTML = data.byStatus.map((s) => `
      <div class="mb-2">
        <div class="d-flex justify-content-between small mb-1"><span>${JAS.badge(s._id)}</span><b>${s.count}</b></div>
        <div class="progress" style="height:7px"><div class="progress-bar" style="width:${Math.round(s.count / total * 100)}%;background:var(--navy-700)"></div></div>
      </div>`).join('') || '<p class="text-muted small">Belum ada data.</p>';
  } catch (e) { /* ignore */ }
})();
