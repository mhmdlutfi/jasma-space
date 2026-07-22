(async () => {
  const user = await JAS.init();
  if (!user) return;
  const root = document.getElementById('profileRoot');
  const initials = (user.fullName || user.username).split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const item = (icon, label, value) => `
    <div class="col-md-6">
      <div class="profile-item">
        <div class="pi-ico"><i class="fa-solid ${icon}"></i></div>
        <div><div class="pi-label">${label}</div><div class="pi-value">${value}</div></div>
      </div>
    </div>`;

  root.innerHTML = `
    <div class="page-head mb-3"><h1>Profil Saya</h1><p>Informasi akun JASMAR Space Anda.</p></div>
    <div class="card profile-card">
      <div class="profile-banner">
        <div class="jas-avatar profile-avatar">${initials}</div>
        <div>
          <h3 class="mb-1">${JAS.esc(user.fullName || user.username)}</h3>
          <div>${JAS.badge(user.role)}</div>
        </div>
      </div>
      <div class="profile-body">
        <div class="row g-3">
          ${item('fa-user', 'Username', JAS.esc(user.username))}
          ${item('fa-envelope', 'Email', JAS.esc(user.email || '-'))}
          ${item('fa-user-shield', 'Role', JAS.esc(user.role))}
          ${item('fa-building', 'Departemen', JAS.esc(user.department || '-'))}
        </div>
        <hr class="my-4">
        <button class="btn btn-outline-danger" onclick="JAS.logout()"><i class="fa-solid fa-right-from-bracket me-2"></i>Logout</button>
      </div>
    </div>`;
})();
