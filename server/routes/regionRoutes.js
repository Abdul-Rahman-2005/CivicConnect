const express = require('express');
const router = express.Router();
const locations = require('../data/locations');

// @desc    Get all states
// @route   GET /api/regions/states
router.get('/states', (req, res) => {
  res.json({ success: true, data: locations.states });
});

// @desc    Get districts for a state
// @route   GET /api/regions/districts/:state
router.get('/districts/:state', (req, res) => {
  const districts = locations.districts[req.params.state] || [];
  res.json({ success: true, data: districts });
});

// @desc    Get cities for a district
// @route   GET /api/regions/cities/:district
router.get('/cities/:district', (req, res) => {
  const cities = locations.cities[req.params.district] || [];
  res.json({ success: true, data: cities });
});

module.exports = router;
