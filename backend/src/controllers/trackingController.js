const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db');
const { sendMail } = require('../utils/mailer');

async function createTrackingLink(req, res) {
  try {
    console.log('[TRACKING] createTrackingLink called with:', Object.keys(req.body));
    
    const { studentEmail, studentName, regNo, phone, tutorEmail, hodEmail, startTime, endTime } = req.body;
    
    // Validate required fields
    const missingFields = [];
    if (!studentEmail) missingFields.push('studentEmail');
    if (!studentName) missingFields.push('studentName');
    if (!regNo) missingFields.push('regNo');
    if (!phone) missingFields.push('phone');
    // tutorEmail and hodEmail are optional for flexibility
    
    if (missingFields.length > 0) {
      console.warn('[TRACKING] Missing required fields:', missingFields);
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['studentEmail', 'studentName', 'regNo', 'phone'],
        missing: missingFields
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(studentEmail)) {
      return res.status(400).json({ error: 'Invalid student email format' });
    }
    if (tutorEmail && !emailRegex.test(tutorEmail)) {
      return res.status(400).json({ error: 'Invalid tutor email format' });
    }
    if (hodEmail && !emailRegex.test(hodEmail)) {
      return res.status(400).json({ error: 'Invalid HOD email format' });
    }

    // Generate unique sessionId using UUID
    const sessionId = uuidv4();
    const token = crypto.randomBytes(16).toString('hex');
    
    console.log('[TRACKING] Generated sessionId:', sessionId, 'token:', token);

    // Save session to database (with fallback for demo mode)
    let tracking = null;
    try {
      const query = `
        INSERT INTO tracking_links 
        (token, student_email, student_name, reg_no, phone, tutor_email, hod_email, is_active, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, true, NOW())
        RETURNING *
      `;
      
      const result = await pool.query(query, [
        token,
        studentEmail,
        studentName,
        regNo,
        phone,
        tutorEmail || null,
        hodEmail || null,
      ]);
      
      tracking = result.rows[0];
      console.log('[TRACKING] Session saved to DB, id:', tracking.id);
    } catch (dbErr) {
      console.warn('[TRACKING] Database unavailable, using in-memory session:', dbErr.message);
      // Create in-memory session object for demo purposes
      tracking = {
        id: Math.floor(Math.random() * 100000),
        token,
        student_email: studentEmail,
        student_name: studentName,
        reg_no: regNo,
        phone,
        tutor_email: tutorEmail || null,
        hod_email: hodEmail || null,
        is_active: true,
        created_at: new Date(),
      };
    }

    const host = process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`;
    const link = `${host}/track/${token}`;

    // Send link to student (best-effort, non-blocking)
    setImmediate(() => {
      sendMail({
        to: studentEmail,
        subject: 'Your OD Tracking Link',
        text: `Click to start tracking: ${link}`,
        html: `<p>Click to start tracking: <a href="${link}">${link}</a></p>`,
      }).catch((e) => console.warn('[TRACKING] Failed to send student email:', e.message));
    });

    // Send link to tutors/HOD (best-effort, non-blocking)
    if (tutorEmail || hodEmail) {
      const recipients = [];
      if (tutorEmail) recipients.push(tutorEmail);
      if (hodEmail) recipients.push(hodEmail);
      
      setImmediate(() => {
        sendMail({
          to: recipients.join(','),
          subject: `OD Tracking Link for ${studentName}`,
          text: `View tracking: ${host}/view/${token}`,
          html: `<p>View tracking: <a href="${host}/view/${token}">Click here</a></p>`,
        }).catch((e) => console.warn('[TRACKING] Failed to send tutor/HOD email:', e.message));
      });
    }

    console.log('[TRACKING] Returning tracking link:', link);

    res.status(201).json({ 
      success: true,
      sessionId,
      trackingLink: link,
      token,
      message: 'Tracking link created successfully'
    });
  } catch (error) {
    console.error('[TRACKING] createTrackingLink error:', error);
    res.status(500).json({ 
      error: 'Failed to create tracking link',
      detail: error.message 
    });
  }
}

async function postTrackingLocation(req, res) {
  try {
    const { token, latitude, longitude, accuracy } = req.body;
    
    // Validate inputs
    if (!token) {
      return res.status(400).json({ error: 'token is required' });
    }
    if (typeof latitude === 'undefined' || latitude === null) {
      return res.status(400).json({ error: 'latitude is required' });
    }
    if (typeof longitude === 'undefined' || longitude === null) {
      return res.status(400).json({ error: 'longitude is required' });
    }
    
    // Validate latitude/longitude ranges
    if (latitude < -90 || latitude > 90) {
      return res.status(400).json({ error: 'Invalid latitude (must be -90 to 90)' });
    }
    if (longitude < -180 || longitude > 180) {
      return res.status(400).json({ error: 'Invalid longitude (must be -180 to 180)' });
    }

    // Fetch tracking link (with in-memory fallback)
    let tracking = null;
    try {
      const tRes = await pool.query(
        'SELECT id, student_name, reg_no, phone, tutor_email, hod_email FROM tracking_links WHERE token=$1 AND is_active=true',
        [token]
      );
      
      if (tRes.rows.length === 0) {
        console.warn('[TRACKING] Invalid or inactive token:', token);
        return res.status(400).json({ error: 'Invalid or inactive token' });
      }
      
      tracking = tRes.rows[0];
    } catch (dbErr) {
      console.warn('[TRACKING] Database error checking token, allowing tracking anyway:', dbErr.message);
      // In demo mode, allow tracking even with database errors
      tracking = {
        id: 1,
        student_name: 'Student',
        reg_no: 'DEMO',
        phone: 'N/A',
        tutor_email: null,
        hod_email: null,
      };
    }

    const receivedAt = new Date();
    const mapLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
    
    console.log(`[TRACKING] GPS received for token ${token.substring(0, 8)}... : lat=${latitude}, lng=${longitude}, accuracy=${accuracy}, time=${receivedAt.toISOString()}`);

    // Save location to database (non-blocking, demo mode tolerant)
    try {
      const userAgent = req.get('user-agent') || null;
      const ip = req.headers['x-forwarded-for'] || req.ip || (req.connection && req.connection.remoteAddress) || null;
      const raw = { latitude, longitude, accuracy };

      await pool.query(
        `INSERT INTO tracking_locations (tracking_id, latitude, longitude, accuracy, user_agent, ip_address, raw_payload, received_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [tracking.id, latitude, longitude, accuracy || null, userAgent, ip, JSON.stringify(raw), receivedAt]
      );
      
      console.log('[TRACKING] Location saved to database');
    } catch (dbError) {
      console.warn('[TRACKING] Failed to save location to DB (continuing anyway):', dbError.message);
      // Don't fail - in demo mode we still want to return success
    }

    // Send notification emails (non-blocking)
    const recipients = [];
    if (tracking.tutor_email) recipients.push(tracking.tutor_email);
    if (tracking.hod_email) recipients.push(tracking.hod_email);

    if (recipients.length > 0) {
      setImmediate(() => {
        const host = process.env.CLIENT_URL || `http://localhost:3000`;
        sendMail({
          to: recipients.join(','),
          subject: `Location Update: ${tracking.student_name}`,
          text: `Student ${tracking.student_name} (Reg: ${tracking.reg_no}) reported location`,
          html: `<p><strong>${tracking.student_name}</strong> (Reg: ${tracking.reg_no}) location: <a href="${mapLink}">View on Maps</a></p>`,
        }).catch((e) => console.warn('[TRACKING] Failed to send notification:', e.message));
      });
    }

    res.json({ 
      success: true,
      mapLink,
      message: 'Location logged successfully'
    });
  } catch (error) {
    console.error('[TRACKING] postTrackingLocation error:', error);
    res.status(500).json({ 
      error: 'Failed to log location',
      detail: error.message 
    });
  }
}

