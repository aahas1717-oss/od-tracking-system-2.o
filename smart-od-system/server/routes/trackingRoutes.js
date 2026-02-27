const express = require('express');
const router = express.Router();
const { getTrackPage } = require('../controllers/trackingController');
const { updateLocation, getLocationHistory, getBiometricHistory, getSuspiciousActivity } = require('../controllers/trackingController');

// GET /api/track/:token
router.get('/track/:token', getTrackPage);

// POST /api/update-location
router.post('/update-location', updateLocation);

// GET /api/location-history/:studentId
router.get('/location-history/:studentId', getLocationHistory);

// GET /api/biometric-history/:studentId
router.get('/biometric-history/:studentId', getBiometricHistory);

// GET /api/suspicious-activity/:studentId
router.get('/suspicious-activity/:studentId', getSuspiciousActivity);

module.exports = router;
