const mongoose = require('mongoose');

const BiometricLogSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  verificationStatus: { type: String, enum: ['success','failure'], required: true },
  deviceInfo: { type: Object },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('BiometricLog', BiometricLogSchema);
