const express = require('express');
const router = express.Router();
const { apiAuth } = require('../middleware/auth');

const dashboard = require('../controllers/dashboardController');
const reservation = require('../controllers/reservationController');
const report = require('../controllers/reportController');
const audit = require('../controllers/auditController');
const masterRouter = require('./master');

// Semua endpoint API butuh login
router.use(apiAuth);

// Dashboard
router.get('/dashboard/stats', dashboard.stats);
router.get('/dashboard/recent', dashboard.recent);

// Reports & Audit
router.get('/reports/summary', report.summary);
router.get('/audit', audit.list);

// Reservation
router.get('/reservations', reservation.list);
router.get('/reservations/availability', reservation.availability);
router.get('/reservations/:id', reservation.get);
router.post('/reservations', reservation.create);
router.post('/reservations/:id/participants', reservation.addParticipant);
router.post('/reservations/:id/checkin', reservation.checkIn);
router.post('/reservations/:id/cancel', reservation.cancel);
router.post('/reservations/:id/extend', reservation.extend);

// Master data CRUD (Employee, User, Role, Location, Room, Area, Seat, Session, Facility)
router.use('/master', masterRouter);

module.exports = router;
