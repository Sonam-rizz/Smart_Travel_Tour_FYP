import { Router, type Request, type Response, type NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { User } from '../models/User.js';
import { sendAgencyApprovalEmail } from '../services/email.js';

const router = Router();

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return res.status(401).json({ message: 'Admin sign-in required.' });
  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    if (payload.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
    next();
  } catch {
    return res.status(401).json({ message: 'Your admin session has expired. Please sign in again.' });
  }
}

router.use(requireAdmin);

router.get('/agencies', async (req, res, next) => {
  try {
    const status = req.query.status;
    const filter: Record<string, unknown> = { role: 'travel-agency' };
    if (status === 'pending' || status === 'approved' || status === 'rejected') filter.agencyApprovalStatus = status;
    const agencies = await User.find(filter).select('fullName email phone agencyApprovalStatus createdAt').sort({ createdAt: -1 }).lean();
    res.json({ agencies });
  } catch (error) { next(error); }
});

router.patch('/agencies/:id/review', async (req, res, next) => {
  try {
    const status = req.body.status;
    if (status !== 'approved' && status !== 'rejected') return res.status(400).json({ message: 'Choose approve or reject.' });
    const agency = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'travel-agency' },
      { $set: { agencyApprovalStatus: status } },
      { new: true },
    ).select('fullName email phone agencyApprovalStatus createdAt').lean();
    if (!agency) return res.status(404).json({ message: 'Agency application not found.' });
    let emailDelivery: 'email' | 'development' = 'development';
    if (status === 'approved') {
      try {
        emailDelivery = (await sendAgencyApprovalEmail(agency.email, agency.fullName)).delivery;
      } catch (error) {
        return res.status(502).json({ agency, message: error instanceof Error ? `${agency.fullName} was approved, but the email could not be sent. ${error.message}` : 'Agency approved, but the email could not be sent.' });
      }
    }
    res.json({ agency, emailDelivery, message: status === 'approved' ? `Agency approved. Approval email ${emailDelivery === 'email' ? 'sent' : 'logged in development mode'}.` : 'Agency application rejected.' });
  } catch (error) { next(error); }
});

export default router;
