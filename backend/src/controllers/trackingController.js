const crypto = require('crypto');
const pool = require('../db');
const { sendMail } = require('../utils/mailer');

async function createTrackingLink(req, res) {
  try {
    const { studentEmail, studentName, regNo, phone, tutorEmail, hodEmail } = req.body;
    if (!studentEmail || !studentName || !regNo || !phone || !tutorEmail || !hodEmail) {
      return res.status(400).json({ message: 'studentEmail, studentName, regNo, phone, tutorEmail and hodEmail are required' });
    }

    const token = crypto.randomBytes(16).toString('hex');

    await pool.query(
      `INSERT INTO tracking_links (token, student_email, student_name, reg_no, phone, tutor_email, hod_email)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [token, studentEmail, studentName, regNo, phone, tutorEmail, hodEmail]
    );

    const host = process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`;
    const link = `${host}/track/${token}`;

    // Send link to student (best-effort)
    sendMail({
      to: studentEmail,
      subject: 'Your OD Tracking Link',
      text: `Click to start tracking: ${link}`,
      html: `<p>Click to start tracking: <a href="${link}">${link}</a></p>`,
    }).catch((e) => console.warn('Failed to send student email:', e.message));

    res.status(201).json({ trackingLink: link, token });
  } catch (error) {
    console.error('createTrackingLink error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

async function postTrackingLocation(req, res) {
  try {
    const { token, latitude, longitude, accuracy } = req.body;
    if (!token || typeof latitude === 'undefined' || typeof longitude === 'undefined') return res.status(400).json({ message: 'token, latitude and longitude required' });

    const tRes = await pool.query('SELECT * FROM tracking_links WHERE token=$1 AND is_active=true', [token]);
    if (tRes.rows.length === 0) return res.status(400).json({ message: 'Invalid or inactive token' });

    const tracking = tRes.rows[0];

    // Log incoming GPS for debugging and store as a tracking_locations record (with audit data)
    const receivedAt = new Date().toISOString();
    console.log('GPS RECEIVED:', latitude, longitude, 'at', receivedAt);

    const userAgent = req.get('user-agent') || null;
    const ip = (req.headers['x-forwarded-for'] || req.ip || (req.connection && req.connection.remoteAddress) || null);
    const raw = { ...req.body };

    await pool.query(
      `INSERT INTO tracking_locations (tracking_id, latitude, longitude, accuracy, user_agent, ip_address, raw_payload, received_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [tracking.id, latitude, longitude, accuracy || null, userAgent, ip, JSON.stringify(raw), new Date()]
    );

    const mapLink = `https://www.google.com/maps?q=${latitude},${longitude}`;

    // notify tutor and hod (best-effort)
    const recipients = [];
    if (tracking.tutor_email) recipients.push(tracking.tutor_email);
    if (tracking.hod_email) recipients.push(tracking.hod_email);

    const host = process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`;

    if (recipients.length > 0) {
      sendMail({
        to: recipients.join(','),
        subject: `OD Location for ${tracking.student_name}`,
        text: `Student ${tracking.student_name} (Reg: ${tracking.reg_no}, Phone: ${tracking.phone}) reported location: ${mapLink}`,
         html: `<p>Student <strong>${tracking.student_name}</strong> (Reg: ${tracking.reg_no}, Phone: ${tracking.phone}) reported location: <a href="${mapLink}">${mapLink}</a></p>
           <p>View details: <a href="${host}/view/${token}">${host}/view/${token}</a></p>`,
      }).catch((e) => console.warn('Failed to send notifications:', e.message));
    }

    res.json({ success: true, mapLink });
  } catch (error) {
    console.error('postTrackingLocation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getTrackingDetails(req, res) {
  try {
    const { token } = req.params;
    const tRes = await pool.query('SELECT id, token, student_email, student_name, reg_no, phone, tutor_email, hod_email, created_at, is_used FROM tracking_links WHERE token=$1', [token]);
    if (tRes.rows.length === 0) return res.status(404).json({ message: 'Not found' });
    const tracking = tRes.rows[0];
    res.json({ tracking });
  } catch (error) {
    console.error('getTrackingDetails error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createTrackingLink,
  postTrackingLocation,
  getTrackingDetails,
};
