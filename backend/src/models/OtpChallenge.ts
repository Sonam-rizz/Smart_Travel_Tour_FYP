import { Schema, model, type Types } from 'mongoose';

export type OtpPurpose = 'registration' | 'password-reset';

type RegistrationData = {
  fullName: string;
  phone: string;
  passwordHash: string;
  role: 'traveler' | 'travel-agency';
  documentName?: string;
  documentType?: string;
  documentData?: string;
};

export type OtpChallengeDocument = {
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
  deleteAt: Date;
  attempts: number;
  requestedAt: Date;
  registration?: RegistrationData;
  userId?: Types.ObjectId;
};

const otpChallengeSchema = new Schema<OtpChallengeDocument>({
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: { type: String, required: true, enum: ['registration', 'password-reset'] },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  deleteAt: { type: Date, required: true },
  attempts: { type: Number, required: true, default: 0 },
  requestedAt: { type: Date, required: true },
  registration: {
    fullName: { type: String },
    phone: { type: String },
    passwordHash: { type: String },
    role: { type: String, enum: ['traveler', 'travel-agency'] },
    documentName: { type: String },
    documentType: { type: String },
    documentData: { type: String },
  },
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, versionKey: false });

otpChallengeSchema.index({ email: 1, purpose: 1 }, { unique: true });
otpChallengeSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallenge = model<OtpChallengeDocument>('OtpChallenge', otpChallengeSchema);
