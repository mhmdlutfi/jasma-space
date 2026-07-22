const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: [true, 'Username wajib diisi'], unique: true, trim: true, lowercase: true, minlength: 3 },
  email: {
    type: String, required: [true, 'Email wajib diisi'], unique: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Format email tidak valid'],
  },
  password: { type: String, required: [true, 'Password wajib diisi'], minlength: 6, select: false },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true, index: true },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date, default: null },
}, { timestamps: true });

// Hash password otomatis sebelum simpan
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
