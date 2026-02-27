const { v4: uuidv4 } = require('uuid');
const Student = require('../models/Student');
const ODRequest = require('../models/ODRequest');
const sendMail = require('../utils/mailer');
const mongoose = require('mongoose');

// In-memory fallback stores (used when MongoDB is unavailable)
function ensureFallbackStores() {
  if (!global.__inMemoryStudents) global.__inMemoryStudents = [];
  if (!global.__inMemoryODs) global.__inMemoryODs = [];
}

function generateObjectId() {
  // simple unique id for fallback (not a real ObjectId)
  return `fb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

// Helper: validate email format
const isValidEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Apply for OD: create student if needed and create OD request
exports.applyOD = async (req, res) => {
  try {
    const { name, email, classTutorEmail, hodEmail, eventCollege, eventLat, eventLng } = req.body;
    console.log('[applyOD] incoming payload:', { name, email, classTutorEmail, hodEmail, eventCollege, eventLat, eventLng });

    // Comprehensive validation
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    if (!eventCollege || !eventCollege.trim()) {
      return res.status(400).json({ error: 'Event College name is required' });
    }
    if (eventLat === undefined || eventLat === null || eventLng === undefined || eventLng === null) {
      return res.status(400).json({ error: 'Location coordinates are required' });
    }

    // Validate coordinates are numbers
    const lat = Number(eventLat);
    const lng = Number(eventLng);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Invalid location coordinates' });
    }

    // Validate optional email fields
    if (classTutorEmail && classTutorEmail.trim() && !isValidEmail(classTutorEmail)) {
      return res.status(400).json({ error: 'Invalid Class Tutor email format' });
    }
    if (hodEmail && hodEmail.trim() && !isValidEmail(hodEmail)) {
      return res.status(400).json({ error: 'Invalid HOD email format' });
    }

    // Find or create student (use fallback if DB disconnected)
    let student;
    if (mongoose.connection.readyState === 1) {
      console.log('[applyOD] using MongoDB path (readyState=1)');
      student = await Student.findOne({ email: email.toLowerCase().trim() });
      if (!student) {
        student = await Student.create({
          name: String(name).trim(),
          email: email.toLowerCase().trim(),
          classTutorEmail: classTutorEmail ? String(classTutorEmail).trim() : null,
          hodEmail: hodEmail ? String(hodEmail).trim() : null
        });
      } else {
        if (classTutorEmail && classTutorEmail.trim()) student.classTutorEmail = classTutorEmail.trim();
        if (hodEmail && hodEmail.trim()) student.hodEmail = hodEmail.trim();
        await student.save();
      }

      // Create OD request
      var od = await ODRequest.create({
        student: student._id,
        eventCollege: String(eventCollege).trim(),
        eventCollegeCoords: { lat, lng }
      });
      console.log('[applyOD] created OD in MongoDB with id:', od._id);
    } else {
      // Use in-memory fallback
      console.log('[applyOD] MongoDB not available; using in-memory fallback');
      ensureFallbackStores();
      const emailKey = email.toLowerCase().trim();
      student = global.__inMemoryStudents.find(s => s.email === emailKey);
      if (!student) {
        student = {
          _id: generateObjectId(),
          name: String(name).trim(),
          email: emailKey,
          classTutorEmail: classTutorEmail ? String(classTutorEmail).trim() : null,
          hodEmail: hodEmail ? String(hodEmail).trim() : null,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        global.__inMemoryStudents.push(student);
      } else {
        if (classTutorEmail && classTutorEmail.trim()) student.classTutorEmail = classTutorEmail.trim();
        if (hodEmail && hodEmail.trim()) student.hodEmail = hodEmail.trim();
        student.updatedAt = new Date();
      }

      // create OD in fallback store
      od = {
        _id: generateObjectId(),
        student: student._id,
        eventCollege: String(eventCollege).trim(),
        eventCollegeCoords: { lat, lng },
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      global.__inMemoryODs.push(od);
      console.log('[applyOD] created OD in fallback with id:', od._id);
    }

    // Send confirmation email to student
      const html = \`
      <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a73e8; color: #fff; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">OD Application Submitted</h2>
        </div>
        <div style="background: #f7f8fb; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0;">
          <p><strong>Hello ${student.name},</strong></p>
          <p>Your OD request has been successfully submitted. Here are the details:</p>
          <div style="background: #fff; padding: 12px; border-left: 4px solid #1a73e8; margin: 16px 0;">
            <p><strong>Event College:</strong> ${eventCollege}</p>
            <p><strong>Status:</strong> <span style="color: #ea4335; font-weight: bold;">Pending Approval</span></p>
            <p><strong>Application ID:</strong> <code>${od._id}</code></p>
          </div>
          <p>Your admin will review your request shortly. Once approved, you'll receive a tracking link to start the live location verification.</p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;" />
          <p style="color: #666; font-size: 12px; margin: 0;">This is an automated message from the Smart OD Verification System. Do not reply to this email.</p>
        </div>
      </div>
    `;

    try {
      await sendMail({
        to: student.email,
        subject: 'OD Application Submitted - Awaiting Approval',
        html
      });
      console.log(`[EMAIL SUCCESS] Confirmation email sent to ${student.email}`);
    } catch (mailErr) {
      console.error(`[EMAIL WARNING] Failed to send confirmation email to ${student.email}:`, mailErr.message);
      // Don't fail the request if email fails - the OD was still created
    }

    res.status(201).json({
      message: 'OD request created successfully',
      od
    });

  } catch (err) {
    console.error('[ERROR] applyOD:', err && err.stack ? err.stack : err);
    const payload = { error: 'Server error while processing OD request' };
    if (process.env.NODE_ENV !== 'production') payload.detail = err && err.message ? err.message : String(err);
    res.status(500).json(payload);
  }
};

