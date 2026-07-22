const { AuditLog } = require('../models');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 15, 1), 200);
    const search = (req.query.search || '').trim();
    const filter = {};
    if (req.query.action) filter.action = req.query.action;
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: 'i' } },
        { entity: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    const [data, total] = await Promise.all([
      AuditLog.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
      AuditLog.countDocuments(filter),
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) { next(err); }
};
