import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { OtpChallenge, type OtpPurpose } from '../models/OtpChallenge.js';
import { User } from '../models/User.js';
import { notifyAdminAgencyApplication, sendOtpEmail } from '../services/email.js';

const router = Router();

function agencyApplicationReference(userId: unknown) {
  return `AG-${String(userId).slice(-6).toUpperCase()}`;
}
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const otpLifetimeMs = 10 * 60 * 1000;
const resendDelayMs = 30 * 1000;
const maxOtpAttempts = 5;

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured.');
  return secret;
}

function issueToken(id: string, role: string) {
  return jwt.sign({ sub: id, role }, jwtSecret(), { expiresIn: '7d' });
}

function maskEmail(email: string) {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  return `${name[0]}${'•'.repeat(Math.min(5, Math.max(3, name.length - 1)))}@${domain}`;
}

function hashOtp(email: string, purpose: OtpPurpose, code: string) {
  return createHmac('sha256', process.env.OTP_SECRET || jwtSecret())
    .update(`${email}:${purpose}:${code}`)
    .digest('hex');
}

function newOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

async function createAndSendOtp({
  email,
  purpose,
  registration,
  userId,
  enforceCooldown = true,
}: {
  email: string;
  purpose: OtpPurpose;
  registration?: { fullName: string; phone: string; passwordHash: string; role: 'traveler' | 'travel-agency'; documentName?: string; documentType?: string; documentData?: string };
  userId?: string;
  enforceCooldown?: boolean;
}) {
  await OtpChallenge.deleteMany({ email, purpose: { $ne: purpose } });
  const previous = await OtpChallenge.findOne({ email, purpose });
  if (enforceCooldown && previous && Date.now() - previous.requestedAt.getTime() < resendDelayMs) {
    throw new Error('Please wait 30 seconds before requesting another code.');
  }

  const code = newOtp();
  const now = new Date();
  await OtpChallenge.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      codeHash: hashOtp(email, purpose, code),
      expiresAt: new Date(now.getTime() + otpLifetimeMs),
      deleteAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      attempts: 0,
      requestedAt: now,
      registration,
      userId,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  try {
    const result = await sendOtpEmail(email, code);
    return { delivery: result.delivery, developmentCode: result.delivery === 'development' ? code : undefined };
  } catch (error) {
    await OtpChallenge.deleteOne({ email, purpose });
    throw error;
  }
}

async function verifyOtp(email: string, code: string, purpose: OtpPurpose) {
  const challenge = await OtpChallenge.findOne({ email, purpose });
  if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
    throw new Error('That code has expired. Request a new one and try again.');
  }
  if (challenge.attempts >= maxOtpAttempts) {
    throw new Error('Too many incorrect attempts. Wait 30 seconds, then request a new code.');
  }

  const submitted = Buffer.from(hashOtp(email, challenge.purpose, code), 'hex');
  const expected = Buffer.from(challenge.codeHash, 'hex');
  if (submitted.length !== expected.length || !timingSafeEqual(submitted, expected)) {
    challenge.attempts += 1;
    await challenge.save();
    throw new Error(`That code is incorrect. ${maxOtpAttempts - challenge.attempts} attempts remaining.`);
  }
  return challenge;
}

function badRequest(res: import('express').Response, error: unknown) {
  const message = error instanceof Error ? error.message : 'The request could not be completed.';
  const status = message.startsWith('Please wait') ? 429 : 400;
  return res.status(status).json({ message });
}

