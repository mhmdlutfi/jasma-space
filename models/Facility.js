const mongoose = require('mongoose');

const facilitySchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Nama fasilitas wajib diisi'], unique: true, trim: true },
  icon: { type: String, default: 'fa-solid fa-circle-check' },
  description: { type: String, trim: true, default: '' },
  category: { type: String, enum: ['Seat', 'MeetingRoom', 'Both'], default: 'Both' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Facility', facilitySchema);
