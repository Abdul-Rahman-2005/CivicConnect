const express = require('express');
const router = express.Router();
const {
  getPendingMunicipalities,
  approveMunicipality,
  rejectMunicipality,
  getRegionStats,
  getEscalations,
} = require('../controllers/authorityController');
const { protect, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');

router.use(protect);
router.use(authorize('higher_authority'));

router.get('/pending-municipalities', getPendingMunicipalities);
router.get('/stats', getRegionStats);
router.get('/escalations', getEscalations);
router.put('/approve-municipality/:id', logActivity('Approve Municipality', 'User'), approveMunicipality);
router.put('/reject-municipality/:id', logActivity('Reject Municipality', 'User'), rejectMunicipality);

module.exports = router;
