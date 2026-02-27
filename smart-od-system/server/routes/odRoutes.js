const express = require('express');
const router = express.Router();
const { applyOD, approveOD, getAllODs } = require('../controllers/odController');

// POST /api/apply-od
router.post('/apply-od', applyOD);

// GET /api/all-ods (admin view)
router.get('/all-ods', getAllODs);

// POST /api/approve-od
router.post('/approve-od', approveOD);

module.exports = router;
