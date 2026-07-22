const path = require('path');
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');

const V = (p) => path.join(__dirname, '..', 'views', p);
function page(file) { return (req, res) => res.sendFile(V(file)); }

// Public
router.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.sendFile(V('login.html'));
});

// Protected pages
router.get('/dashboard', isAuthenticated, page('dashboard.html'));
router.get('/reservation', isAuthenticated, page('reservation.html'));
router.get('/coworking', isAuthenticated, page('coworking.html'));
router.get('/meetingroom', isAuthenticated, page('meetingroom.html'));
router.get('/report', isAuthenticated, page('report.html'));
router.get('/auditlog', isAuthenticated, page('auditlog.html'));
router.get('/profile', isAuthenticated, page('profile.html'));

// Master data pages
const masters = ['employee', 'user', 'role', 'location', 'room', 'area', 'seat', 'session', 'facility'];
masters.forEach((m) => router.get('/master/' + m, isAuthenticated, page(path.join('master', m + '.html'))));

module.exports = router;
