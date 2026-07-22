const mongoose = require('mongoose');

const checkInSchema = new mongoose.Schema({
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true, unique: true },
  checkInTime: { type: Date, default: Date.now },
  checkOutTime: { type: Date, default: null },
  method: { type: String, enum: ['QR', 'Manual', 'App'], default: 'Manual' },
  status: { type: String, enum: ['Checked-In', 'Checked-Out'], default: 'Checked-In' },
  checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

module.exports = mongoose.model('CheckIn', checkInSchema);
