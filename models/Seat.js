const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema({
  code: { type: String, required: [true, 'Kode seat wajib diisi'], unique: true, trim: true, uppercase: true },
  area: { type: mongoose.Schema.Types.ObjectId, ref: 'Area', required: true, index: true },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null },
  status: { type: String, enum: ['Available', 'Occupied', 'Maintenance'], default: 'Available', index: true },
  hasMonitor: { type: Boolean, default: true },
  hasPower: { type: Boolean, default: true },
  hasInternet: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Seat', seatSchema);
