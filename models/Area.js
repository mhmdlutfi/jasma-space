const mongoose = require('mongoose');

const areaSchema = new mongoose.Schema({
  code: { type: String, required: [true, 'Kode area wajib diisi'], unique: true, trim: true, uppercase: true },
  name: { type: String, required: [true, 'Nama area wajib diisi'], trim: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  zoneType: { type: String, enum: ['Quiet', 'Collaborative', 'Focus', 'Open'], default: 'Open' },
  capacity: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Area', areaSchema);
