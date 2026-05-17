const express = require('express');
const router = express.Router();
const { getAdvancedAnalytics, getMunicipalityPerformance, getAuditLogs } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/advanced', protect, authorize('admin', 'higher_authority'), getAdvancedAnalytics);
router.get('/municipality-performance', protect, authorize('admin', 'higher_authority'), getMunicipalityPerformance);
router.get('/audit-logs', protect, authorize('admin'), getAuditLogs);

module.exports = router;
