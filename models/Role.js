const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama role wajib diisi'],
    unique: true,
    trim: true,
    enum: ['Employee', 'Admin JASMAR Space', 'Admin Meeting Room', 'Admin Master Data'],
  },
  slug: { type: String, unique: true, lowercase: true, trim: true },
  description: { type: String, trim: true, default: '' },
  permissions: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

roleSchema.pre('validate', function (next) {
  if (this.name && !this.slug) this.slug = this.name.toLowerCase().replace(/\s+/g, '-');
  next();
});

module.exports = mongoose.model('Role', roleSchema);
