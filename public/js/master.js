/* Generic Master Data CRUD engine (search, pagination, validation, confirm delete). */
(async () => {
  const user = await JAS.init();
  if (!user) return;

  const resource = document.body.dataset.resource;
  const canWrite = ['Admin Master Data', 'Admin JASMAR Space'].includes(user.role);

  // ---- Field/column config per resource ----
  const T = (v) => ({ type: 'text', ...v });
  const CONFIG = {
    employee: { title: 'Employee', columns: [['employeeCode', 'Kode'], ['fullName', 'Nama'], ['email', 'Email'], ['department', 'Departemen'], ['position', 'Jabatan']],
      fields: [T({ name: 'employeeCode', label: 'Kode Karyawan', required: true }), T({ name: 'fullName', label: 'Nama Lengkap', required: true }), T({ name: 'email', label: 'Email', type: 'email', required: true }), T({ name: 'phone', label: 'Telepon' }), T({ name: 'department', label: 'Departemen' }), T({ name: 'position', label: 'Jabatan' }), { name: 'location', label: 'Lokasi', type: 'ref', ref: 'location', display: 'name' }] },
    user: { title: 'User', columns: [['username', 'Username'], ['email', 'Email'], ['role', 'Role', (r) => r.role?.name], ['employee', 'Karyawan', (r) => r.employee?.fullName], ['isActive', 'Aktif', (r) => (r.isActive ? 'Ya' : 'Tidak')]],
      fields: [T({ name: 'username', label: 'Username', required: true }), T({ name: 'email', label: 'Email', type: 'email', required: true }), T({ name: 'password', label: 'Password', type: 'password', hint: 'Kosongkan saat edit bila tidak diubah' }), { name: 'employee', label: 'Karyawan', type: 'ref', ref: 'employee', display: 'fullName', required: true }, { name: 'role', label: 'Role', type: 'ref', ref: 'role', display: 'name', required: true }] },
    role: { title: 'Role', columns: [['name', 'Nama'], ['description', 'Deskripsi']],
      fields: [T({ name: 'name', label: 'Nama Role', required: true }), T({ name: 'description', label: 'Deskripsi', type: 'textarea' })] },
    location: { title: 'Location', columns: [['code', 'Kode'], ['name', 'Nama'], ['city', 'Kota'], ['address', 'Alamat']],
      fields: [T({ name: 'code', label: 'Kode', required: true }), T({ name: 'name', label: 'Nama Lokasi', required: true }), T({ name: 'city', label: 'Kota' }), T({ name: 'address', label: 'Alamat', type: 'textarea' })] },
    room: { title: 'Room', columns: [['code', 'Kode'], ['name', 'Nama'], ['location', 'Lokasi', (r) => r.location?.name], ['floor', 'Lantai'], ['type', 'Tipe']],
      fields: [T({ name: 'code', label: 'Kode', required: true }), T({ name: 'name', label: 'Nama Ruang', required: true }), { name: 'location', label: 'Lokasi', type: 'ref', ref: 'location', display: 'name', required: true }, T({ name: 'floor', label: 'Lantai', type: 'number' }), { name: 'type', label: 'Tipe', type: 'select', options: ['Coworking', 'Meeting', 'Mixed'] }] },
    area: { title: 'Area', columns: [['code', 'Kode'], ['name', 'Nama'], ['room', 'Ruang', (r) => r.room?.name], ['zoneType', 'Zona'], ['capacity', 'Kapasitas']],
      fields: [T({ name: 'code', label: 'Kode', required: true }), T({ name: 'name', label: 'Nama Area', required: true }), { name: 'room', label: 'Ruang', type: 'ref', ref: 'room', display: 'name', required: true }, { name: 'zoneType', label: 'Zona', type: 'select', options: ['Quiet', 'Collaborative', 'Focus', 'Open'] }, T({ name: 'capacity', label: 'Kapasitas', type: 'number' })] },
    seat: { title: 'Seat', columns: [['code', 'Kode'], ['area', 'Area', (r) => r.area?.name], ['status', 'Status', (r) => JAS.badge(r.status)]],
      fields: [T({ name: 'code', label: 'Kode Seat', required: true }), { name: 'area', label: 'Area', type: 'ref', ref: 'area', display: 'name', required: true }, { name: 'location', label: 'Lokasi', type: 'ref', ref: 'location', display: 'name' }, { name: 'status', label: 'Status', type: 'select', options: ['Available', 'Occupied', 'Maintenance'] }] },
    session: { title: 'Session', columns: [['name', 'Nama'], ['startTime', 'Mulai'], ['endTime', 'Selesai']],
      fields: [{ name: 'name', label: 'Nama Sesi', type: 'select', options: ['Morning', 'Afternoon', 'Evening'], required: true }, T({ name: 'startTime', label: 'Waktu Mulai', placeholder: '08:00' }), T({ name: 'endTime', label: 'Waktu Selesai', placeholder: '12:00' })] },
    facility: { title: 'Facility', columns: [['name', 'Nama'], ['category', 'Kategori'], ['description', 'Deskripsi']],
      fields: [T({ name: 'name', label: 'Nama Fasilitas', required: true }), T({ name: 'icon', label: 'Icon (Font Awesome)', placeholder: 'fa-solid fa-desktop' }), { name: 'category', label: 'Kategori', type: 'select', options: ['Seat', 'MeetingRoom', 'Both'] }, T({ name: 'description', label: 'Deskripsi', type: 'textarea' })] },
  };

  const cfg = CONFIG[resource];
  let page = 1, search = '', totalPages = 1;
  const root = document.getElementById('masterRoot');

  root.innerHTML = `
    <div class="page-head mb-3 d-flex justify-content-between align-items-end flex-wrap gap-2">
      <div><h1>Master Data — ${cfg.title}</h1><p>Kelola data ${cfg.title} pada workspace JASMAR Space.</p></div>
      ${canWrite ? '<button class="btn btn-accent" id="btnAdd"><i class="fa-solid fa-plus me-1"></i>Tambah</button>' : ''}
    </div>
    <div class="card p-3">
      <div class="d-flex mb-3"><div class="input-group" style="max-width:320px"><span class="input-group-text bg-white"><i class="fa-solid fa-magnifying-glass"></i></span><input class="form-control" id="searchInput" placeholder="Cari ${cfg.title}…"></div></div>
      <div class="table-responsive"><table class="table align-middle"><thead><tr>${cfg.columns.map((c) => `<th>${c[1]}</th>`).join('')}<th class="text-end">Aksi</th></tr></thead><tbody id="tbody"></tbody></table></div>
      <div class="d-flex justify-content-between align-items-center"><small class="text-muted" id="pageInfo"></small><div class="btn-group"><button class="btn btn-outline-secondary btn-sm" id="prevBtn">← Prev</button><button class="btn btn-outline-secondary btn-sm" id="nextBtn">Next →</button></div></div>
    </div>`;

  const tbody = document.getElementById('tbody');

  async function load() {
    try {
      const { data, pagination } = await JAS.api(`/master/${resource}?page=${page}&limit=10&search=${encodeURIComponent(search)}`);
      totalPages = pagination.totalPages;
      document.getElementById('pageInfo').textContent = `Menampilkan ${data.length} dari ${pagination.total} data · Halaman ${pagination.page}/${totalPages}`;
      if (!data.length) { tbody.innerHTML = `<tr><td colspan="${cfg.columns.length + 1}" class="text-center text-muted py-4">Tidak ada data.</td></tr>`; return; }
      tbody.innerHTML = data.map((r) => `<tr>${cfg.columns.map((c) => `<td>${c[2] ? (c[2](r) ?? '-') : JAS.esc(r[c[0]] ?? '-')}</td>`).join('')}
        <td class="text-end">${canWrite ? `<button class="btn btn-sm btn-light border me-1 btnEdit" data-id="${r._id}"><i class="fa-solid fa-pen"></i></button><button class="btn btn-sm btn-light border text-danger btnDel" data-id="${r._id}"><i class="fa-solid fa-trash"></i></button>` : '<span class="text-muted small">—</span>'}</td></tr>`).join('');
      tbody.querySelectorAll('.btnEdit').forEach((b) => b.onclick = () => openForm(data.find((x) => x._id === b.dataset.id)));
      tbody.querySelectorAll('.btnDel').forEach((b) => b.onclick = () => del(b.dataset.id));
    } catch (e) { JAS.toast('Gagal memuat data: ' + e.message, 'error'); }
  }

  // cache ref options
  const refCache = {};
  async function refOptions(ref, display) {
    if (refCache[ref]) return refCache[ref];
    const { data } = await JAS.api(`/master/${ref}?limit=200`);
    refCache[ref] = data.map((d) => ({ id: d._id, label: d[display] || d.name || d.code || d._id }));
    return refCache[ref];
  }

  async function openForm(row) {
    const editing = !!row;
    const fieldHtml = [];
    for (const f of cfg.fields) {
      let input;
      const val = row ? (f.type === 'ref' ? (row[f.name]?._id || row[f.name] || '') : (row[f.name] ?? '')) : '';
      if (f.type === 'textarea') input = `<textarea class="form-control" name="${f.name}">${JAS.esc(val)}</textarea>`;
      else if (f.type === 'select') input = `<select class="form-select" name="${f.name}">${f.options.map((o) => `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
      else if (f.type === 'ref') { const opts = await refOptions(f.ref, f.display); input = `<select class="form-select" name="${f.name}"><option value="">— pilih —</option>${opts.map((o) => `<option value="${o.id}" ${o.id === val ? 'selected' : ''}>${JAS.esc(o.label)}</option>`).join('')}</select>`; }
      else input = `<input class="form-control" type="${f.type}" name="${f.name}" value="${JAS.esc(val)}" placeholder="${f.placeholder || ''}" ${f.required && !editing ? 'required' : ''}>`;
      fieldHtml.push(`<div class="mb-3"><label class="form-label fw-semibold">${f.label}${f.required ? ' *' : ''}</label>${input}${f.hint ? `<small class="text-muted d-block">${f.hint}</small>` : ''}</div>`);
    }
    const { value: formValues } = await Swal.fire({
      title: (editing ? 'Edit ' : 'Tambah ') + cfg.title, width: 560,
      html: `<form id="swalForm" class="text-start">${fieldHtml.join('')}</form>`,
      showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal', confirmButtonColor: '#0b2a5b',
      focusConfirm: false,
      preConfirm: () => {
        const fd = new FormData(document.getElementById('swalForm'));
        const obj = {};
        cfg.fields.forEach((f) => { const v = fd.get(f.name); if (v !== '' && v != null) obj[f.name] = v; });
        return obj;
      },
    });
    if (!formValues) return;
    try {
      if (editing) await JAS.api(`/master/${resource}/${row._id}`, { method: 'PUT', body: formValues });
      else await JAS.api(`/master/${resource}`, { method: 'POST', body: formValues });
      JAS.toast(editing ? 'Data diperbarui.' : 'Data ditambahkan.');
      load();
    } catch (e) { Swal.fire({ icon: 'error', title: 'Gagal', text: e.message }); }
  }

  async function del(id) {
    if (!(await JAS.confirmDelete())) return;
    try { await JAS.api(`/master/${resource}/${id}`, { method: 'DELETE' }); JAS.toast('Data dihapus.'); load(); }
    catch (e) { JAS.toast('Gagal hapus: ' + e.message, 'error'); }
  }

  const addBtn = document.getElementById('btnAdd');
  if (addBtn) addBtn.onclick = () => openForm(null);
  let deb; document.getElementById('searchInput').addEventListener('input', (e) => { clearTimeout(deb); deb = setTimeout(() => { search = e.target.value; page = 1; load(); }, 300); });
  document.getElementById('prevBtn').onclick = () => { if (page > 1) { page--; load(); } };
  document.getElementById('nextBtn').onclick = () => { if (page < totalPages) { page++; load(); } };
  load();
})();
