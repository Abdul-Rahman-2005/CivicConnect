const express = require('express');
const router = express.Router();
const {
  reportIssue,
  getMyIssues,
  getAssignedIssues,
  updateStatus,
  getAllIssues,
  deleteIssue,
  getMapIssues,
  getImpactAnalytics,
  getMunicipalityStats,
  searchIssues,
  checkDuplicateIssue,
  supportIssue,
  unsupportIssue,
  getLocalityIssues,
  getIssueById,
} = require('../controllers/issueController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const { logActivity } = require('../middleware/logger');
const { validateUpload } = require('../middleware/validateUpload');

router.post('/', protect, authorize('citizen'), upload.single('media'), validateUpload, logActivity('Report Issue', 'Issue'), reportIssue);
router.post('/check-duplicate', protect, authorize('citizen'), upload.single('media'), checkDuplicateIssue);
router.post('/:id/support', protect, authorize('citizen'), supportIssue);
router.delete('/:id/support', protect, authorize('citizen'), unsupportIssue);
router.get('/my', protect, authorize('citizen'), getMyIssues);
router.get('/map', protect, getMapIssues);
router.get('/analytics', protect, getImpactAnalytics);
router.get('/search', protect, searchIssues);
router.get('/assigned', protect, authorize('municipality'), getAssignedIssues);
router.get('/stats/municipality', protect, authorize('municipality'), getMunicipalityStats);
router.get('/locality', protect, authorize('citizen'), getLocalityIssues);
router.patch('/:id/status', protect, authorize('municipality', 'higher_authority'), upload.single('proof'), validateUpload, logActivity('Update Issue Status', 'Issue'), updateStatus);
router.get('/:id', protect, getIssueById);
router.get('/', protect, authorize('higher_authority', 'admin'), getAllIssues);
router.delete('/:id', protect, logActivity('Delete Issue', 'Issue'), deleteIssue);

module.exports = router;
