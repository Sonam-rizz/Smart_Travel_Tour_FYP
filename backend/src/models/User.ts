import { Schema, model } from 'mongoose';

export type AccountRole = 'traveler' | 'travel-agency' | 'admin';

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true, match: /^\d{10}$/ },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['traveler', 'travel-agency', 'admin'], default: 'traveler', required: true },
  agencyApprovalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: undefined },
  companyDocument: {
    name: { type: String },
    contentType: { type: String, enum: ['application/pdf', 'image/jpeg', 'image/png'] },
    data: { type: String, select: false },
  },
}, { timestamps: true, versionKey: false });

userSchema.index({ email: 1 }, { unique: true });

export const User = model('User', userSchema);
