import { createHash, randomBytes } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { Schema, model } from 'mongoose';
import jwt from 'jsonwebtoken';
import { User } from './models/User.js';

const Session = model('WebSession', new Schema({
  keyHash: { type: String, required: true },
  digest: { type: String, unique: true, required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, expires: 0, required: true },
}));
const cookie = 'smartTravelSession';
const options = () => ({
  httpOnly: true, sameSite: 'strict' as const, path: '/api',
  secure: process.env.NODE_ENV === 'production',
});
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function cookieValue(req: Request) {
  return req.headers.cookie?.match(/(?:^|;\s*)smartTravelSession=([a-f0-9]{64})(?:;|$)/)?.[1];
}

export async function credentials(req: Request, res: Response, id: string, role: string) {
  const key = req.get('X-Web-Key');
  // Native clients continue using the existing bearer API.
  if (!key) return { token: jwt.sign({ sub: id, role }, process.env.JWT_SECRET!, { expiresIn: '7d' }) };
  const remember = req.path === '/login' && req.get('X-Remember') === 'yes';
  const lifetime = (remember ? 168 : 8) * 3600000;
  const value = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + lifetime;
  const previous = cookieValue(req);
  if (previous) await Session.deleteOne({ digest: hash(previous) });
  await Session.create({ digest: hash(value), user: id, expiresAt, keyHash: hash(key) });
  res.cookie(cookie, value, { ...options(), ...(remember ? { maxAge: lifetime } : {}) });
  return { expiresAt };
}

export const webSessions = Router();
webSessions.use(async (req, res, next) => {
  const key = req.headers.authorization?.match(/^Bearer web\.([a-f0-9]{64})$/)?.[1];
  if (!key && !['/auth/session', '/auth/logout'].includes(req.path)) return next();
  res.set('Cache-Control', 'no-store');
  const value = cookieValue(req);
  const denied = () => res.status(401).json({ message: 'Please sign in again.' });
  if (!value || !key) return denied();
  try {
    const filter = { digest: hash(value), keyHash: hash(key) };
    if (req.path === '/auth/logout' && req.method === 'POST') {
      if ((await Session.deleteOne(filter)).deletedCount) res.clearCookie(cookie, options());
      return res.sendStatus(204);
    }
    const session = await Session.findOne({ ...filter, expiresAt: { $gt: new Date() } });
    if (!session) return denied();
    const user = await User.findById(session.user).select('fullName role agencyApprovalStatus');
    if (!user || (user.role === 'travel-agency' && user.agencyApprovalStatus !== 'approved')) return denied();
    const { fullName, role } = user;
    if (req.path === '/auth/session' && req.method === 'GET') {
      return res.json({ fullName, role, expiresAt: session.expiresAt.getTime() });
    }
    // Adapt the verified identity for existing routers without exposing a JWT to the browser.
    req.headers.authorization = 'Bearer ' + jwt.sign({ sub: String(user._id), role }, process.env.JWT_SECRET!, { expiresIn: '30s' });
    next();
  } catch (error) { next(error); }
});
