const mongoose = require('mongoose');

const meetingRoomSchema = new mongoose.Schema({
  code: { type: String, required: [true, 'Kode meeting room wajib diisi'], unique: true, trim: true, uppercase: true },
  name: { type: String, required: [true, 'Nama meeting room wajib diisi'], trim: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  capacity: { type: Number, required: true, min: 1, default: 8 },
  status: { type: String, enum: ['Available', 'Occupied', 'Maintenance'], default: 'Available', index: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('MeetingRoom', meetingRoomSchema);
