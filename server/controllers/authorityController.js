const User = require('../models/User');
const Issue = require('../models/Issue');
const { createNotification } = require('../utils/notificationService');

function buildRegionMunicipalityFilter(authority) {
  const filter = { role: 'municipality' };
  const loc = authority?.location || {};
  if (loc.state) filter['location.state'] = loc.state;
  if (loc.district) filter['location.district'] = loc.district;
  return filter;
}

async function getRegionMunicipalityIds(authority) {
  const munis = await User.find(buildRegionMunicipalityFilter(authority)).select('_id');
  return munis.map((m) => m._id);
}

// @desc    Get pending municipalities in authority region
// @route   GET /api/higher-authority/pending-municipalities
// @access  Private (Higher Authority)
exports.getPendingMunicipalities = async (req, res) => {
  try {
    const pending = await User.find({
      ...buildRegionMunicipalityFilter(req.user),
      approvalStatus: 'pending',
    }).select('-password');
    res.status(200).json({ success: true, data: pending });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Approve Municipality
// @route   PUT /api/higher-authority/approve-municipality/:id
// @access  Private (Higher Authority)
exports.approveMunicipality = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.approvalStatus = 'approved';
    user.approvedBy = req.user.id;
    user.approvedAt = Date.now();
    await user.save();

    // Notify Municipality
    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'municipality',
      title: 'Account Approved',
      message: 'Your Municipality account has been approved. You can now start resolving issues in your jurisdiction.',
      type: 'approval',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Municipality approved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Reject Municipality
// @route   PUT /api/higher-authority/reject-municipality/:id
// @access  Private (Higher Authority)
exports.rejectMunicipality = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.approvalStatus = 'rejected';
    user.rejectionReason = req.body?.reason || user.rejectionReason;
    user.approvedBy = req.user.id;
    user.approvedAt = Date.now();
    await user.save();

    // Notify Municipality
    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'municipality',
      title: 'Account Rejected',
      message: `Your Municipality account has been rejected. Reason: ${req.body?.reason || 'No reason provided.'}`,
      type: 'rejection',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Municipality rejected' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
// @desc    Get Region Stats
// @desc    Get Region Stats
// @route   GET /api/higher-authority/stats
// @access  Private (Higher Authority)
exports.getRegionStats = async (req, res) => {
  try {
    const regionFilter = buildRegionMunicipalityFilter(req.user);
    const pendingMunicipalities = await User.countDocuments({
      ...regionFilter,
      approvalStatus: 'pending',
    });
    const activeMunicipalities = await User.countDocuments({
      ...regionFilter,
      approvalStatus: 'approved',
    });

    const muniIds = await getRegionMunicipalityIds(req.user);
    let regionCompliance = '0%';
    if (muniIds.length > 0) {
      const total = await Issue.countDocuments({ assignedTo: { $in: muniIds }, isDeleted: false });
      const resolved = await Issue.countDocuments({
        assignedTo: { $in: muniIds },
        status: 'Resolved',
        isDeleted: false,
      });
      regionCompliance = total > 0 ? `${Math.round((resolved / total) * 100)}%` : '0%';
    }

    res.status(200).json({
      success: true,
      data: {
        pendingMunicipalities,
        activeMunicipalities,
        regionCompliance,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get escalated issues in authority region
// @route   GET /api/higher-authority/escalations
// @access  Private (Higher Authority)
exports.getEscalations = async (req, res) => {
  try {
    const muniIds = await getRegionMunicipalityIds(req.user);

    if (!muniIds.length) {
      return res.status(200).json({ success: true, data: [] });
    }

    const issues = await Issue.find({
      isDeleted: false,
      isEscalated: true,
      assignedTo: { $in: muniIds },
    })
      .populate('assignedTo', 'name organizationName email')
      .populate('reportedBy', 'name')
      .sort('-createdAt');

    res.status(200).json({ success: true, data: issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
