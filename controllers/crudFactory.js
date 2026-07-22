const { writeAudit } = require('../middleware/audit');

/**
 * Membuat handler CRUD generik untuk sebuah Mongoose model.
 * Mendukung: list (search + pagination + sort), get, create, update, delete.
 *
 * @param {mongoose.Model} Model
 * @param {object} opts
 *   - entity: nama entitas untuk audit/pesan
 *   - searchFields: array field string untuk pencarian regex
 *   - populate: array untuk .populate()
 *   - allowedFields: whitelist field untuk create/update (opsional)
 */
function crudFactory(Model, opts = {}) {
  const entity = opts.entity || Model.modelName;
  const searchFields = opts.searchFields || [];
  const populate = opts.populate || [];
  const allowed = opts.allowedFields || null;

  function pick(body) {
    if (!allowed) return body;
    const out = {};
    allowed.forEach((k) => { if (body[k] !== undefined) out[k] = body[k]; });
    return out;
  }

  return {
    // GET /  -> list dengan search & pagination
    list: async (req, res, next) => {
      try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 200);
        const search = (req.query.search || '').trim();
        const sort = req.query.sort || '-createdAt';

        const filter = {};
        if (search && searchFields.length) {
          filter.$or = searchFields.map((f) => ({ [f]: { $regex: search, $options: 'i' } }));
        }
        // filter tambahan lewat query (mis. ?status=Available)
        Object.keys(opts.filterable || {}).forEach((key) => {
          if (req.query[key]) filter[key] = req.query[key];
        });

        let q = Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
        populate.forEach((p) => { q = q.populate(p); });
        const [data, total] = await Promise.all([q.exec(), Model.countDocuments(filter)]);

        res.json({
          success: true,
          data,
          pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
        });
      } catch (err) { next(err); }
    },

    // GET /:id
    get: async (req, res, next) => {
      try {
        let q = Model.findById(req.params.id);
        populate.forEach((p) => { q = q.populate(p); });
        const doc = await q.exec();
        if (!doc) return res.status(404).json({ success: false, message: entity + ' tidak ditemukan.' });
        res.json({ success: true, data: doc });
      } catch (err) { next(err); }
    },

    // POST /
    create: async (req, res, next) => {
      try {
        const doc = await Model.create(pick(req.body));
        await writeAudit(req, { action: 'Create', entity, entityId: doc._id, description: `Membuat ${entity}` });
        res.status(201).json({ success: true, message: entity + ' berhasil dibuat.', data: doc });
      } catch (err) { handleErr(err, res, next); }
    },

    // PUT /:id
    update: async (req, res, next) => {
      try {
        const doc = await Model.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
        if (!doc) return res.status(404).json({ success: false, message: entity + ' tidak ditemukan.' });
        await writeAudit(req, { action: 'Update', entity, entityId: doc._id, description: `Mengubah ${entity}` });
        res.json({ success: true, message: entity + ' berhasil diperbarui.', data: doc });
      } catch (err) { handleErr(err, res, next); }
    },

    // DELETE /:id
    remove: async (req, res, next) => {
      try {
        const doc = await Model.findByIdAndDelete(req.params.id);
        if (!doc) return res.status(404).json({ success: false, message: entity + ' tidak ditemukan.' });
        await writeAudit(req, { action: 'Delete', entity, entityId: doc._id, description: `Menghapus ${entity}` });
        res.json({ success: true, message: entity + ' berhasil dihapus.' });
      } catch (err) { next(err); }
    },
  };
}

// Terjemahkan error mongoose menjadi pesan yang ramah
function handleErr(err, res, next) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(422).json({ success: false, message: messages.join(', '), errors: messages });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, message: `Nilai ${field} sudah dipakai (harus unik).` });
  }
  return next(err);
}

module.exports = { crudFactory, handleErr };
