// Middleware autentikasi & otorisasi berbasis session + role.

// Sisipkan user session ke res.locals agar bisa dipakai di mana saja.
function attachUser(req, res, next) {
  res.locals.user = req.session && req.session.user ? req.session.user : null;
  next();
}

// Guard untuk halaman (redirect ke /login bila belum login).
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.redirect('/login');
}

// Guard untuk endpoint /api (balas 401 JSON, bukan redirect).
function apiAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ success: false, message: 'Sesi berakhir, silakan login kembali.' });
}

// Otorisasi berdasarkan nama role. Contoh: authorizeRoles('Admin Master Data').
function authorizeRoles(...allowed) {
  return (req, res, next) => {
    const role = req.session && req.session.user ? req.session.user.role : null;
    if (!role) return res.status(401).json({ success: false, message: 'Belum login.' });
    if (allowed.length && !allowed.includes(role)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak untuk role: ' + role });
    }
    next();
  };
}

module.exports = { attachUser, isAuthenticated, apiAuth, authorizeRoles };
