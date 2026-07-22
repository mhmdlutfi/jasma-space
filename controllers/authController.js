const { User } = require('../models');
const { writeAudit } = require('../middleware/audit');

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
    }
    const user = await User.findOne({
      $or: [{ username: String(username).toLowerCase().trim() }, { email: String(username).toLowerCase().trim() }],
    }).select('+password').populate('role').populate('employee');

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Akun tidak ditemukan atau nonaktif.' });
    }
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ success: false, message: 'Password salah.' });

    user.lastLogin = new Date();
    await user.save();

    req.session.user = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role ? user.role.name : 'Employee',
      roleId: user.role ? user.role._id.toString() : null,
      employeeId: user.employee ? user.employee._id.toString() : null,
      fullName: user.employee ? user.employee.fullName : user.username,
    };

    await writeAudit(req, { action: 'Login', entity: 'User', entityId: user._id, description: `Login: ${user.username}` });
    res.json({ success: true, message: 'Login berhasil.', user: req.session.user });
  } catch (err) { next(err); }
};

exports.logout = async (req, res) => {
  const u = req.session.user;
  if (u) await writeAudit(req, { action: 'Logout', entity: 'User', entityId: u.id, description: `Logout: ${u.username}` });
  req.session.destroy(() => {
    res.clearCookie('jasmar.sid');
    res.json({ success: true, message: 'Logout berhasil.' });
  });
};

exports.me = (req, res) => {
  if (!req.session.user) return res.status(401).json({ success: false, message: 'Belum login.' });
  res.json({ success: true, user: req.session.user });
};
