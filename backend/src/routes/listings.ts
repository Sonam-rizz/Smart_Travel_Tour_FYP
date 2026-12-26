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
    if (title.length < 3 || title.length > 120) return res.status(400).json({ message: 'Enter a service name between 3 and 120 characters.' });
    if (type !== 'Tour package' && type !== 'Transportation') return res.status(400).json({ message: 'Choose a tour package or transportation service.' });
    if (!Number.isSafeInteger(price) || price < 1) return res.status(400).json({ message: 'Enter a valid price in NPR.' });
    if (description.length > 2000) return res.status(400).json({ message: 'Description must be 2,000 characters or fewer.' });
    if (image && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image) || image.length > 2_100_000)) return res.status(400).json({ message: 'Choose a JPG, PNG, or WebP image under 1.5 MB.' });
    const listing = await AgencyListing.create({ agencyId: req.agencyId, title, type, description, price, image });
    return res.status(201).json({ listing });
  } catch (error) { return next(error); }
});

router.patch('/:id', requireAgency, async (req: AgencyRequest, res, next) => {
  try {
    const active = req.body.active;
    if (typeof active !== 'boolean') return res.status(400).json({ message: 'Choose whether the listing is active.' });
    const listing = await AgencyListing.findOneAndUpdate({ _id: req.params.id, agencyId: req.agencyId }, { $set: { active } }, { new: true, runValidators: true }).lean();
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    return res.json({ listing });
  } catch (error) { return next(error); }
});

export default router;