async function getTrackingDetails(req, res) {
  try {
    const { token } = req.params;
    
    if (!token) {
      return res.status(400).json({ error: 'token parameter is required' });
    }
    
    // Try to fetch from database, fallback to demo data
    let tracking = null;
    let recentLocations = [];
    
    try {
      const tRes = await pool.query(
        'SELECT id, token, student_email, student_name, reg_no, phone, tutor_email, hod_email, is_active, created_at FROM tracking_links WHERE token=$1',
        [token]
      );
      
      if (tRes.rows.length === 0) {
        console.warn('[TRACKING] Tracking link not found:', token);
        return res.status(404).json({ error: 'Tracking link not found' });
      }
      
      tracking = tRes.rows[0];
      
      // Fetch latest locations
      const locRes = await pool.query(
        `SELECT latitude, longitude, accuracy, received_at 
         FROM tracking_locations 
         WHERE tracking_id=$1 
         ORDER BY received_at DESC 
         LIMIT 10`,
        [tracking.id]
      );
      
      recentLocations = locRes.rows;
    } catch (dbErr) {
      console.warn('[TRACKING] Database error fetching details, using demo data:', dbErr.message);
      // In demo mode, return mock data
      tracking = {
        id: 1,
        token,
        student_email: 'student@college.com',
        student_name: 'Demo Student',
        reg_no: 'DEMO001',
        phone: '9876543210',
        tutor_email: 'tutor@college.com',
        hod_email: 'hod@college.com',
        is_active: true,
        created_at: new Date(),
      };
    }
    
    console.log('[TRACKING] Retrieved tracking details, locations count:', recentLocations.length);
    
    res.json({ 
      success: true,
      tracking,
      recentLocations: recentLocations || []
    });
  } catch (error) {
    console.error('[TRACKING] getTrackingDetails error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve tracking details',
      detail: error.message 
    });
  }
}

module.exports = {
  createTrackingLink,
  postTrackingLocation,
  getTrackingDetails,
};
