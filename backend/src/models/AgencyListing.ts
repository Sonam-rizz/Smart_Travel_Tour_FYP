import { Schema, model, type Types } from 'mongoose';

export type AgencyListingDocument = {
  agencyId: Types.ObjectId;
  title: string;
  type: 'Tour package' | 'Transportation';
  description: string;
  price: number;
  image?: string;
  route?: string;
  duration?: string;
  availableSeats?: number;
  tags?: string[];
  includedServices?: string[];
  itinerary?: string;
  tripType?: string;
  vehicleType?: string;
  boardingPoint?: string;
  dropOffDestination?: string;
  vehiclePlateDriver?: string;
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
  route: { type: String, trim: true, maxlength: 160, default: '' },
  duration: { type: String, trim: true, maxlength: 80, default: '' },
  availableSeats: { type: Number, min: 0, default: 0 },
  tags: { type: [String], default: [] },
  includedServices: { type: [String], default: [] },
  itinerary: { type: String, trim: true, maxlength: 3000, default: '' },
  tripType: { type: String, trim: true, maxlength: 80, default: '' },
  vehicleType: { type: String, trim: true, maxlength: 80, default: '' },
  boardingPoint: { type: String, trim: true, maxlength: 160, default: '' },
  dropOffDestination: { type: String, trim: true, maxlength: 160, default: '' },
  vehiclePlateDriver: { type: String, trim: true, maxlength: 160, default: '' },
  active: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });

export const AgencyListing = model<AgencyListingDocument>('AgencyListing', agencyListingSchema);
