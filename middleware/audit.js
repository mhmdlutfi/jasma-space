const { AuditLog } = require('../models');

/**
 * Menulis satu baris audit log. Tidak pernah melempar error (best-effort)
 * agar kegagalan audit tidak menggagalkan aksi utama pengguna.
 *
 * @param {import('express').Request} req
 * @param {{action:string, entity?:string, entityId?:any, description?:string, meta?:object}} data
 */
async function writeAudit(req, data) {
  try {
    const u = req && req.session ? req.session.user : null;
    await AuditLog.create({
      user: u ? u.id : null,
      username: u ? u.username : 'system',
      action: data.action,
      entity: data.entity || '',
      entityId: data.entityId || null,
      description: data.description || '',
      ip: req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '') : '',
      meta: data.meta || {},
    });
  } catch (err) {
    console.warn('⚠️  Gagal menulis audit log:', err.message);
  }
}

module.exports = { writeAudit };
