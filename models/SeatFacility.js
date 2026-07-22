const mongoose = require('mongoose');

// Relasi many-to-many Seat <-> Facility
const seatFacilitySchema = new mongoose.Schema({
  seat: { type: mongoose.Schema.Types.ObjectId, ref: 'Seat', required: true },
  facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
}, { timestamps: true });

seatFacilitySchema.index({ seat: 1, facility: 1 }, { unique: true });

module.exports = mongoose.model('SeatFacility', seatFacilitySchema);
