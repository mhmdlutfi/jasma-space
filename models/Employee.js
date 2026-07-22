const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeCode: { type: String, required: [true, 'Kode pegawai wajib diisi'], unique: true, trim: true, uppercase: true },
  fullName: { type: String, required: [true, 'Nama lengkap wajib diisi'], trim: true },
  email: {
    type: String, required: [true, 'Email wajib diisi'], unique: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Format email tidak valid'],
  },
  phone: { type: String, trim: true, default: '' },
  department: { type: String, trim: true, default: '', index: true },
  position: { type: String, trim: true, default: '' },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

employeeSchema.index({ fullName: 'text', employeeCode: 'text', email: 'text' });

module.exports = mongoose.model('Employee', employeeSchema);
