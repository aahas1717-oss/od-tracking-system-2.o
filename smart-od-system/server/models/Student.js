const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  classTutorEmail: { type: String },
  hodEmail: { type: String },
  // WebAuthn credentials stored after registration
  credentials: [{
    id: { type: String },
    publicKey: { type: String },
    counter: { type: Number, default: 0 }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Student', StudentSchema);
