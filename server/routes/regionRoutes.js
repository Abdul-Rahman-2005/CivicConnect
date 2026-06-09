const express = require('express');
const router = express.Router();
const State = require('../models/State');
const District = require('../models/District');
const City = require('../models/City');
const { normalizeLocationName } = require('../utils/locationUtils');

function escapeRegExp(string) {
  if (!string) return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// @desc    Get all states
// @route   GET /api/regions/states
router.get('/states', async (req, res) => {
  try {
    const states = await State.find({ isActive: true })
      .select('name code -_id')
      .sort({ name: 1 });
    res.json({ success: true, data: states });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @desc    Get districts for a state
// @route   GET /api/regions/districts/:state
router.get('/districts/:state', async (req, res) => {
  try {
    const stateInput = normalizeLocationName(req.params.state);
    
    // Find state to get exact name case-insensitively
    const stateDoc = await State.findOne({
      name: { $regex: new RegExp('^' + escapeRegExp(stateInput) + '$', 'i') }
    });
    
    if (!stateDoc) {
      return res.json({ success: true, data: [] });
    }

    const districts = await District.find({
      stateName: stateDoc.name,
      isActive: true
    })
      .select('name -_id')
      .sort({ name: 1 });

    res.json({ success: true, data: districts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @desc    Get cities for a district
// @route   GET /api/regions/cities/:district
router.get('/cities/:district', async (req, res) => {
  try {
    const districtInput = normalizeLocationName(req.params.district);
    
    // Find district to get exact name case-insensitively
    const districtDoc = await District.findOne({
      name: { $regex: new RegExp('^' + escapeRegExp(districtInput) + '$', 'i') }
    });

    if (!districtDoc) {
      return res.json({ success: true, data: [] });
    }

    const cities = await City.find({
      districtName: districtDoc.name,
      isActive: true
    })
      .select('name -_id')
      .sort({ name: 1 });

    res.json({ success: true, data: cities });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
