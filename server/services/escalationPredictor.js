const Issue = require('../models/Issue');
const User = require('../models/User');

/**
 * Escalation Prediction System
 * Analyzes multiple factors to predict which issues are likely to escalate.
 */

/**
 * Predict escalation risk for a single issue.
 * @returns {{ riskPercent: number, predictedDelay: string, factors: string[], level: string }}
 */
async function predictEscalation(issue) {
  let risk = 0;
  const factors = [];

  // 1. Issue age vs category benchmark
  const ageHours = (Date.now() - new Date(issue.createdAt).getTime()) / (1000 * 60 * 60);
  if (issue.status === 'Pending' && ageHours > 36) {
    risk += 25;
    factors.push(`Pending for ${Math.round(ageHours)}h without action`);
  } else if (issue.status === 'Pending' && ageHours > 18) {
    risk += 12;
    factors.push('Approaching inactivity threshold');
  }

  // 2. Municipality workload
  if (issue.assignedTo) {
    const backlog = await Issue.countDocuments({
      assignedTo: issue.assignedTo,
      status: { $in: ['Pending', 'In Progress'] },
      isDeleted: false,
    });
    if (backlog > 15) { risk += 20; factors.push(`Municipality overloaded: ${backlog} active issues`); }
    else if (backlog > 8) { risk += 10; factors.push(`Municipality busy: ${backlog} active issues`); }
  }

  // 3. Municipality historical performance
  if (issue.assignedTo) {
    const totalAssigned = await Issue.countDocuments({ assignedTo: issue.assignedTo, isDeleted: false });
    const totalEscalated = await Issue.countDocuments({ assignedTo: issue.assignedTo, isEscalated: true, isDeleted: false });
    const escRate = totalAssigned > 0 ? (totalEscalated / totalAssigned) * 100 : 0;
    if (escRate > 30) { risk += 20; factors.push(`Municipality has ${Math.round(escRate)}% escalation history`); }
    else if (escRate > 15) { risk += 10; factors.push(`Municipality escalation rate: ${Math.round(escRate)}%`); }
  }

  // 4. Category risk profile
  const highRiskCategories = ['water', 'drainage'];
  if (highRiskCategories.includes(issue.category)) {
    risk += 10;
    factors.push(`${issue.category} issues have higher escalation probability`);
  }

  // 5. Regional issue density
  if (issue.location?.coordinates) {
    const nearbyActive = await Issue.countDocuments({
      status: { $in: ['Pending', 'In Progress'] },
      isDeleted: false,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: issue.location.coordinates },
          $maxDistance: 1000,
        },
      },
    }).catch(() => 0);
    if (nearbyActive > 8) { risk += 15; factors.push(`High regional density: ${nearbyActive} active issues within 1km`); }
    else if (nearbyActive > 4) { risk += 7; }
  }

  risk = Math.min(95, risk);

  // Predicted delay
  let predictedDelay;
  if (risk >= 70) predictedDelay = '< 24 hours to escalation';
  else if (risk >= 50) predictedDelay = '1-3 days estimated';
  else if (risk >= 30) predictedDelay = '3-5 days estimated';
  else predictedDelay = 'Low risk timeline';

  let level;
  if (risk >= 70) level = 'critical';
  else if (risk >= 50) level = 'high';
  else if (risk >= 25) level = 'moderate';
  else level = 'low';

  return { riskPercent: risk, predictedDelay, factors, level };
}

/**
 * Get escalation predictions for all active issues.
 */
async function getEscalationForecasts(limit = 20) {
  const issues = await Issue.find({
    status: { $in: ['Pending', 'In Progress'] },
    isEscalated: false,
    isDeleted: false,
  }).populate('assignedTo', 'name organizationName').sort('-createdAt').limit(50);

  const predictions = [];
  for (const issue of issues) {
    const prediction = await predictEscalation(issue);
    if (prediction.riskPercent >= 20) {
      predictions.push({
        _id: issue._id,
        category: issue.category,
        address: issue.address,
        status: issue.status,
        assignedTo: issue.assignedTo?.organizationName || issue.assignedTo?.name || 'Unassigned',
        createdAt: issue.createdAt,
        ...prediction,
      });
    }
  }

  predictions.sort((a, b) => b.riskPercent - a.riskPercent);
  return predictions.slice(0, limit);
}

module.exports = { predictEscalation, getEscalationForecasts };
