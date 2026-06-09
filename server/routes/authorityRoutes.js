const express = require('express');
const router = express.Router();
const {
  getPendingMunicipalities,
  approveMunicipality,
  rejectMunicipality,
  getRegionStats,
  getEscalations,
  getEscalatedIssues,
  sendWarning,
  markUnderReview,
  reassignIssue,
} = require('../controllers/authorityController');
const { protect, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');

router.use(protect);
router.use(authorize('higher_authority'));

router.get('/pending-municipalities', getPendingMunicipalities);
router.get('/stats', getRegionStats);
router.get('/escalations', getEscalations);
router.get('/escalated-issues', getEscalatedIssues);
router.put('/approve-municipality/:id', logActivity('Approve Municipality', 'User'), approveMunicipality);
router.put('/reject-municipality/:id', logActivity('Reject Municipality', 'User'), rejectMunicipality);
router.post('/escalated-issues/:id/warn', logActivity('Send Warning', 'Issue'), sendWarning);
router.patch('/escalated-issues/:id/under-review', logActivity('Mark Under Review', 'Issue'), markUnderReview);
router.patch('/escalated-issues/:id/reassign', logActivity('Reassign Issue', 'Issue'), reassignIssue);

module.exports = router;
