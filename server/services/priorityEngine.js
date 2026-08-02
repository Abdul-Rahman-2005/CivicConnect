const Issue = require('../models/Issue');

/**
 * Smart Issue Prioritization Engine
 * Calculates priority score based on multiple weighted factors.
 */

const CATEGORY_WEIGHTS = {
  water: 9,
  drainage: 8,
  roads: 7,
  streetlights: 6,
  garbage: 5,
  other: 4,
};

const SEVERITY_KEYWORDS = {
  critical: ['flood', 'collapse', 'hospital', 'school', 'emergency', 'danger', 'accident', 'leak', 'overflow', 'sewage'],
  high: ['broken', 'blocked', 'damaged', 'unsafe', 'children', 'elderly', 'main road'],
  medium: ['cracked', 'slow', 'partial', 'minor'],
};

/**
 * Calculate priority for a single issue.
 * @param {Object} issue - The issue document
 * @param {Object} context - Additional context { nearbyCount, municipalityBacklog }
 * @returns {{ priority: string, score: number, reason: string, confidence: number }}
 */
function calculatePriority(issue, context = {}) {
  let score = 0;
  const reasons = [];

  // 1. Category weight (0-18)
  const catWeight = CATEGORY_WEIGHTS[issue.category] || 4;
  score += catWeight * 2;
  if (catWeight >= 8) reasons.push(`High-impact category: ${issue.category}`);

  // 2. Description severity analysis (0-20)
  const desc = (issue.description || '').toLowerCase();
  let severityBonus = 0;
  for (const keyword of SEVERITY_KEYWORDS.critical) {
    if (desc.includes(keyword)) { severityBonus = 20; reasons.push(`Critical keyword: "${keyword}"`); break; }
  }
  if (severityBonus === 0) {
    for (const keyword of SEVERITY_KEYWORDS.high) {
      if (desc.includes(keyword)) { severityBonus = 12; reasons.push(`High-severity keyword: "${keyword}"`); break; }
    }
  }
  if (severityBonus === 0) {
    for (const keyword of SEVERITY_KEYWORDS.medium) {
      if (desc.includes(keyword)) { severityBonus = 6; break; }
    }
  }
  score += severityBonus;

  // 3. Issue age pressure (0-15)
  const ageHours = (Date.now() - new Date(issue.createdAt).getTime()) / (1000 * 60 * 60);
  if (ageHours > 72) { score += 15; reasons.push(`Aging issue: ${Math.round(ageHours)}h old`); }
  else if (ageHours > 48) { score += 10; reasons.push('Issue pending >48h'); }
  else if (ageHours > 24) { score += 5; }

  // 4. Escalation status (0-15)
  if (issue.isEscalated) { score += 15; reasons.push('Already escalated'); }

  // 5. Nearby repeated reports (0-12)
  const nearbyCount = context.nearbyCount || 0;
  if (nearbyCount >= 5) { score += 12; reasons.push(`${nearbyCount} similar reports nearby`); }
  else if (nearbyCount >= 3) { score += 8; reasons.push(`${nearbyCount} nearby reports`); }
  else if (nearbyCount >= 1) { score += 4; }

  // 6. Municipality backlog pressure (0-10)
  const backlog = context.municipalityBacklog || 0;
  if (backlog > 20) { score += 10; reasons.push('Municipality heavily overloaded'); }
  else if (backlog > 10) { score += 5; reasons.push('Municipality backlog growing'); }

  // 7. Infrastructure sensitivity (0-10)
  const infraKeywords = ['hospital', 'school', 'bridge', 'highway', 'station', 'market', 'temple', 'mosque', 'church'];
  const addr = (issue.address || '').toLowerCase();
  for (const kw of infraKeywords) {
    if (addr.includes(kw) || desc.includes(kw)) {
      score += 10;
      reasons.push(`Near sensitive infrastructure: ${kw}`);
      break;
    }
  }

  // 8. Community support pressure (0-15)
  const supportCount = issue.supportCount || 0;
  if (supportCount >= 50) { score += 15; reasons.push(`Massive community support: ${supportCount} citizens`); }
  else if (supportCount >= 25) { score += 10; reasons.push(`Strong community support: ${supportCount} citizens`); }
  else if (supportCount >= 10) { score += 5; reasons.push(`${supportCount} citizens supporting`); }
  else if (supportCount >= 5) { score += 3; }

  // Normalize score to 0-100
  score = Math.min(100, score);

  // Determine priority level
  let priority;
  if (score >= 70) priority = 'Critical';
  else if (score >= 50) priority = 'High';
  else if (score >= 30) priority = 'Medium';
  else priority = 'Low';

  // Confidence based on data completeness
  let confidence = 60;
  if (issue.description && issue.description.length > 20) confidence += 15;
  if (nearbyCount > 0) confidence += 10;
  if (backlog > 0) confidence += 10;
  if (issue.address) confidence += 5;
  confidence = Math.min(95, confidence);

  return {
    priority,
    score,
    reason: reasons.length > 0 ? reasons.join('; ') : 'Standard priority assessment',
    confidence,
  };
}

/**
 * Calculate priority with full context for a given issue.
 */
async function calculatePriorityWithContext(issue) {
  // Count nearby issues (within ~500m ≈ 0.005 degrees)
  let nearbyCount = 0;
  if (issue.location && issue.location.coordinates) {
    nearbyCount = await Issue.countDocuments({
      _id: { $ne: issue._id },
      isDeleted: false,
      category: issue.category,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: issue.location.coordinates },
          $maxDistance: 500,
        },
      },
    }).catch(() => 0);
  }

  // Municipality backlog
  let municipalityBacklog = 0;
  if (issue.assignedTo) {
    municipalityBacklog = await Issue.countDocuments({
      assignedTo: issue.assignedTo,
      status: { $in: ['Pending', 'In Progress'] },
      isDeleted: false,
    }).catch(() => 0);
  }

  return calculatePriority(issue, { nearbyCount, municipalityBacklog });
}

/**
 * Batch-prioritize all unresolved issues.
 */
async function prioritizeAllIssues() {
  const issues = await Issue.find({ status: { $ne: 'Resolved' }, isDeleted: false });
  const results = [];

  for (const issue of issues) {
    const priority = await calculatePriorityWithContext(issue);
    results.push({ _id: issue._id, category: issue.category, address: issue.address, ...priority });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

module.exports = { calculatePriority, calculatePriorityWithContext, prioritizeAllIssues };
