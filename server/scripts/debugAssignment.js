const mongoose = require('mongoose');
require('dotenv').config();
const { reverseGeocode } = require('../services/geocodeService');
const Municipality = require('../models/Municipality');
const User = require('../models/User');

async function debug() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB.');

  const lat = 16.3262;
  const lng = 80.9575;

  const geocoded = await reverseGeocode(lat, lng);
  console.log('Geocoded data:', geocoded);

  let municipality = null;
  let failureReason = null;
  let isApproved = false;

  // 1. Pincode lookup
  if (geocoded.pincode) {
    municipality = await Municipality.findOne({
      pincodes: geocoded.pincode,
    });
    console.log('1. Pincode match result:', municipality ? municipality.name : 'null');
  }

  // 2. Fallback state+district+city match
  if (!municipality && geocoded.state && geocoded.district && geocoded.city) {
    municipality = await Municipality.findOne({
      state: geocoded.state,
      district: geocoded.district,
      city: geocoded.city,
    });
    console.log('2. Fallback city match result:', municipality ? municipality.name : 'null');
  }

  // 3. Fallback state+district match
  if (!municipality && geocoded.state && geocoded.district) {
    municipality = await Municipality.findOne({
      state: geocoded.state,
      district: geocoded.district,
    });
    console.log('3. Fallback district match result:', municipality ? municipality.name : 'null');
  }

  // 4. Polygon geo intersects lookup
  if (!municipality) {
    municipality = await Municipality.findOne({
      boundary: {
        $geoIntersects: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
        },
      },
    });
    console.log('4. Polygon match result:', municipality ? municipality.name : 'null');
  }

  let muniUser = null;
  if (municipality && municipality.adminUser) {
    muniUser = await User.findById(municipality.adminUser);
  }

  console.log('Found Municipality:', municipality);
  console.log('Found Muni Admin User:', muniUser);

  if (!municipality) {
    failureReason = 'Municipality validation failed: no municipality registered for this jurisdiction';
  } else if (!muniUser) {
    failureReason = 'Municipality validation failed: municipality document found but has no registered admin user';
  } else if (muniUser.approvalStatus !== 'approved') {
    failureReason = `Municipality approval validation failed: administrator account approval status is "${muniUser.approvalStatus}" (needs to be approved)`;
  } else if (muniUser.isActive !== true) {
    failureReason = 'Municipality status validation failed: administrator account is inactive/suspended';
  } else {
    isApproved = true;
  }

  console.log('isApproved:', isApproved);
  console.log('failureReason:', failureReason);

  process.exit(0);
}

debug();
