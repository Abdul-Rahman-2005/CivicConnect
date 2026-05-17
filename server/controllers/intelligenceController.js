const { prioritizeAllIssues, calculatePriorityWithContext } = require('../services/priorityEngine');
const { getEscalationForecasts } = require('../services/escalationPredictor');
const { generateInsights } = require('../services/insightsEngine');
const { cache } = require('../services/cacheStore');
const Issue = require('../models/Issue');

/**
 * @desc    Get prioritized issue queue
 * @route   GET /api/intelligence/priorities
 * @access  Private (Admin, HA, Municipality)
 */
exports.getPriorities = async (req, res) => {
  try {
    const data = await cache.getOrSet('intel:priorities', () => prioritizeAllIssues(), 120);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Get escalation forecasts
 * @route   GET /api/intelligence/escalation-forecast
 * @access  Private (Admin, HA)
 */
exports.getEscalationForecast = async (req, res) => {
  try {
    const data = await cache.getOrSet('intel:escalation', () => getEscalationForecasts(20), 120);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Get governance insights
 * @route   GET /api/intelligence/insights
 * @access  Private (Admin, HA)
 */
exports.getInsights = async (req, res) => {
  try {
    const data = await cache.getOrSet('intel:insights', () => generateInsights(), 180);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Get priority for a single issue
 * @route   GET /api/intelligence/priority/:id
 * @access  Private
 */
exports.getIssuePriority = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: 'Issue not found' });
    const data = await calculatePriorityWithContext(issue);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @desc    Health check endpoint
 * @route   GET /api/health
 * @access  Public
 */
exports.healthCheck = async (req, res) => {
  const mongoose = require('mongoose');
  const dbState = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    database: dbStatus[dbState] || 'unknown',
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
    },
    cache: cache.stats(),
  });
};
