const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  username: { type: String, default: 'system' },
  action: { type: String, enum: ['Login', 'Logout', 'Create', 'Update', 'Delete', 'Reservation', 'Cancel', 'Check In', 'Extension'], required: true },
  entity: { type: String, default: '' },
  entityId: { type: mongoose.Schema.Types.Mixed, default: null },
  description: { type: String, default: '' },
  ip: { type: String, default: '' },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
