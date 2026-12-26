import { Router, type NextFunction, type Request, type Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { AgencyListing } from '../models/AgencyListing.js';
import { User } from '../models/User.js';

const router = Router();
type AgencyRequest = Request & { agencyId?: string };

async function requireAgency(req: AgencyRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return res.status(401).json({ message: 'Agency sign-in required.' });
  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    if (payload.role !== 'travel-agency' || typeof payload.sub !== 'string') return res.status(403).json({ message: 'Agency access required.' });
    const agency = await User.findOne({ _id: payload.sub, role: 'travel-agency', agencyApprovalStatus: 'approved' }).select('_id').lean();
    if (!agency) return res.status(403).json({ message: 'Your agency must be approved before managing listings.' });
    req.agencyId = String(agency._id);
    next();
  } catch { return res.status(401).json({ message: 'Your agency session has expired. Sign in again.' }); }
}

router.get('/', async (req, res, next) => {
  try {
    const type = req.query.type;
    const filter = type === 'Tour package' || type === 'Transportation' ? { type } : {};
    const listings = await AgencyListing.find({ active: true, ...filter }).populate('agencyId', 'fullName').sort({ createdAt: -1 }).lean();
    return res.json({ listings });
  } catch (error) { return next(error); }
});

router.get('/mine', requireAgency, async (req: AgencyRequest, res, next) => {
  try { return res.json({ listings: await AgencyListing.find({ agencyId: req.agencyId }).sort({ createdAt: -1 }).lean() }); }
  catch (error) { return next(error); }
});

router.post('/', requireAgency, async (req: AgencyRequest, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const type = req.body.type;
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const price = Number(req.body.price);
    const image = typeof req.body.image === 'string' ? req.body.image : '';
    const route = typeof req.body.route === 'string' ? req.body.route.trim() : '';
    const duration = typeof req.body.duration === 'string' ? req.body.duration.trim() : '';
    const availableSeats = Number(req.body.availableSeats ?? 0);
    const tags = Array.isArray(req.body.tags) ? req.body.tags.filter((tag: unknown): tag is string => typeof tag === 'string').map((tag: string) => tag.trim()).filter(Boolean).slice(0, 12) : [];
    const includedServices = Array.isArray(req.body.includedServices) ? req.body.includedServices.filter((service: unknown): service is string => typeof service === 'string').map((service: string) => service.trim()).filter(Boolean).slice(0, 20) : [];
    const itinerary = typeof req.body.itinerary === 'string' ? req.body.itinerary.trim() : '';
    const tripType = typeof req.body.tripType === 'string' ? req.body.tripType.trim() : '';
    const vehicleType = typeof req.body.vehicleType === 'string' ? req.body.vehicleType.trim() : '';
    const boardingPoint = typeof req.body.boardingPoint === 'string' ? req.body.boardingPoint.trim() : '';
    const dropOffDestination = typeof req.body.dropOffDestination === 'string' ? req.body.dropOffDestination.trim() : '';
    const vehiclePlateDriver = typeof req.body.vehiclePlateDriver === 'string' ? req.body.vehiclePlateDriver.trim() : '';
    if (title.length < 3 || title.length > 120) return res.status(400).json({ message: 'Enter a service name between 3 and 120 characters.' });
    if (type !== 'Tour package' && type !== 'Transportation') return res.status(400).json({ message: 'Choose a tour package or transportation service.' });
    if (!Number.isSafeInteger(price) || price < 1) return res.status(400).json({ message: 'Enter a valid price in NPR.' });
    if (description.length > 2000) return res.status(400).json({ message: 'Description must be 2,000 characters or fewer.' });
    if (route.length > 160 || duration.length > 80 || !Number.isSafeInteger(availableSeats) || availableSeats < 0 || itinerary.length > 3000 || tripType.length > 80 || vehicleType.length > 80 || boardingPoint.length > 160 || dropOffDestination.length > 160 || vehiclePlateDriver.length > 160) return res.status(400).json({ message: 'Check the route, trip, vehicle, seat count, and itinerary fields.' });
    if (image && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image) || image.length > 2_100_000)) return res.status(400).json({ message: 'Choose a JPG, PNG, or WebP image under 1.5 MB.' });
    const listing = await AgencyListing.create({ agencyId: req.agencyId, title, type, description, price, image, route, duration, availableSeats, tags, includedServices, itinerary, tripType, vehicleType, boardingPoint, dropOffDestination, vehiclePlateDriver });
    return res.status(201).json({ listing });
  } catch (error) { return next(error); }
});

router.patch('/:id', requireAgency, async (req: AgencyRequest, res, next) => {
  try {
    const update: Record<string, unknown> = {};
    if (typeof req.body.active === 'boolean') update.active = req.body.active;
    for (const field of ['title', 'description', 'image', 'route', 'duration', 'itinerary', 'tripType', 'vehicleType', 'boardingPoint', 'dropOffDestination', 'vehiclePlateDriver'] as const) {
      if (typeof req.body[field] === 'string') update[field] = req.body[field].trim();
    }
    if (req.body.type === 'Tour package' || req.body.type === 'Transportation') update.type = req.body.type;
    if (req.body.price !== undefined) update.price = Number(req.body.price);
    if (req.body.availableSeats !== undefined) update.availableSeats = Number(req.body.availableSeats);
    for (const field of ['tags', 'includedServices'] as const) {
      if (Array.isArray(req.body[field])) update[field] = req.body[field].filter((item: unknown): item is string => typeof item === 'string').map((item: string) => item.trim()).filter(Boolean).slice(0, field === 'tags' ? 12 : 20);
    }
    if (!Object.keys(update).length) return res.status(400).json({ message: 'No listing changes were provided.' });
    if (typeof update.title === 'string' && (update.title.length < 3 || update.title.length > 120)) return res.status(400).json({ message: 'Enter a service name between 3 and 120 characters.' });
    if (typeof update.description === 'string' && update.description.length > 2000) return res.status(400).json({ message: 'Description must be 2,000 characters or fewer.' });
    if (typeof update.route === 'string' && update.route.length > 160) return res.status(400).json({ message: 'Route must be 160 characters or fewer.' });
    if (typeof update.duration === 'string' && update.duration.length > 80) return res.status(400).json({ message: 'Duration must be 80 characters or fewer.' });
    if (typeof update.itinerary === 'string' && update.itinerary.length > 3000) return res.status(400).json({ message: 'Itinerary must be 3,000 characters or fewer.' });
    if (update.price !== undefined && (!Number.isSafeInteger(update.price) || Number(update.price) < 1)) return res.status(400).json({ message: 'Enter a valid price in NPR.' });
    if (update.availableSeats !== undefined && (!Number.isSafeInteger(update.availableSeats) || Number(update.availableSeats) < 0)) return res.status(400).json({ message: 'Enter a valid available seat count.' });
    if (typeof update.image === 'string' && update.image && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(update.image) || update.image.length > 2_100_000)) return res.status(400).json({ message: 'Choose a JPG, PNG, or WebP image under 1.5 MB.' });
    const listing = await AgencyListing.findOneAndUpdate({ _id: req.params.id, agencyId: req.agencyId }, { $set: update }, { new: true, runValidators: true }).lean();
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    return res.json({ listing });
  } catch (error) { return next(error); }
});

router.delete('/:id', requireAgency, async (req: AgencyRequest, res, next) => {
  try {
    const listing = await AgencyListing.findOneAndDelete({ _id: req.params.id, agencyId: req.agencyId }).select('_id').lean();
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    return res.json({ deletedId: String(listing._id) });
  } catch (error) { return next(error); }
});

export default router;
