const mongoose = require('mongoose');

const reservationParticipantSchema = new mongoose.Schema({
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  name: { type: String, required: [true, 'Nama peserta wajib diisi'], trim: true },
  email: { type: String, trim: true, lowercase: true, default: '' },
  attendanceStatus: { type: String, enum: ['Invited', 'Accepted', 'Declined'], default: 'Invited' },
}, { timestamps: true });

module.exports = mongoose.model('ReservationParticipant', reservationParticipantSchema);
