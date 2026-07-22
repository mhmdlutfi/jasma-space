const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  code: { type: String, required: [true, 'Kode room wajib diisi'], unique: true, trim: true, uppercase: true },
  name: { type: String, required: [true, 'Nama room wajib diisi'], trim: true },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', required: true, index: true },
  floor: { type: Number, default: 1, min: 0 },
  type: { type: String, enum: ['Coworking', 'Meeting', 'Mixed'], default: 'Mixed' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
