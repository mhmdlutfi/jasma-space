const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  code: { type: String, required: [true, 'Kode lokasi wajib diisi'], unique: true, trim: true, uppercase: true },
  name: { type: String, required: [true, 'Nama lokasi wajib diisi'], trim: true },
  address: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  timezone: { type: String, default: 'Asia/Jakarta' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

locationSchema.index({ name: 'text', code: 'text', city: 'text' });

module.exports = mongoose.model('Location', locationSchema);
