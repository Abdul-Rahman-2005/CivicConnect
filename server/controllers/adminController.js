const User = require('../models/User');
const Issue = require('../models/Issue');
const ActivityLog = require('../models/ActivityLog');
const Settings = require('../models/Settings');
const { createNotification } = require('../utils/notificationService');

// @desc    Get pending higher authorities
// @route   GET /api/admin/pending-authorities
// @access  Private (Admin)
exports.getPendingAuthorities = async (req, res) => {
  try {
    const pending = await User.find({ role: 'higher_authority', approvalStatus: 'pending' });
    res.status(200).json({ success: true, data: pending });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Approve Higher Authority
// @route   PUT /api/admin/approve-authority/:id
// @access  Private (Admin)
exports.approveAuthority = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.approvalStatus = 'approved';
    user.approvedBy = req.user.id;
    user.approvedAt = Date.now();
    await user.save();

    // Notify Authority
    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'higher_authority',
      title: 'Account Approved',
      message: 'Your Higher Authority account has been approved. You can now manage municipalities in your region.',
      type: 'approval',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Authority approved' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Reject Higher Authority
// @route   PUT /api/admin/reject-authority/:id
// @access  Private (Admin)
exports.rejectAuthority = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.approvalStatus = 'rejected';
    user.rejectionReason = req.body?.reason || user.rejectionReason;
    user.approvedBy = req.user.id;
    user.approvedAt = Date.now();
    await user.save();

    // Notify Authority
    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'higher_authority',
      title: 'Account Rejected',
      message: `Your Higher Authority account has been rejected. Reason: ${req.body?.reason || 'No reason provided.'}`,
      type: 'rejection',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Authority rejected' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Update Admin Credentials
// @route   PUT /api/admin/update-credentials
// @access  Private (Admin)
exports.updateAdminCredentials = async (req, res) => {
  const { email, password } = req.body;
  try {
    const admin = await User.findById(req.user.id);
    if (email) admin.email = email;
    if (password) admin.password = password;
    await admin.save();
    res.status(200).json({ success: true, message: 'Admin credentials updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
// @desc    Get System Stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
exports.getSystemStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeAuthorities = await User.countDocuments({ role: 'higher_authority', approvalStatus: 'approved' });
    const activeMunicipalities = await User.countDocuments({ role: 'municipality', approvalStatus: 'approved' });
    const pendingApprovals = await User.countDocuments({ approvalStatus: 'pending' });

    const totalIssues = await Issue.countDocuments({ isDeleted: false });
    const openIssues = await Issue.countDocuments({ status: { $ne: 'Resolved' }, isDeleted: false });
    const escalatedIssues = await Issue.countDocuments({ isEscalated: true, isDeleted: false });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        activeAuthorities,
        activeMunicipalities,
        pendingApprovals,
        totalIssues,
        openIssues,
        escalatedIssues,
        securityStatus: 'Normal'
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get Recent Activity
// @route   GET /api/admin/recent-activity
// @access  Private (Admin)
exports.getRecentActivity = async (req, res) => {
  try {
    const activity = await ActivityLog.find()
      .sort('-createdAt')
      .limit(10)
      .populate('user', 'name');
    
    // Map to the format the frontend expects
    const formatted = activity.map(a => ({
      _id: a._id,
      title: a.action,
      body: `${a.user?.name || 'System'} performed ${a.action} on ${a.targetType}`,
      type: a.targetType,
      read: true,
      createdAt: a.createdAt
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

function formatPlatformSettings(settings) {
  const s = settings.toObject ? settings.toObject() : settings;
  return {
    platformName: s.platformName,
    escalationDays: s.escalationDays,
    maintenanceMode: s.maintenanceMode,
    jwtSessionDays: s.sessionDurationDays,
    emailNotifications: s.emailNotificationToggle,
    approvalAlerts: s.approvalAlerts,
    escalationAlerts: s.escalationAlerts,
    sessionDurationDays: s.sessionDurationDays,
    emailNotificationToggle: s.emailNotificationToggle,
    smsNotificationToggle: s.smsNotificationToggle,
  };
}

// @desc    List higher authorities (with filters)
// @route   GET /api/admin/authorities
// @access  Private (Admin)
exports.listAuthorities = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = { role: 'higher_authority' };

    if (status) filter.approvalStatus = status;

    if (search && String(search).trim()) {
      const q = String(search).trim();
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { organizationName: rx }];
    }

    const authorities = await User.find(filter)
      .select('-password')
      .sort('-createdAt')
      .lean();

    const data = await Promise.all(
      authorities.map(async (a) => {
        const loc = a.location || {};
        const munis = await User.find({
          role: 'municipality',
          approvalStatus: 'approved',
          ...(loc.state ? { 'location.state': loc.state } : {}),
          ...(loc.district ? { 'location.district': loc.district } : {}),
        })
          .select('_id')
          .lean();

        const muniIds = munis.map((m) => m._id);
        let ongoingCases = 0;
        if (muniIds.length) {
          ongoingCases = await Issue.countDocuments({
            assignedTo: { $in: muniIds },
            status: { $ne: 'Resolved' },
            isDeleted: { $ne: true },
          });
        }

        return {
          ...a,
          managedMunicipalities: munis.length,
          ongoingCases,
        };
      })
    );

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Suspend authority account
// @route   PUT /api/admin/authority/:id/suspend
exports.suspendAuthority = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'higher_authority' });
    if (!user) return res.status(404).json({ message: 'Authority not found' });

    user.isActive = false;
    await user.save();

    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'higher_authority',
      title: 'Account Suspended',
      message: 'Your account has been suspended by the platform administrator.',
      type: 'security_alert',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Authority suspended' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Reactivate authority account
// @route   PUT /api/admin/authority/:id/reactivate
exports.reactivateAuthority = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'higher_authority' });
    if (!user) return res.status(404).json({ message: 'Authority not found' });

    user.isActive = true;
    await user.save();

    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'higher_authority',
      title: 'Account Reactivated',
      message: 'Your account has been reactivated. You may sign in again.',
      type: 'security_alert',
      priority: 'medium',
    });

    res.status(200).json({ success: true, message: 'Authority reactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Revoke authority approval
// @route   PUT /api/admin/authority/:id/revoke
exports.revokeAuthority = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'higher_authority' });
    if (!user) return res.status(404).json({ message: 'Authority not found' });

    user.approvalStatus = 'rejected';
    user.isActive = false;
    user.rejectionReason = req.body?.reason || 'Revoked by administrator';
    user.approvedBy = req.user.id;
    user.approvedAt = Date.now();
    await user.save();

    await createNotification({
      recipient: user._id,
      sender: req.user.id,
      role: 'higher_authority',
      title: 'Approval Revoked',
      message: `Your authority approval has been revoked. Reason: ${user.rejectionReason}`,
      type: 'rejection',
      priority: 'high',
    });

    res.status(200).json({ success: true, message: 'Authority approval revoked' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get Platform Settings
// @route   GET /api/admin/platform-settings
// @access  Private (Admin)
exports.getPlatformSettings = async (req, res) => {
  try {
    const settings = await Settings.getInstance();
    res.status(200).json({ success: true, data: formatPlatformSettings(settings) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Update Platform Settings
// @route   PATCH|PUT /api/admin/platform-settings
// @access  Private (Admin)
exports.updatePlatformSettings = async (req, res) => {
  try {
    const body = req.body;
    const settings = await Settings.getInstance();

    if (body.platformName !== undefined) settings.platformName = body.platformName;
    if (body.escalationDays !== undefined) settings.escalationDays = body.escalationDays;
    if (body.maintenanceMode !== undefined) settings.maintenanceMode = body.maintenanceMode;

    const sessionDays = body.jwtSessionDays ?? body.sessionDurationDays;
    if (sessionDays !== undefined) settings.sessionDurationDays = sessionDays;

    const emailToggle = body.emailNotifications ?? body.emailNotificationToggle;
    if (emailToggle !== undefined) settings.emailNotificationToggle = emailToggle;

    if (body.approvalAlerts !== undefined) settings.approvalAlerts = body.approvalAlerts;
    if (body.escalationAlerts !== undefined) settings.escalationAlerts = body.escalationAlerts;
    if (body.smsNotificationToggle !== undefined) settings.smsNotificationToggle = body.smsNotificationToggle;

    settings.lastUpdatedBy = req.user.id;
    await settings.save();

    res.status(200).json({ success: true, data: formatPlatformSettings(settings) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