// Approve OD: generate tracking token and send email
exports.approveOD = async (req, res) => {
  try {
    const { odId, adminUser, adminPass } = req.body;

    // Validate admin credentials
    if (!adminUser || !adminPass) {
      return res.status(400).json({ error: 'Admin credentials required' });
    }

    if (adminUser !== process.env.ADMIN_USERNAME || adminPass !== process.env.ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Find OD request
    const od = await ODRequest.findById(odId).populate('student');
    if (!od) {
      return res.status(404).json({ error: 'OD request not found' });
    }

    // Check if already approved
    if (od.status === 'approved' || od.status === 'reached') {
      return res.status(400).json({ error: 'OD already approved or completed' });
    }

    // Generate tracking token and set expiry
    const token = uuidv4();
    od.status = 'approved';
    od.token = token;
    od.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await od.save();

    // Build tracking link
    const clientUrl = process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}:3000`;
    // Use React route style /track/:token so the SPA can handle the token and show tracking UI
    const trackLink = `${clientUrl.replace(/\/$/, '')}/track/${token}`;

    // Send approval email to student
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto;">
        <div style="background: #0f9d58; color: #fff; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">✅ OD Request Approved</h2>
        </div>
        <div style="background: #f7f8fb; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0;">
          <p><strong>Hello ${od.student.name},</strong></p>
          <p>Your OD request has been <strong style="color: #0f9d58;">APPROVED</strong>. You can now start the live location tracking.</p>
          <p style="margin: 24px 0; text-align: center;">
            <a href="${trackLink}" style="display: inline-block; padding: 12px 24px; background: #0f9d58; color: #fff; text-decoration: none; border-radius: 4px; font-weight: bold;">
              📍 Start Live Tracking
            </a>
          </p>
          <p style="color: #666; font-size: 13px;">
            If the button doesn't work, copy this link:<br/>
            <code style="background: #f0f0f0; padding: 6px 8px; border-radius: 3px; word-break: break-all;">${trackLink}</code>
          </p>
          <div style="background: #fff; padding: 12px; border-left: 4px solid #0f9d58; margin: 16px 0;">
            <p style="margin: 0; font-size: 13px;"><strong>Token:</strong> <code>${token}</code></p>
            <p style="margin: 8px 0 0 0; font-size: 13px;"><strong>Expires:</strong> ${od.expiresAt.toLocaleString()}</p>
          </div>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;" />
          <p style="color: #666; font-size: 12px; margin: 0;">This is an automated message from Smart OD Verification System. Do not reply.</p>
        </div>
      </div>
    `;

    try {
      await sendMail({
        to: od.student.email,
        subject: '✅ OD Approved - Start Live Tracking Now',
        html
      });
      console.log(`[EMAIL SUCCESS] Approval email sent to ${od.student.email}`);
    } catch (mailErr) {
      console.error(`[EMAIL WARNING] Failed to send approval email:`, mailErr.message);
    }

    res.status(200).json({
      message: 'OD approved and email sent',
      token,
      trackLink,
      expiresAt: od.expiresAt
    });

  } catch (err) {
    console.error('[ERROR] approveOD:', err);
    res.status(500).json({ error: 'Server error while approving OD' });
  }
};

// Get all OD requests (admin view)
exports.getAllODs = async (req, res) => {
  try {
    const { adminUser, adminPass } = req.query;

    // Validate admin credentials
    if (!adminUser || !adminPass) {
      return res.status(400).json({ error: 'Admin credentials required' });
    }

    if (adminUser !== process.env.ADMIN_USERNAME || adminPass !== process.env.ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Fetch all OD requests with student details, sorted by most recent
    const ods = await ODRequest.find()
      .populate('student', 'name email classTutorEmail hodEmail')
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: 'OD requests fetched successfully',
      count: ods.length,
      ods
    });

  } catch (err) {
    console.error('[ERROR] getAllODs:', err);
    res.status(500).json({ error: 'Server error while fetching OD requests' });
  }
};
