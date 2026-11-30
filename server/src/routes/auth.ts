import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function issueToken(id: string, role: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  return jwt.sign({ sub: id, role }, secret, { expiresIn: '7d' });
}

router.post('/register', async (req, res, next) => {
  try {
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = req.body.role === 'travel-agency' ? 'travel-agency' : req.body.role === 'traveler' ? 'traveler' : null;

    if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ message: 'Enter a name between 2 and 100 characters.' });
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (phone.length < 7 || phone.length > 25) return res.status(400).json({ message: 'Enter a valid phone number.' });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' });
    if (!role) return res.status(400).json({ message: 'Choose Traveler or Travel Agency.' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account with that email already exists.' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ fullName, email, phone, passwordHash, role, ...(role === 'travel-agency' ? { agencyApprovalStatus: 'pending' } : {}) });
    return res.status(201).json({ token: issueToken(String(user._id), role), user: { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role, agencyApprovalStatus: user.agencyApprovalStatus } });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return res.status(409).json({ message: 'An account with that email already exists.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!emailPattern.test(email) || !password) return res.status(400).json({ message: 'Enter your email and password.' });
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    return res.json({ token: issueToken(String(user._id), user.role), user: { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role, agencyApprovalStatus: user.agencyApprovalStatus } });
  } catch (error) {
    next(error);
  }
});

export default router;
