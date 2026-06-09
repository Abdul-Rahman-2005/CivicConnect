const express = require('express');
const router = express.Router();
const Issue = require('../models/Issue');
const { protect, authorize } = require('../middleware/auth');

// @desc    Get issue assignment diagnostic data
// @route   GET /api/debug/issue-assignment/:issueId
// @access  Private (Admin only)
router.get('/issue-assignment/:issueId', protect, authorize('admin'), async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.issueId)
      .populate('assignedMunicipality', 'name state district city')
      .populate('assignedTo', 'name email organizationName');

    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const debug = issue.assignmentDebug || {};

    res.json({
      issueId: issue._id,
      coordinates: debug.coordinates || (issue.location ? issue.location.coordinates : []),
      reverseGeocode: debug.reverseGeocode || {},
      state: debug.state || (issue.geocodedAddress ? issue.geocodedAddress.state : ''),
      district: debug.district || (issue.geocodedAddress ? issue.geocodedAddress.district : ''),
      municipality: debug.municipality || (issue.assignedMunicipality ? issue.assignedMunicipality.name : ''),
      municipalityFound: debug.municipalityFound !== undefined ? debug.municipalityFound : !!issue.assignedMunicipality,
      municipalityApproved: debug.municipalityApproved !== undefined ? debug.municipalityApproved : !!issue.assignedTo,
      assignedMunicipality: issue.assignedMunicipality ? issue.assignedMunicipality._id : null,
      assignmentStatus: issue.assignmentStatus,
      failureReason: debug.failureReason || (issue.assignmentStatus === 'Unassigned' ? 'Assignment failed' : '')
    });
  } catch (err) {
    console.error('Debug endpoint error:', err);
    res.status(500).json({ message: err.message || 'Server error retrieving diagnostic data' });
  }
});

module.exports = router;
