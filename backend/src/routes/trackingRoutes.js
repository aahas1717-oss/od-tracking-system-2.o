const express = require('express');
const router = express.Router();
const { createTrackingLink, postTrackingLocation } = require('../controllers/trackingController');

// Create tracking link (student provides their and faculty emails)
router.post('/create', createTrackingLink);

// Post location from tracking link (public)
router.post('/location', postTrackingLocation);

// View tracking details (public) - used by tutor/HOD
const { getTrackingDetails } = require('../controllers/trackingController');
router.get('/view/:token', getTrackingDetails);

module.exports = router;
