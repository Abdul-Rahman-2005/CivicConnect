const Issue = require('../models/Issue');
const User = require('../models/User');

/**
 * Smart Governance Insights Engine
 * Generates automated, human-readable operational insights from platform data.
 */

async function generateInsights() {
  const insights = [];
  const now = new Date();
  const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now - 14 * 24 * 60 * 60 * 1000);

  // 1. Escalation rate change (week-over-week)
  const escThisWeek = await Issue.countDocuments({ isEscalated: true, isDeleted: false, updatedAt: { $gte: oneWeekAgo } });
  const escLastWeek = await Issue.countDocuments({ isEscalated: true, isDeleted: false, updatedAt: { $gte: twoWeeksAgo, $lt: oneWeekAgo } });
  if (escLastWeek > 0) {
    const change = Math.round(((escThisWeek - escLastWeek) / escLastWeek) * 100);
    if (change > 10) {
      insights.push({ severity: 'critical', icon: 'trending-up', title: 'Escalation Spike', message: `Escalation rate increased by ${change}% this week (${escThisWeek} vs ${escLastWeek} last week).` });
    } else if (change < -10) {
      insights.push({ severity: 'positive', icon: 'trending-down', title: 'Escalation Improvement', message: `Escalation rate decreased by ${Math.abs(change)}% this week. Good progress.` });
    }
  }

  // 2. Critical issues unresolved > 48h
  const criticalStale = await Issue.countDocuments({
    status: { $in: ['Pending', 'In Progress'] },
    isDeleted: false,
    createdAt: { $lte: new Date(now - 48 * 60 * 60 * 1000) },
  });
  if (criticalStale > 0) {
    insights.push({ severity: 'warning', icon: 'clock', title: 'Aging Issues Alert', message: `${criticalStale} issues remain unresolved for more than 48 hours. Immediate attention recommended.` });
  }

  // 3. Category trend detection
  const categories = ['garbage', 'drainage', 'streetlights', 'roads', 'water'];
  for (const cat of categories) {
    const thisWeek = await Issue.countDocuments({ category: cat, isDeleted: false, createdAt: { $gte: oneWeekAgo } });
    const lastWeek = await Issue.countDocuments({ category: cat, isDeleted: false, createdAt: { $gte: twoWeeksAgo, $lt: oneWeekAgo } });
    if (lastWeek > 0 && thisWeek > lastWeek * 1.5) {
      insights.push({ severity: 'warning', icon: 'alert', title: `${cat.charAt(0).toUpperCase() + cat.slice(1)} Reports Surging`, message: `${cat} complaints increased by ${Math.round(((thisWeek - lastWeek) / lastWeek) * 100)}% this week (${thisWeek} reports).` });
    }
  }

  // 4. Overloaded municipalities
  const municipalities = await User.find({ role: 'municipality', isActive: true, approvalStatus: 'approved' }).select('_id name organizationName');
  for (const muni of municipalities) {
    const backlog = await Issue.countDocuments({ assignedTo: muni._id, status: { $in: ['Pending', 'In Progress'] }, isDeleted: false });
    if (backlog > 15) {
      insights.push({ severity: 'warning', icon: 'overload', title: 'Municipality Overloaded', message: `${muni.organizationName || muni.name} has ${backlog} active issues — exceeds optimal threshold of 15.` });
    }
  }

  // 5. Resolution efficiency
  const totalThisWeek = await Issue.countDocuments({ isDeleted: false, createdAt: { $gte: oneWeekAgo } });
  const resolvedThisWeek = await Issue.countDocuments({ status: 'Resolved', isDeleted: false, updatedAt: { $gte: oneWeekAgo } });
  if (totalThisWeek > 0) {
    const efficiency = Math.round((resolvedThisWeek / totalThisWeek) * 100);
    if (efficiency < 30) {
      insights.push({ severity: 'critical', icon: 'low-efficiency', title: 'Low Resolution Rate', message: `Only ${efficiency}% of this week's issues have been resolved (${resolvedThisWeek}/${totalThisWeek}).` });
    } else if (efficiency > 70) {
      insights.push({ severity: 'positive', icon: 'high-efficiency', title: 'Strong Resolution Rate', message: `${efficiency}% resolution rate this week — platform performing well.` });
    }
  }

  // 6. New user growth
  const newUsers = await User.countDocuments({ createdAt: { $gte: oneWeekAgo } });
  if (newUsers > 10) {
    insights.push({ severity: 'info', icon: 'users', title: 'User Growth', message: `${newUsers} new users registered this week. Platform adoption is growing.` });
  }

  // 7. Zero-activity municipalities
  for (const muni of municipalities) {
    const resolved = await Issue.countDocuments({ assignedTo: muni._id, status: 'Resolved', isDeleted: false, updatedAt: { $gte: oneWeekAgo } });
    const assigned = await Issue.countDocuments({ assignedTo: muni._id, status: { $in: ['Pending', 'In Progress'] }, isDeleted: false });
    if (assigned > 3 && resolved === 0) {
      insights.push({ severity: 'critical', icon: 'inactive', title: 'Inactive Municipality', message: `${muni.organizationName || muni.name} has ${assigned} pending issues but zero resolutions this week.` });
    }
  }

  // Sort by severity
  const severityOrder = { critical: 0, warning: 1, info: 2, positive: 3 };
  insights.sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

  return insights;
}

module.exports = { generateInsights };
