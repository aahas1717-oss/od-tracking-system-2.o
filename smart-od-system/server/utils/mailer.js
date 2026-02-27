const nodemailer = require('nodemailer');

// Validate email configuration
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn('[WARN] Email credentials not configured. Email sending will fail.');
  console.warn('[WARN] Set EMAIL_USER and EMAIL_PASS in .env file.');
}

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify transporter configuration on startup
transporter.verify((err, success) => {
  if (err) {
    console.error('[EMAIL] Transporter verification failed:', err.message);
  } else if (success) {
    console.log('[EMAIL] Transporter is ready');
  }
});

module.exports = async function sendMail({ to, subject, text, html }) {
  try {
    // Validate inputs
    if (!to) throw new Error('Recipient email is required');
    if (!subject) throw new Error('Subject is required');
    if (!html && !text) throw new Error('Email body (html or text) is required');

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) throw new Error(`Invalid email: ${to}`);

    const info = await transporter.sendMail({
      from: `${process.env.FROM_NAME || 'Smart OD System'} <${process.env.FROM_EMAIL || process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html
    });

    console.log('[EMAIL SUCCESS]', {
      messageId: info.messageId,
      to,
      subject,
      timestamp: new Date().toISOString()
    });

    return info;
  } catch (err) {
    console.error('[EMAIL ERROR]', {
      error: err.message,
      to,
      subject,
      timestamp: new Date().toISOString()
    });
    throw err;
  }
};
