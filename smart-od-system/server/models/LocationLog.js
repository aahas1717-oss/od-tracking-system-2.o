const mongoose = require('mongoose');

const LocationLogSchema = new mongoose.Schema({
  odRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ODRequest', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  accuracy: { type: Number },
  isSuspicious: { type: Boolean, default: false }, // GPS spoof detection: true if speed > 150 km/h
  calculatedSpeed: { type: Number }, // speed in km/h between last location update
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LocationLog', LocationLogSchema);
