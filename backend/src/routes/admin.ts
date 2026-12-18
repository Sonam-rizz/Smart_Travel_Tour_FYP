import { Router, type NextFunction, type Request, type Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { User } from '../models/User.js';
import { sendAgencyApprovedEmail } from '../services/email.js';

const router = Router();

router.use((req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return res.status(401).json({ message: 'Admin sign-in required.' });
  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    if (payload.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
    next();
  } catch { return res.status(401).json({ message: 'Your admin session has expired. Sign in again.' }); }
});

router.get('/agencies', async (_req, res, next) => {
  try {
    const agencies = await User.find({ role: 'travel-agency' }).select('fullName email phone agencyApprovalStatus companyDocument.name companyDocument.contentType createdAt').sort({ createdAt: -1 }).lean();
    res.json({ agencies });
  } catch (error) { next(error); }
});

router.get('/agencies/:id/document', async (req, res, next) => {
  try {
    const agency = await User.findOne({ _id: req.params.id, role: 'travel-agency' }).select('+companyDocument.data').lean();
    if (!agency?.companyDocument?.data) return res.status(404).json({ message: 'Company document not found.' });
    res.json({ name: agency.companyDocument.name, contentType: agency.companyDocument.contentType, data: agency.companyDocument.data });
  } catch (error) { next(error); }
});

router.patch('/agencies/:id/review', async (req, res, next) => {
  try {
    const status = req.body.status;
    if (status !== 'approved' && status !== 'rejected') return res.status(400).json({ message: 'Choose approve or reject.' });
    const agency = await User.findOneAndUpdate({ _id: req.params.id, role: 'travel-agency' }, { $set: { agencyApprovalStatus: status } }, { new: true }).select('fullName email phone agencyApprovalStatus createdAt').lean();
    if (!agency) return res.status(404).json({ message: 'Agency application not found.' });
    if (status === 'approved') {
      try { await sendAgencyApprovedEmail(agency.email, agency.fullName); }
      catch (error) { return res.status(502).json({ agency, message: `${agency.fullName} was approved, but the email could not be sent. ${error instanceof Error ? error.message : ''}` }); }
    }
    return res.json({ agency, message: status === 'approved' ? 'Agency approved and email notification sent.' : 'Agency application rejected.' });
  } catch (error) { next(error); }
});

export default router;
