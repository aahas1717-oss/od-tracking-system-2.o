const mongoose = require('mongoose');

const ODRequestSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  eventCollege: { type: String, required: true },
  eventCollegeCoords: {
    lat: { type: Number },
    lng: { type: Number }
  },
  status: { type: String, enum: ['pending', 'approved', 'reached'], default: 'pending' },
  token: { type: String },
  expiresAt: { type: Date },
  // timestamp of last email sent to tutor/hod for this OD (used for throttling)
  lastEmailAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('ODRequest', ODRequestSchema);
