const nodemailer = require('nodemailer');
require('dotenv').config();

// create transport using environment variables
let transporter = null;
let mailerAvailable = false;

if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  transporter.verify((err) => {
    if (err) {
      console.error('Mail transporter configuration error:', err.message || err);
      transporter = null;
      mailerAvailable = false;
    } else {
      console.log('✓ Mail transporter ready');
      mailerAvailable = true;
    }
  });
} else {
  console.warn('Mail transporter not configured (SMTP_* env vars missing). Falling back to console logging.');
}

async function sendMail({ to, subject, text, html }) {
  // If transporter not available, fallback to console logging (dev-safe)
  if (!transporter) {
    console.log('--- Mailer fallback (not sending) ---');
    console.log('From:', process.env.MAIL_FROM || 'no-reply@example.com');
    console.log('To:', to);
    console.log('Subject:', subject);
    if (text) console.log('Text:', text);
    if (html) console.log('HTML:', html);
    console.log('--- End Mailer fallback ---');
    return { accepted: [], fallback: true };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    return info;
  } catch (err) {
    console.error('Failed to send mail, falling back to console log:', err.message || err);
    console.log('Mail fallback content:', { to, subject, text, html });
    return { accepted: [], error: err.message };
  }
}

module.exports = {
  sendMail,
};
