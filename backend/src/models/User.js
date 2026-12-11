import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES } from '../config/constants.js';
import { isValidPasswordForRole } from '../utils/credentials.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, trim: true },
    // Optional sign-in name set by an admin. Left unset (never '' or null) when
    // an account has none, so the unique index below only covers real IDs.
    loginId: {
      type: String,
      trim: true,
      lowercase: true,
      set: (value) => (typeof value === 'string' && value.trim() ? value : undefined),
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
      validate: {
        validator(value) {
          return isValidPasswordForRole(value, this.role);
        },
        message: 'Use a 6-digit PIN, or a password of at least 8 characters (admins may also use a 4-digit PIN)',
      },
    },
    role: { type: String, enum: ROLES, required: true, default: 'sales' },
    isActive: { type: Boolean, default: true },
    loginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
  },
  { timestamps: true }
);

// Unique only among accounts that have a login ID (works on MongoDB and DocumentDB).
userSchema.index({ loginId: 1 }, { unique: true, partialFilterExpression: { loginId: { $gt: '' } } });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
