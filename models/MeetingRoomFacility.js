const mongoose = require('mongoose');

// Relasi many-to-many MeetingRoom <-> Facility
const meetingRoomFacilitySchema = new mongoose.Schema({
  meetingRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'MeetingRoom', required: true },
  facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
  quantity: { type: Number, default: 1, min: 1 },
}, { timestamps: true });

meetingRoomFacilitySchema.index({ meetingRoom: 1, facility: 1 }, { unique: true });

module.exports = mongoose.model('MeetingRoomFacility', meetingRoomFacilitySchema);
