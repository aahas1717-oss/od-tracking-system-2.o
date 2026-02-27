const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendGeofenceAlert = async (student, lat, lng, hodEmail) => {
  try {
    await transporter.sendMail({
      from: `"OD Tracking System" <${process.env.EMAIL_USER}>`,
      to: hodEmail,
      subject: "🚨 Geo-Fence Violation Alert",
      html: `
        <h2>Geo-Fence Violation Detected</h2>
        <p><strong>Student:</strong> ${student}</p>
        <p><strong>Location:</strong> ${lat}, ${lng}</p>
        <p>The student has moved outside the approved duty area.</p>
      `,
    });

    console.log("✅ Alert email sent");
  } catch (err) {
    console.error("❌ Email sending failed:", err);
  }
};

module.exports = sendGeofenceAlert;