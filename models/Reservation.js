const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  code: { type: String, unique: true, trim: true, uppercase: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: [true, 'Employee wajib diisi'] },
  type: { type: String, enum: ['Seat', 'MeetingRoom'], required: [true, 'Tipe reservasi wajib diisi'] },
  seat: { type: mongoose.Schema.Types.ObjectId, ref: 'Seat', default: null },
  meetingRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'MeetingRoom', default: null },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null },
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null },
  facilities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
  date: { type: Date, required: true, index: true },
  startTime: { type: String, default: '08:00' },
  endTime: { type: String, default: '17:00' },
  purpose: { type: String, trim: true, default: '' },
  participantCount: { type: Number, default: 1, min: 1 },
  status: { type: String, enum: ['Confirmed', 'Checked-In', 'Completed', 'Cancelled', 'No Show'], default: 'Confirmed', index: true },
  notes: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

reservationSchema.index({ date: 1, status: 1 });

// Auto-generate kode reservasi: JM-YYYYMMDD-XXX
reservationSchema.pre('validate', async function (next) {
  if (this.code) return next();
  const d = this.date ? new Date(this.date) : new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const start = new Date(d); start.setHours(0, 0, 0, 0);
  const end = new Date(d); end.setHours(23, 59, 59, 999);
  const count = await this.constructor.countDocuments({ createdAt: { $gte: start, $lte: end } }).catch(() => 0);
  const seq = String(count + 1).padStart(3, '0');
  this.code = `JM-${ymd}-${seq}`;
  next();
});

module.exports = mongoose.model('Reservation', reservationSchema);
