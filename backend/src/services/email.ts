import nodemailer from 'nodemailer';

type EmailDelivery = 'email' | 'development';

export async function notifyAdminAgencyApplication(agency: { fullName: string; email: string; phone: string; documentName: string; documentType: string; documentData: string }): Promise<void> {
  const recipient = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.SMTP_USER;
  if (!recipient) {
    if (process.env.NODE_ENV === 'production') throw new Error('Set ADMIN_NOTIFICATION_EMAIL to receive agency application alerts.');
    console.info(`[Agency application notification] ${agency.fullName} (${agency.email}, ${agency.phone}) submitted a verified application. Document: ${agency.documentName}`);
    return;
  }
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.OTP_FROM_EMAIL || user;
  if ((!host && !user && !password) && process.env.NODE_ENV !== 'production') {
    console.info(`[Agency application notification] Would email ${recipient}: ${agency.fullName} (${agency.email}, ${agency.phone}) applied. Document: ${agency.documentName}`);
    return;
  }
  if (!host || !user || !password || !from) throw new Error('SMTP email settings are incomplete.');
  const transporter = nodemailer.createTransport({ host, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465, auth: { user, pass: password } });
  try {
    await transporter.sendMail({
      from: `Smart Travel Nepal <${from}>`, to: recipient,
      subject: `Agency approval request: ${agency.fullName}`,
      text: `A travel agency has verified its email and is requesting platform access.\n\nAgency: ${agency.fullName}\nEmail: ${agency.email}\nPhone: ${agency.phone}\nReview the attached company document before approving access.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#202624"><h2 style="color:#005e5a">Travel agency application</h2><p>A verified travel agency is requesting platform access.</p><p><b>Agency:</b> ${agency.fullName.replace(/[&<>"']/g, '')}<br><b>Email:</b> ${agency.email}<br><b>Phone:</b> ${agency.phone}</p><p>The company document is attached for your review.</p></div>`,
      attachments: [{ filename: agency.documentName.replace(/[\\/]/g, '_'), content: Buffer.from(agency.documentData, 'base64'), contentType: agency.documentType }],
    });
  } catch (error) {
    console.error('SMTP rejected the agency application notification:', error instanceof Error ? error.message : error);
    throw new Error('The admin notification email could not be sent. Check SMTP and ADMIN_NOTIFICATION_EMAIL.');
  } finally { transporter.close(); }
}

export async function sendAgencyApprovedEmail(to: string, name: string): Promise<void> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.OTP_FROM_EMAIL || user;
  const subject = 'Your Smart Travel Nepal agency is approved';
  const text = `Hello ${name}, your travel agency account has been approved. You can now sign in to Smart Travel Nepal.`;
  if ((!host && !user && !password) && process.env.NODE_ENV !== 'production') {
    console.info(`[Agency approval email development mode] ${subject} for ${to}: ${text}`);
    return;
  }
  if (!host || !user || !password || !from) throw new Error('SMTP email settings are incomplete.');
  const transporter = nodemailer.createTransport({ host, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465, auth: { user, pass: password } });
  try {
    await transporter.sendMail({ from: `Smart Travel Nepal <${from}>`, to, subject, text, html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#202624"><h2 style="color:#005e5a">Your agency is approved</h2><p>Hello ${name.replace(/[&<>"']/g, '')},</p><p>Your Smart Travel Nepal agency application has been approved. You can now sign in and access the Agency Portal.</p></div>` });
  } finally { transporter.close(); }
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