router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!emailPattern.test(email) || !password) return res.status(400).json({ message: 'Enter your email and password.' });

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    if (user.role === 'travel-agency' && user.agencyApprovalStatus !== 'approved') {
      if (user.agencyApprovalStatus === 'rejected') {
        return res.status(403).json({ message: 'Your agency application was not approved. Contact support for details.', agencyApplicationRejected: true });
      }
      return res.status(403).json({
        message: 'Your agency application is awaiting admin review.',
        agencyApprovalPending: true,
        user: {
          fullName: user.fullName,
          role: user.role,
          agencyApprovalStatus: 'pending',
          applicationReference: agencyApplicationReference(user._id),
          createdAt: user.createdAt,
          companyDocument: { name: user.companyDocument?.name },
        },
      });
    }

    return res.json({
      token: issueToken(String(user._id), user.role),
      user: { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role, agencyApprovalStatus: user.agencyApprovalStatus },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = req.body.role === 'travel-agency' ? 'travel-agency' : req.body.role === 'traveler' ? 'traveler' : null;
    const documentName = typeof req.body.documentName === 'string' ? req.body.documentName.slice(0, 180) : '';
    const documentType = typeof req.body.documentType === 'string' ? req.body.documentType : '';
    const documentData = typeof req.body.documentData === 'string' ? req.body.documentData : '';

    if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ message: 'Enter a name between 2 and 100 characters.' });
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!/^\d{10}$/.test(phone)) return res.status(400).json({ message: 'Enter a phone number with exactly 10 digits.' });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' });
    if (!/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) return res.status(400).json({ message: 'Include at least one number and one special character in your password.' });
    if (password !== req.body.confirmPassword) return res.status(400).json({ message: 'Your passwords do not match.' });
    if (!role) return res.status(400).json({ message: 'Choose Traveler or Travel Agency.' });
    if (role === 'travel-agency' && (!documentName || !['application/pdf', 'image/jpeg', 'image/png'].includes(documentType) || !/^[A-Za-z0-9+/]+={0,2}$/.test(documentData) || documentData.length > 4_200_000)) return res.status(400).json({ message: 'Attach a valid PDF, JPG, or PNG company document under 3 MB.' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account with that email already exists.' });

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await createAndSendOtp({
      email,
      purpose: 'registration',
      registration: { fullName, phone, passwordHash, role, ...(role === 'travel-agency' ? { documentName, documentType, documentData } : {}) },
    });
    return res.status(202).json({
      message: 'Code sent. Enter the verification code sent to your email.',
      destination: maskEmail(email),
      ...(result.developmentCode ? { developmentCode: result.developmentCode } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Please wait')) return badRequest(res, error);
    if (error instanceof Error && (error.message.startsWith('SMTP') || error.message.startsWith('We could not send') || error.message.startsWith('Email delivery'))) return res.status(503).json({ message: error.message });
    next(error);
  }
});

router.post('/verify-otp', async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body.code === 'string' ? req.body.code.replace(/\s/g, '') : '';
    const purpose = req.body.purpose === 'password-reset' ? 'password-reset' : req.body.purpose === 'registration' ? 'registration' : null;
    if (!emailPattern.test(email) || !/^\d{6}$/.test(code) || !purpose) return res.status(400).json({ message: 'Enter the email address, six-digit code, and request type.' });
    const challenge = await verifyOtp(email, code, purpose);
    if (challenge.purpose === 'registration') {
      if (!challenge.registration) return res.status(400).json({ message: 'This registration request is incomplete. Start again.' });
      if (await User.exists({ email })) {
        await challenge.deleteOne();
        return res.status(409).json({ message: 'An account with that email already exists.' });
      }
      const { fullName, phone, passwordHash, role } = challenge.registration;
      if (role === 'travel-agency') {
        const { documentName, documentType, documentData } = challenge.registration;
        if (!documentName || !documentType || !documentData) return res.status(400).json({ message: 'The company document is missing. Please restart agency registration.' });
        await notifyAdminAgencyApplication({ fullName, email, phone, documentName, documentType, documentData });
      }
      const user = await User.create({
        fullName,
        email,
        phone,
        passwordHash,
        role,
        ...(role === 'travel-agency' ? { agencyApprovalStatus: 'pending' } : {}),
        ...(role === 'travel-agency' ? { companyDocument: { name: challenge.registration.documentName, contentType: challenge.registration.documentType, data: challenge.registration.documentData } } : {}),
      });
      await challenge.deleteOne();
      if (role === 'travel-agency') {
        return res.status(202).json({
          agencyApprovalPending: true,
          message: 'Your email is verified. Your agency account will be available after admin approval.',
          user: {
            id: String(user._id),
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            agencyApprovalStatus: user.agencyApprovalStatus,
            applicationReference: agencyApplicationReference(user._id),
            createdAt: user.createdAt,
            companyDocument: { name: user.companyDocument?.name },
          },
        });
      }
      return res.status(201).json({
        token: issueToken(String(user._id), role),
        user: { id: String(user._id), fullName: user.fullName, email: user.email, role: user.role, agencyApprovalStatus: user.agencyApprovalStatus },
      });
    }
    if (challenge.purpose !== 'password-reset' || !challenge.userId) return res.status(400).json({ message: 'This password reset request is no longer valid. Request a new code.' });
    const resetToken = jwt.sign({ sub: String(challenge.userId), purpose: 'password-reset' }, jwtSecret(), { expiresIn: '10m' });
    await challenge.deleteOne();
    return res.json({ resetToken });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('code') || error.message.includes('attempt') || error.message.includes('expired'))) return badRequest(res, error);
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return res.status(409).json({ message: 'An account with that email already exists.' });
    next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    const user = await User.findOne({ email });
    if (!user) return res.json({ message: 'If an account exists for that email, a verification code has been sent.' });
    const result = await createAndSendOtp({ email, purpose: 'password-reset', userId: String(user._id) });
    return res.json({
      message: 'Code sent. Enter the verification code sent to your email.',
      destination: maskEmail(email),
      ...(result.developmentCode ? { developmentCode: result.developmentCode } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Please wait')) return res.status(429).json({ message: error.message });
    if (error instanceof Error && (error.message.startsWith('SMTP') || error.message.startsWith('We could not send') || error.message.startsWith('Email delivery'))) return res.status(503).json({ message: error.message });
    next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const authorization = req.get('authorization') || '';
    const resetToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 72) return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' });
    if (!/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) return res.status(400).json({ message: 'Include at least one number and one special character in your password.' });
    let payload: string | JwtPayload;
    try {
      payload = jwt.verify(resetToken, jwtSecret());
    } catch {
      return res.status(401).json({ message: 'Your reset session expired. Request a new verification code.' });
    }
    if (typeof payload === 'string' || payload.purpose !== 'password-reset' || typeof payload.sub !== 'string') {
      return res.status(401).json({ message: 'This password reset request is not valid.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await User.updateOne({ _id: payload.sub }, { $set: { passwordHash } });
    if (!result.matchedCount) return res.status(404).json({ message: 'The account could not be found.' });
    return res.json({ message: 'Your password has been updated. You can now log in.' });
  } catch (error) {
    next(error);
  }
});

router.post('/resend-otp', async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });

    const requestedPurpose = req.body.purpose === 'password-reset' ? 'password-reset' : req.body.purpose === 'registration' ? 'registration' : null;
    if (!requestedPurpose) return res.status(400).json({ message: 'Start a new code request and try again.' });
    const previous = await OtpChallenge.findOne({ email, purpose: requestedPurpose });
    if (!previous) return res.status(400).json({ message: 'This code request expired. Start again.' });
    let result: Awaited<ReturnType<typeof createAndSendOtp>>;
    if (previous.purpose === 'registration') {
      if (!previous.registration) return res.status(400).json({ message: 'This registration request is incomplete. Start again.' });
      result = await createAndSendOtp({ email, purpose: 'registration', registration: previous.registration });
    } else {
      const user = await User.findOne({ email });
      if (!user) return res.json({ message: 'If an account exists for that email, a verification code has been sent.' });
      result = await createAndSendOtp({ email, purpose: 'password-reset', userId: String(user._id) });
    }
    return res.json({
      message: 'A new verification code has been sent.',
      destination: maskEmail(email),
      ...(result.developmentCode ? { developmentCode: result.developmentCode } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Please wait')) return res.status(429).json({ message: error.message });
    if (error instanceof Error && (error.message.startsWith('SMTP') || error.message.startsWith('We could not send') || error.message.startsWith('Email delivery'))) return res.status(503).json({ message: error.message });
    next(error);
  }
});

export default router;
