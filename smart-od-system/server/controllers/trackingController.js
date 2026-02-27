const ODRequest = require('../models/ODRequest');
const LocationLog = require('../models/LocationLog');
const Student = require('../models/Student');
const sendMail = require('../utils/mailer');
const { body, validationResult } = require('express-validator');

// Throttle emails: minimum interval between emails in ms
const EMAIL_THROTTLE_MS = 15 * 60 * 1000; // 15 minutes

// GET /api/track/:token - return basic info about the OD request
exports.getTrackPage = async (req, res) => {
  try {
    const { token } = req.params;
    const od = await ODRequest.findOne({ token }).populate('student');
    if (!od) return res.status(404).json({ error: 'Invalid token' });
    res.json({ od });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// POST /api/update-location
exports.updateLocation = async (req, res) => {
  try {
    // Validate input
    const validation = [
      body('token').isUUID().withMessage('Invalid token'),
      body('lat').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
      body('lng').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude')
    ];

    // run validators manually
    await Promise.all(validation.map(v => v.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });


    const { token, lat, lng, accuracy } = req.body;
    console.debug('updateLocation called', { token, lat, lng, accuracy });

    const od = await ODRequest.findOne({ token }).populate('student');
    if (!od) {
      console.warn('updateLocation: invalid token', token);
      return res.status(404).json({ error: 'Invalid token' });
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      console.warn('updateLocation: invalid coordinates', { lat, lng });
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    // Calculate distance using Haversine
    let distance = null;
    let insideRadius = false;
    if (od.eventCollegeCoords && od.eventCollegeCoords.lat != null && od.eventCollegeCoords.lng != null) {
      const toRadians = v => v * Math.PI / 180;
      const R = 6371000; // meters
      const dLat = toRadians(latNum - od.eventCollegeCoords.lat);
      const dLon = toRadians(lngNum - od.eventCollegeCoords.lng);
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(toRadians(od.eventCollegeCoords.lat)) * Math.cos(toRadians(latNum)) * Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      distance = R * c;
      if (distance <= 200) {
        insideRadius = true;
        if (od.status !== 'reached') {
          od.status = 'reached';
          await od.save();
        }
      }
    }

    // GPS Spoof Detection: Calculate speed between last location update
    let isSuspicious = false;
    let calculatedSpeed = null;
    try {
      const lastLog = await LocationLog.findOne({ odRequest: od._id }).sort({ timestamp: -1 });
      if (lastLog) {
        // Haversine distance in meters
        const toRadians = v => v * Math.PI / 180;
        const R = 6371000;
        const dLat = toRadians(latNum - lastLog.lat);
        const dLon = toRadians(lngNum - lastLog.lng);
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(toRadians(lastLog.lat)) * Math.cos(toRadians(latNum)) * Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distBetweenLogs = R * c;
        
        // Time difference in hours
        const timeDiffMs = new Date() - lastLog.timestamp;
        const timeDiffHours = timeDiffMs / (1000 * 60 * 60);
        
        // Speed in km/h
        if (timeDiffHours > 0) {
          calculatedSpeed = (distBetweenLogs / 1000) / timeDiffHours;
          // Flag as suspicious if speed > 150 km/h
          if (calculatedSpeed > 150) {
            isSuspicious = true;
            console.warn(`[SPOOF ALERT] Student ${od.student.name}: suspicious speed ${calculatedSpeed.toFixed(2)} km/h`);
          }
        }
      }
    } catch (spoofCalcErr) {
      console.error('Error calculating spoof detection:', spoofCalcErr.message);
    }

    // Save location log with spoof detection flags
    const log = await LocationLog.create({
      odRequest: od._id,
      student: od.student._id,
      lat: latNum,
      lng: lngNum,
      accuracy,
      isSuspicious,
      calculatedSpeed
    });

    // Build professional HTML email with Google Maps link
    const googleMapsLink = `https://www.google.com/maps?q=${latNum},${lngNum}`;
    const timestamp = new Date().toISOString();
    const html = `
      <div style="font-family: Arial, sans-serif; line-height:1.6; max-width:600px; margin:0 auto;">
        <div style="background:#1a73e8; color:#fff; padding:20px; border-radius:8px 8px 0 0;">
          <h2 style="margin:0;">OD Student Location Update</h2>
        </div>
        <div style="background:#f7f8fb; padding:20px; border-radius:0 0 8px 8px; border:1px solid #e0e0e0;">
          <p><strong>Student:</strong> ${od.student.name}</p>
          <p><strong>Event College:</strong> ${od.eventCollege}</p>
          <p><strong>Timestamp:</strong> ${timestamp}</p>
          <p><strong>Latitude:</strong> <code>${latNum}</code></p>
          <p><strong>Longitude:</strong> <code>${lngNum}</code></p>
          <p><strong>Distance to Destination:</strong> ${distance != null ? `<strong>${distance.toFixed(2)} meters</strong>` : 'N/A'}</p>
          <p><strong>Status:</strong> ${insideRadius ? '<span style="color:#0f9d58;font-weight:bold;">✓ Inside Campus Radius (200m)</span>' : '<span style="color:#d33b27;font-weight:bold;">✗ Outside Campus Radius</span>'}</p>
          ${isSuspicious ? `<p style="color:#d33b27; font-weight:bold;">⚠️ SUSPICIOUS ACTIVITY DETECTED: Speed ${calculatedSpeed.toFixed(2)} km/h exceeds 150 km/h threshold</p>` : ''}
          <p style="margin-top:24px;"><a href="${googleMapsLink}" target="_blank" style="background:#1a73e8; color:#fff; padding:12px 20px; text-decoration:none; border-radius:4px; display:inline-block;">View Location on Google Maps</a></p>
          <hr style="border:none; border-top:1px solid #ddd; margin:24px 0;" />
          <p style="color:#666; font-size:12px; margin:0;">This is an automated message from the Smart OD Verification System. Please do not reply to this email.</p>
        </div>
      </div>
    `;

    // Determine whether to send email: only when status changes OR lastEmailAt older than throttle OR suspicious activity
    const recipients = [od.student.classTutorEmail, od.student.hodEmail].filter(Boolean);
    const now = new Date();
    let shouldEmail = false;
    if (insideRadius && od.lastEmailAt == null) shouldEmail = true;
    if (insideRadius && od.lastEmailAt && (now - od.lastEmailAt) > EMAIL_THROTTLE_MS) shouldEmail = true;
    // also send periodic updates even if not reached every throttle interval
    if (!insideRadius && od.lastEmailAt == null) shouldEmail = true;
    if (!insideRadius && od.lastEmailAt && (now - od.lastEmailAt) > EMAIL_THROTTLE_MS) shouldEmail = true;
    // Always send email if suspicious activity detected
    if (isSuspicious) shouldEmail = true;

    if (shouldEmail && recipients.length) {
      for (const r of recipients) {
        try {
          await sendMail({ to: r, subject: `OD Update: ${od.student.name} - ${insideRadius ? 'Inside Campus' : 'Outside Campus'}${isSuspicious ? ' [SUSPICIOUS ACTIVITY]' : ''}`, html });
          console.log(`[EMAIL SUCCESS] Sent location update to ${r} for student ${od.student.name}`);
        } catch (mailErr) {
          console.error(`[EMAIL FAILED] Error sending to ${r}:`, mailErr.message);
        }
      }
      od.lastEmailAt = now;
      await od.save();
    }
    const response = { message: 'Location saved', distance, insideRadius, timestamp: log.timestamp, isSuspicious, calculatedSpeed };
    console.log(`[LOCATION UPDATE] Student: ${od.student.name}, Lat: ${latNum}, Lng: ${lngNum}, Distance: ${distance != null ? distance.toFixed(2) : 'N/A'}m, Inside: ${insideRadius}, Suspicious: ${isSuspicious}`);
    res.status(200).json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/location-history/:studentId
exports.getLocationHistory = async (req, res) => {
  try {
    const { studentId } = req.params;
    const logs = await LocationLog.find({ student: studentId }).sort({ timestamp: 1 });
    res.json({ logs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/biometric-history/:studentId
exports.getBiometricHistory = async (req, res) => {
  try {
    const { studentId } = req.params;
    const BiometricLog = require('../models/BiometricLog');
    const logs = await BiometricLog.find({ student: studentId }).sort({ timestamp: -1 });
    res.json({ logs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/suspicious-activity/:studentId
exports.getSuspiciousActivity = async (req, res) => {
  try {
    const { studentId } = req.params;
    const logs = await LocationLog.find({ student: studentId, isSuspicious: true }).sort({ timestamp: -1 });
    res.json({ logs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
