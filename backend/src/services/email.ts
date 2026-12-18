import nodemailer from 'nodemailer';

type EmailDelivery = 'email' | 'development';

async function sendEmail(to: string, subject: string, text: string, html: string): Promise<EmailDelivery> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.OTP_FROM_EMAIL || user;

  if ((!host && !user && !password) || ((!user || !password) && process.env.NODE_ENV !== 'production')) {
    console.info(`[Email development mode] ${subject} for ${to}: ${text}`);
    return 'development';
  }
  if (!host || !user || !password || !from) throw new Error('SMTP email settings are incomplete.');
  const transporter = nodemailer.createTransport({ host, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465, auth: { user, pass: password } });
  try {
    await transporter.sendMail({ from: `Smart Travel Nepal <${from}>`, to, subject, text, html });
    return 'email';
  } catch (error) {
    console.error('SMTP rejected the email:', error instanceof Error ? error.message : error);
    throw new Error('We could not send the email. Check the SMTP settings and recipient address.');
  } finally { transporter.close(); }
}

export async function sendAgencyApprovalEmail(to: string, name: string): Promise<{ delivery: EmailDelivery }> {
  const subject = 'Your Smart Travel Nepal agency is approved';
  const text = `Hello ${name}, your travel agency account has been approved. You can now sign in to the Smart Travel Nepal Agency Portal.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#202624"><h2 style="color:#005e5a">Your agency is approved</h2><p>Hello ${name.replace(/[&<>"']/g, '')},</p><p>Your Smart Travel Nepal travel agency account has been approved. You can now sign in to the Agency Portal and manage your travel services.</p><p>We look forward to working with you.</p><p>Smart Travel Nepal</p></div>`;
  return { delivery: await sendEmail(to, subject, text, html) };
}

export async function sendOtpEmail(to: string, code: string): Promise<{ delivery: EmailDelivery }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.OTP_FROM_EMAIL || user;

  if ((!host && !user && !password) || (!user || !password) && process.env.NODE_ENV !== 'production') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email delivery is not configured. Set the SMTP settings before enabling OTP in production.');
    }
    console.info(`[OTP development mode] Code for ${to}: ${code}`);
    return { delivery: 'development' };
  }
  if (!host || !user || !password || !from) {
    throw new Error('SMTP email settings are incomplete.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465,
    auth: { user, pass: password },
  });

  try {
    await transporter.sendMail({
      from: `Smart Travel Nepal <${from}>`,
      to,
      subject: 'Your Smart Travel Nepal verification code',
      text: `Your verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#202624"><h2 style="color:#005e5a">Verify your email</h2><p>Enter this code in Smart Travel Nepal to continue:</p><p style="font-size:28px;font-weight:700;letter-spacing:8px;color:#005e5a">${code}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p></div>`,
    });
    return { delivery: 'email' };
  } catch (error) {
    console.error('SMTP rejected the OTP email:', error instanceof Error ? error.message : error);
    throw new Error('We could not send the verification email. Check the SMTP settings and recipient address.');
  } finally {
    transporter.close();
  }
}
