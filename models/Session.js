const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Nama session wajib diisi'], unique: true, trim: true, enum: ['Morning', 'Afternoon', 'Evening'] },
  startTime: { type: String, required: true, default: '08:00' },
  endTime: { type: String, required: true, default: '12:00' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
