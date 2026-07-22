const mongoose = require('mongoose');

const cancellationSchema = new mongoose.Schema({
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true, unique: true },
  reason: { type: String, enum: ['Schedule changed', 'Meeting cancelled', 'Wrong booking', 'Other'], default: 'Other' },
  note: { type: String, trim: true, default: '' },
  cancellationType: { type: String, enum: ['User', 'Admin'], default: 'User' },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  cancelledAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Cancellation', cancellationSchema);
