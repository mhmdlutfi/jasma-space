const mongoose = require('mongoose');

const reservationExtensionSchema = new mongoose.Schema({
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true, index: true },
  previousEndTime: { type: String, required: true },
  newEndTime: { type: String, required: true },
  additionalMinutes: { type: Number, default: 0 },
  status: { type: String, enum: ['Approved', 'Pending', 'Rejected'], default: 'Approved' },
  extendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

module.exports = mongoose.model('ReservationExtension', reservationExtensionSchema);
