const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const {
  logLocation,
  getLocationLogs,
  getLatestLocation,
  getLatestLocationByToken,
  getLocationStatistics,
  getLocationsByTimeRange,
  getLocationLogsByToken,
  getLiveLocationData,
} = require('../controllers/locationController');

const router = express.Router();

/**
 * Location Tracking Routes
 */

// Log location during duty tracking
router.post('/log/:dutyId', logLocation);

// Get all location logs for a duty
router.get('/:dutyId', authenticate, getLocationLogs);

// Get latest location for a duty
router.get('/:dutyId/latest', authenticate, getLatestLocation);

// Public latest location by token (no auth)
router.get('/public/:token/latest', getLatestLocationByToken);

// Get location statistics for a duty
router.get('/:dutyId/statistics', authenticate, getLocationStatistics);

// Get locations within time range
router.get('/:dutyId/range', authenticate, getLocationsByTimeRange);

// Public logs by token (no auth)
router.get('/public/:token/logs', getLocationLogsByToken);

// Get live location data for all active duties (Admin/HOD only)
router.get('/live/all', authenticate, authorize(['admin', 'hod']), getLiveLocationData);

// Send location link to HOD/Tutor (authenticated)
router.post('/send-link/:dutyId?', authenticate, require('../controllers/locationController').sendLocationLink);

module.exports = router;
