const express = require('express');
const router = express.Router();
const {
  getPendingAuthorities,
  listAuthorities,
  approveAuthority,
  rejectAuthority,
  suspendAuthority,
  reactivateAuthority,
  revokeAuthority,
  updateAdminCredentials,
  getSystemStats,
  getRecentActivity,
  getPlatformSettings,
  updatePlatformSettings,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');

router.use(protect);
router.use(authorize('admin'));

router.get('/pending-authorities', getPendingAuthorities);
router.get('/authorities', listAuthorities);
router.get('/recent-activity', getRecentActivity);
router.get('/platform-settings', getPlatformSettings);
router.patch('/platform-settings', logActivity('Update Platform Settings', 'Settings'), updatePlatformSettings);
router.put('/platform-settings', logActivity('Update Platform Settings', 'Settings'), updatePlatformSettings);
router.put('/approve-authority/:id', logActivity('Approve Authority', 'User'), approveAuthority);
router.put('/reject-authority/:id', logActivity('Reject Authority', 'User'), rejectAuthority);
router.put('/authority/:id/suspend', logActivity('Suspend Authority', 'User'), suspendAuthority);
router.put('/authority/:id/reactivate', logActivity('Reactivate Authority', 'User'), reactivateAuthority);
router.put('/authority/:id/revoke', logActivity('Revoke Authority', 'User'), revokeAuthority);
router.get('/stats', getSystemStats);
router.put('/update-credentials', logActivity('Update Admin Credentials', 'Settings'), updateAdminCredentials);

module.exports = router;
