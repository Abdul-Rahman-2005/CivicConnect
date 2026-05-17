const express = require('express');
const router = express.Router();
const { getPriorities, getEscalationForecast, getInsights, getIssuePriority, healthCheck } = require('../controllers/intelligenceController');
const { protect, authorize } = require('../middleware/auth');

router.get('/priorities', protect, authorize('admin', 'higher_authority', 'municipality'), getPriorities);
router.get('/escalation-forecast', protect, authorize('admin', 'higher_authority'), getEscalationForecast);
router.get('/insights', protect, authorize('admin', 'higher_authority'), getInsights);
router.get('/priority/:id', protect, getIssuePriority);
router.get('/health', healthCheck);

module.exports = router;
