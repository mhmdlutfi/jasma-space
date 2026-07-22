/* JASMAR Space — core frontend helpers (shell, auth guard, API, toast) */
window.JAS = (function () {
  const api = async (path, opts = {}) => {
    const res = await fetch('/api' + path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (res.status === 401) { window.location.href = '/login'; throw new Error('unauthorized'); }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) throw new Error(json.message || ('HTTP ' + res.status));
    return json;
  };

  const toast = (msg, icon = 'success') => {
    if (window.Swal) {
      Swal.fire({ toast: true, position: 'top-end', icon, title: msg, showConfirmButton: false, timer: 2600, timerProgressBar: true });
    } else { alert(msg); }
  };

  const confirmDelete = async (text = 'Data yang dihapus tidak dapat dikembalikan.') => {
    if (!window.Swal) return confirm(text);
    const r = await Swal.fire({ title: 'Yakin hapus?', text, icon: 'warning', showCancelButton: true, confirmButtonColor: '#e05252', cancelButtonText: 'Batal', confirmButtonText: 'Ya, hapus' });
    return r.isConfirmed;
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const badge = (status) => `<span class="badge-status st-${esc(String(status).replace(/\s/g, '-'))}">${esc(status)}</span>`;

  // Menu definition (role-aware). key => page id (body[data-page]).
  const MENU = [
    { cat: 'Workspace' },
    { key: 'dashboard', href: '/dashboard', icon: 'fa-gauge-high', label: 'Dashboard' },
    { key: 'reservation', href: '/reservation', icon: 'fa-calendar-check', label: 'Reservation' },
    { key: 'coworking', href: '/coworking', icon: 'fa-chair', label: 'Co-working Space' },
    { key: 'meetingroom', href: '/meetingroom', icon: 'fa-users-rectangle', label: 'Meeting Room' },
    { cat: 'Master Data', master: true },
    { key: 'master/employee', href: '/master/employee', icon: 'fa-id-badge', label: 'Employee', sub: true },
    { key: 'master/user', href: '/master/user', icon: 'fa-user-gear', label: 'User', sub: true },
    { key: 'master/role', href: '/master/role', icon: 'fa-user-shield', label: 'Role', sub: true },
    { key: 'master/location', href: '/master/location', icon: 'fa-location-dot', label: 'Location', sub: true },
    { key: 'master/room', href: '/master/room', icon: 'fa-door-open', label: 'Room', sub: true },
    { key: 'master/area', href: '/master/area', icon: 'fa-vector-square', label: 'Area', sub: true },
    { key: 'master/seat', href: '/master/seat', icon: 'fa-chair', label: 'Seat', sub: true },
    { key: 'master/session', href: '/master/session', icon: 'fa-clock', label: 'Session', sub: true },
    { key: 'master/facility', href: '/master/facility', icon: 'fa-plug', label: 'Facility', sub: true },
    { cat: 'Lainnya' },
    { key: 'report', href: '/report', icon: 'fa-chart-column', label: 'Report' },
    { key: 'auditlog', href: '/auditlog', icon: 'fa-list-check', label: 'Audit Log' },
    { key: 'profile', href: '/profile', icon: 'fa-user', label: 'Profile' },
  ];

  function renderShell(user) {
    const active = document.body.dataset.page || '';
    const title = document.body.dataset.title || '';
    const initials = (user.fullName || user.username || 'U').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

    // Menu Master Data hanya untuk role yang boleh mengelolanya.
    // Karyawan (Employee) & role lain tidak akan melihat menu ini sama sekali.
    const MASTER_ROLES = ['Admin Master Data', 'Admin JASMAR Space'];
    const canMaster = MASTER_ROLES.includes(user.role);
    const menu = MENU.filter((m) => ((m.master || m.sub) ? canMaster : true));

    const nav = menu.map((m) => {
      if (m.cat) return `<div class="cat">${m.cat}</div>`;
      const cls = (m.sub ? '' : '') + (active === m.key ? ' active' : '');
      const wrap = m.sub ? 'sub' : '';
      return `<div class="${wrap}"><a href="${m.href}" class="${cls.trim()}"><i class="fa-solid ${m.icon}"></i><span>${m.label}</span></a></div>`;
    }).join('');

    const sidebar = document.createElement('div');
    sidebar.className = 'jas-sidebar';
    sidebar.id = 'jasSidebar';
    sidebar.innerHTML = `
      <div class="jas-brand">
        <div class="logo"><i class="fa-solid fa-building-circle-check"></i></div>
        <div><b>JASMAR<span class="accent">Space</span></b><br><small>PT JASA MARGA (PERSERO)</small></div>
      </div>
      <nav class="jas-nav">${nav}</nav>`;

    const topbar = document.createElement('div');
    topbar.className = 'jas-topbar';
    topbar.innerHTML = `
      <div class="icon-btn d-lg-none" id="jasBurger"><i class="fa-solid fa-bars"></i></div>
      <div><div class="title">${title}</div><div class="crumb">${user.role}</div></div>
      <div class="spacer"></div>
      <div class="jas-user" id="jasUserMenu">
        <div class="jas-avatar">${initials}</div>
        <div class="d-none d-md-block"><div style="font-weight:700;font-size:14px">${esc(user.fullName || user.username)}</div><div style="font-size:12px;color:var(--ink-3)">${esc(user.role)}</div></div>
        <i class="fa-solid fa-right-from-bracket ms-2" title="Logout" id="jasLogout" style="cursor:pointer;color:var(--ink-3)"></i>
      </div>`;

    const main = document.getElementById('jasMain');
    document.body.prepend(sidebar);
    main.prepend(topbar);

    document.getElementById('jasLogout').addEventListener('click', logout);
    const burger = document.getElementById('jasBurger');
    if (burger) burger.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  async function logout() {
    const r = window.Swal ? await Swal.fire({ title: 'Logout?', icon: 'question', showCancelButton: true, confirmButtonText: 'Ya, keluar', cancelButtonText: 'Batal' }) : { isConfirmed: confirm('Logout?') };
    if (!r.isConfirmed) return;
    await fetch('/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  // Panggil di setiap halaman terproteksi.
  async function init() {
    try {
      const { user } = await (await fetch('/auth/me')).json();
      if (!user) { window.location.href = '/login'; return null; }
      renderShell(user);
      window.JAS.user = user;
      return user;
    } catch (e) { window.location.href = '/login'; return null; }
  }

  return { api, toast, confirmDelete, esc, badge, init, logout };
})();
