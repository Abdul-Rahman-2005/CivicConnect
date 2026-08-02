const Issue = require('../models/Issue');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { cache } = require('../services/cacheStore');

/**
 * @desc    Advanced analytics — trend, category breakdown, district performance, municipality rankings
 * @route   GET /api/admin/advanced-analytics
 * @access  Private (Admin / Higher Authority)
 */
exports.getAdvancedAnalytics = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cacheKey = `analytics:advanced:${days}`;

    const data = await cache.getOrSet(cacheKey, async () => {
      const since = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

      // 1. Issue trend (daily counts for last N days)
      const trend = await Issue.aggregate([
        { $match: { createdAt: { $gte: since }, isDeleted: false } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { date: '$_id', count: 1, _id: 0 } },
      ]);

      // 2. Category breakdown
      const categories = await Issue.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $project: { name: '$_id', value: '$count', _id: 0 } },
      ]);

      // 3. Status distribution
      const statuses = await Issue.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { name: '$_id', value: '$count', _id: 0 } },
      ]);

      // 4. Escalation trend
      const escalations = await Issue.aggregate([
        { $match: { isEscalated: true, isDeleted: false, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { date: '$_id', count: 1, _id: 0 } },
      ]);

      // 5. Monthly resolution (last 6 months)
      const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
      const resolutions = await Issue.aggregate([
        { $match: { status: 'Resolved', isDeleted: false, updatedAt: { $gte: sixMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$updatedAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { month: '$_id', resolved: '$count', _id: 0 } },
      ]);

      // 6. Top totals
      const totalIssues = await Issue.countDocuments({ isDeleted: false });
      const totalResolved = await Issue.countDocuments({ status: 'Resolved', isDeleted: false });
      const totalEscalated = await Issue.countDocuments({ isEscalated: true, isDeleted: false });
      const totalUsers = await User.countDocuments({ isActive: true });

      // 7. Support analytics
      const supportAgg = await Issue.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: null, totalSupports: { $sum: '$supportCount' }, count: { $sum: 1 } } },
      ]);
      const totalSupports = supportAgg.length > 0 ? supportAgg[0].totalSupports : 0;
      const avgSupportsPerIssue = supportAgg.length > 0 && supportAgg[0].count > 0
        ? Number((supportAgg[0].totalSupports / supportAgg[0].count).toFixed(1))
        : 0;

      // 8. Top 10 most supported issues
      const topSupportedIssues = await Issue.find({ isDeleted: false, supportCount: { $gt: 0 } })
        .sort({ supportCount: -1 })
        .limit(10)
        .select('category address supportCount status createdAt')
        .lean();

      return {
        trend, categories, statuses, escalations, resolutions,
        totals: { totalIssues, totalResolved, totalEscalated, totalUsers, totalSupports, avgSupportsPerIssue },
        topSupportedIssues,
      };
    }, 120); // 2 min cache

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Municipality performance rankings
 * @route   GET /api/admin/municipality-performance
 * @access  Private (Admin / Higher Authority)
 */
exports.getMunicipalityPerformance = async (req, res) => {
  try {
    const muniQuery = { role: 'municipality', isActive: true, approvalStatus: 'approved' };
    if (req.user.role === 'higher_authority') {
      const loc = req.user.location || {};
      if (loc.state) muniQuery['location.state'] = loc.state;
      if (loc.district) muniQuery['location.district'] = loc.district;
    }

    const municipalities = await User.find(muniQuery).select('name email location organizationName');

    const results = [];

    for (const muni of municipalities) {
      const total = await Issue.countDocuments({ assignedTo: muni._id, isDeleted: false });
      const resolved = await Issue.countDocuments({ assignedTo: muni._id, status: 'Resolved', isDeleted: false });
      const escalated = await Issue.countDocuments({ assignedTo: muni._id, isEscalated: true, isDeleted: false });
      const pending = await Issue.countDocuments({ assignedTo: muni._id, status: 'Pending', isDeleted: false });
      const inProgress = await Issue.countDocuments({ assignedTo: muni._id, status: 'In Progress', isDeleted: false });

      // Avg resolution time (for resolved issues)
      const resolvedIssues = await Issue.find({
        assignedTo: muni._id, status: 'Resolved', isDeleted: false,
      }).select('createdAt updatedAt');

      let avgResolutionHours = 0;
      if (resolvedIssues.length > 0) {
        const totalMs = resolvedIssues.reduce((sum, i) => sum + (i.updatedAt - i.createdAt), 0);
        avgResolutionHours = Math.round(totalMs / resolvedIssues.length / (1000 * 60 * 60));
      }

      const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
      const escalationRate = total > 0 ? Math.round((escalated / total) * 100) : 0;

      // Score calculation
      let score = resolutionRate - escalationRate * 2;
      if (avgResolutionHours > 0 && avgResolutionHours < 48) score += 15;
      else if (avgResolutionHours < 72) score += 5;
      score = Math.max(0, Math.min(100, score));

      let grade;
      if (score >= 80) grade = 'Excellent';
      else if (score >= 60) grade = 'Good';
      else if (score >= 40) grade = 'Average';
      else if (score >= 20) grade = 'Poor';
      else grade = 'Critical';

      results.push({
        _id: muni._id,
        name: muni.organizationName || muni.name,
        district: muni.location?.district || 'Unknown',
        state: muni.location?.state || 'Unknown',
        total, resolved, pending, inProgress, escalated,
        avgResolutionHours, resolutionRate, escalationRate,
        score, grade,
      });
    }

    results.sort((a, b) => b.score - a.score);

    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Audit log viewer with filtering
 * @route   GET /api/admin/audit-logs
 * @access  Private (Admin)
 */
exports.getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, action, targetType, userId } = req.query;
    const query = {};
    if (action) query.action = { $regex: action, $options: 'i' };
    if (targetType) query.targetType = targetType;
    if (userId) query.user = userId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name role email'),
      ActivityLog.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
