import { Schema, model, type Types } from 'mongoose';

export type AgencyListingDocument = {
  agencyId: Types.ObjectId;
  title: string;
  type: 'Tour package' | 'Transportation';
  description: string;
  price: number;
  image?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const agencyListingSchema = new Schema<AgencyListingDocument>({
  agencyId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  type: { type: String, enum: ['Tour package', 'Transportation'], required: true },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  price: { type: Number, required: true, min: 1 },
  image: { type: String, default: '' },
  active: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });

export const AgencyListing = model<AgencyListingDocument>('AgencyListing', agencyListingSchema);
