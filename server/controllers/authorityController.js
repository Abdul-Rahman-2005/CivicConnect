const User = require('../models/User');
const Issue = require('../models/Issue');
const Municipality = require('../models/Municipality');
const { createNotification, emitRealtimeEvent } = require('../utils/notificationService');
const { manualLog } = require('../middleware/logger');
const { normalizeLocationName } = require('../utils/locationUtils');

function buildRegionMunicipalityFilter(authority) {
  const filter = { role: 'municipality' };
  const loc = authority?.location || {};
  if (loc.state) filter['location.state'] = normalizeLocationName(loc.state);
  if (loc.district) filter['location.district'] = normalizeLocationName(loc.district);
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

    // Automatically find or create corresponding Municipality document
    let municipalityDoc = await Municipality.findOne({ adminUser: user._id });
    if (!municipalityDoc) {
      municipalityDoc = await Municipality.findOne({
        name: user.organizationName || user.name,
        state: user.location.state,
        district: user.location.district,
        city: user.location.city,
      });
    }

    if (!municipalityDoc) {
      municipalityDoc = await Municipality.create({
        name: user.organizationName || user.name,
        state: user.location.state,
        district: user.location.district,
        city: user.location.city,
        adminUser: user._id,
        pincodes: [],
      });
    } else {
      municipalityDoc.adminUser = user._id;
      await municipalityDoc.save();
    }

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

// @desc    Get escalated issues in authority region (basic, legacy)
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

// @desc    Get escalated issues with search, filters, pagination
// @route   GET /api/higher-authority/escalated-issues
// @access  Private (Higher Authority)
exports.getEscalatedIssues = async (req, res) => {
  try {
    const { q, category, status, priority, dateFrom, dateTo, page = 1, limit = 15 } = req.query;

    const muniIds = await getRegionMunicipalityIds(req.user);
    if (!muniIds.length) {
      return res.json({
        success: true,
        data: [],
        pagination: { page: 1, pages: 0, total: 0 },
      });
    }

    const query = {
      isDeleted: false,
      isEscalated: true,
      assignedTo: { $in: muniIds },
    };

    if (q) {
      query.$or = [
        { address: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [issues, total] = await Promise.all([
      Issue.find(query)
        .populate('reportedBy', 'name email')
        .populate('assignedTo', 'name organizationName email phone location')
        .populate('assignedMunicipality', 'name state district city pincodes contactEmail contactPhone')
        .sort('-escalatedDate -createdAt')
        .skip(skip)
        .limit(parseInt(limit)),
      Issue.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: issues,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Send warning to municipality about an escalated issue
// @route   POST /api/higher-authority/escalated-issues/:id/warn
// @access  Private (Higher Authority)
exports.sendWarning = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id).populate('assignedTo', 'name organizationName');
    if (!issue) return res.status(404).json({ message: 'Issue not found' });
    if (!issue.assignedTo) return res.status(400).json({ message: 'Issue has no assigned municipality' });

    const warningMessage = req.body.message || `Your municipality has been warned regarding the delayed ${issue.category} issue at "${issue.address}". Immediate action is required.`;

    await createNotification({
      recipient: issue.assignedTo._id,
      sender: req.user._id,
      role: 'municipality',
      title: '⚠️ Official Warning — Delayed Issue',
      message: warningMessage,
      type: 'warning',
      priority: 'urgent',
      relatedIssue: issue._id,
    });

    // Add history entry
    issue.history.push({
      status: issue.status,
      updatedBy: req.user._id,
      comment: `Warning issued by Higher Authority: ${warningMessage}`,
    });
    await issue.save();

    await manualLog({
      user: req.user._id,
      role: req.user.role,
      action: 'Sent Warning to Municipality',
      targetType: 'Issue',
      targetId: issue._id,
      metadata: {
        municipalityUserId: issue.assignedTo._id,
        municipalityName: issue.assignedTo.organizationName,
        warningMessage,
      },
    });

    emitRealtimeEvent('issue:update', {
      _id: issue._id, status: issue.status, isEscalated: issue.isEscalated,
    }, ['admin_global', 'platform_global', `user_${issue.assignedTo._id}`]);

    res.json({ success: true, message: 'Warning sent successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Mark escalated issue as under review
// @route   PATCH /api/higher-authority/escalated-issues/:id/under-review
// @access  Private (Higher Authority)
exports.markUnderReview = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    issue.history.push({
      status: issue.status,
      updatedBy: req.user._id,
      comment: 'Marked Under Review by Higher Authority',
    });
    await issue.save();

    await manualLog({
      user: req.user._id,
      role: req.user.role,
      action: 'Marked Issue Under Review',
      targetType: 'Issue',
      targetId: issue._id,
    });

    // Notify assigned municipality
    if (issue.assignedTo) {
      await createNotification({
        recipient: issue.assignedTo,
        sender: req.user._id,
        role: 'municipality',
        title: 'Issue Under Review',
        message: `The escalated ${issue.category} issue at "${issue.address}" is now under Higher Authority review.`,
        type: 'escalation',
        priority: 'high',
        relatedIssue: issue._id,
      });
    }

    emitRealtimeEvent('issue:update', {
      _id: issue._id, status: issue.status, isEscalated: issue.isEscalated,
    }, ['admin_global', 'platform_global']);

    res.json({ success: true, message: 'Issue marked under review', data: issue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Reassign escalated issue to a different municipality
// @route   PATCH /api/higher-authority/escalated-issues/:id/reassign
// @access  Private (Higher Authority)
exports.reassignIssue = async (req, res) => {
  try {
    const { newMunicipalityUserId } = req.body;
    if (!newMunicipalityUserId) {
      return res.status(400).json({ message: 'newMunicipalityUserId is required' });
    }

    const issue = await Issue.findById(req.params.id).populate('assignedTo', 'name organizationName');
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    const newMuni = await User.findById(newMunicipalityUserId);
    if (!newMuni || newMuni.role !== 'municipality') {
      return res.status(400).json({ message: 'Invalid municipality user' });
    }

    // Find the Municipality doc for the new user
    const newMuniDoc = await Municipality.findOne({ adminUser: newMunicipalityUserId });

    const oldAssignedTo = issue.assignedTo;

    issue.assignedTo = newMuni._id;
    issue.assignedMunicipality = newMuniDoc ? newMuniDoc._id : issue.assignedMunicipality;
    issue.assignmentStatus = 'Assigned';
    issue.history.push({
      status: issue.status,
      updatedBy: req.user._id,
      comment: `Reassigned by Higher Authority from ${oldAssignedTo?.organizationName || 'Unassigned'} to ${newMuni.organizationName || newMuni.name}`,
    });
    await issue.save();

    // Notify new municipality
    await createNotification({
      recipient: newMuni._id,
      sender: req.user._id,
      role: 'municipality',
      title: 'Issue Reassigned to You',
      message: `An escalated ${issue.category} issue at "${issue.address}" has been reassigned to your municipality by Higher Authority.`,
      type: 'issue_assigned',
      priority: 'urgent',
      relatedIssue: issue._id,
    });

    // Notify old municipality (if existed)
    if (oldAssignedTo && oldAssignedTo._id) {
      await createNotification({
        recipient: oldAssignedTo._id,
        sender: req.user._id,
        role: 'municipality',
        title: 'Issue Reassigned Away',
        message: `The escalated ${issue.category} issue at "${issue.address}" has been reassigned to another municipality.`,
        type: 'escalation',
        priority: 'medium',
        relatedIssue: issue._id,
      });
    }

    await manualLog({
      user: req.user._id,
      role: req.user.role,
      action: 'Reassigned Escalated Issue',
      targetType: 'Issue',
      targetId: issue._id,
      metadata: {
        oldMunicipality: oldAssignedTo?.organizationName || null,
        newMunicipality: newMuni.organizationName || newMuni.name,
        newMunicipalityUserId,
      },
    });

    emitRealtimeEvent('issue:update', {
      _id: issue._id, status: issue.status, isEscalated: issue.isEscalated,
    }, ['admin_global', 'platform_global', `user_${newMuni._id}`]);

    res.json({ success: true, message: 'Issue reassigned successfully', data: issue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
