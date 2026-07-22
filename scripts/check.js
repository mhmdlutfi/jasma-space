/* Smoke test: pastikan seluruh modul bisa di-require tanpa error & URI valid.
   TIDAK melakukan koneksi jaringan ke Atlas. Jalankan: node scripts/check.js */
require('dotenv').config();
const assert = require('assert');

function ok(msg) { console.log('  \u2713 ' + msg); }

try {
  console.log('\n== JASMAR Space smoke test ==\n');

  const models = require('../models');
  const expected = ['Employee', 'Role', 'User', 'Location', 'Room', 'Area', 'Seat', 'MeetingRoom', 'Session', 'Facility', 'SeatFacility', 'MeetingRoomFacility', 'Reservation', 'ReservationParticipant', 'CheckIn', 'Cancellation', 'ReservationExtension', 'AuditLog'];
  expected.forEach((m) => assert(models[m], 'Model hilang: ' + m));
  ok(`18 model termuat (${Object.keys(models).length} terdaftar)`);

  require('../middleware/auth'); ok('middleware/auth OK');
  require('../middleware/audit'); ok('middleware/audit OK');
  require('../controllers/crudFactory'); ok('crudFactory OK');
  require('../controllers/authController'); ok('authController OK');
  require('../controllers/dashboardController'); ok('dashboardController OK');
  require('../controllers/reservationController'); ok('reservationController OK');
  require('../controllers/reportController'); ok('reportController OK');
  require('../controllers/auditController'); ok('auditController OK');
  require('../routes/index'); require('../routes/auth'); require('../routes/api'); require('../routes/master'); ok('routes OK');

  const { buildUri } = require('../config/database');
  const uri = buildUri();
  assert(uri && /^mongodb(\+srv)?:\/\//.test(uri), 'MONGODB_URI tidak valid');
  assert(!uri.includes('<CLUSTER-HOST>') && !uri.includes('<db_password>'), 'URI masih berisi placeholder');
  ok('Connection string valid: ' + uri.replace(/:\/\/([^:]+):[^@]+@/, '://$1:****@'));

  const app = require('../app');
  assert(typeof app === 'function', 'app bukan express instance');
  ok('app.js termuat (Express siap)');

  console.log('\n\u2705 Semua modul lolos smoke test. Siap dijalankan dengan: npm run seed && npm start\n');
  process.exit(0);
} catch (err) {
  console.error('\n\u274c Smoke test GAGAL:', err.message, '\n');
  process.exit(1);
}
