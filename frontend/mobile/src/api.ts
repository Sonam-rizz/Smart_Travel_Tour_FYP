import Constants from 'expo-constants';

const host = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL || `http://${host || 'localhost'}:4000/api`).replace(/\/$/, '');

export type Listing = {
  _id: string;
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
  vehiclePlateDriver?: string;
  active: boolean;
  agencyId?: { fullName?: string };
};
