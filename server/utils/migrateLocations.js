require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Municipality = require('../models/Municipality');
const Issue = require('../models/Issue');
const { normalizeLocationName } = require('./locationUtils');

async function runMigration() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb+srv://CivicConnect:Rahman%402005@civicconnect.lafdaac.mongodb.net/?appName=CivicConnect';
    console.log('Connecting to MongoDB for migration...');
    await mongoose.connect(mongoUri);
    console.log('Connected!');

    console.log('\n--- 1. AUDITING & CLEANING UP USERS ---');
    const users = await User.find();
    let userChanges = 0;
    for (const user of users) {
      if (user.location) {
        let changed = false;
        const origState = user.location.state;
        const origDistrict = user.location.district;
        const origCity = user.location.city;

        const normState = normalizeLocationName(origState);
        const normDistrict = normalizeLocationName(origDistrict);
        const normCity = normalizeLocationName(origCity);

        if (origState !== normState) {
          user.location.state = normState;
          changed = true;
        }
        if (origDistrict !== normDistrict) {
          user.location.district = normDistrict;
          changed = true;
        }
        if (origCity !== normCity) {
          user.location.city = normCity;
          changed = true;
        }

        if (changed) {
          console.log(`User [${user.email}] location updated: State "${origState}" -> "${normState}", District "${origDistrict}" -> "${normDistrict}", City "${origCity}" -> "${normCity}"`);
          await user.save();
          userChanges++;
        }
      }
    }
    console.log(`Total users updated: ${userChanges}`);

    console.log('\n--- 2. AUDITING & CLEANING UP MUNICIPALITIES ---');
    const munis = await Municipality.find();
    let muniChanges = 0;
    for (const muni of munis) {
      let changed = false;
      let origState = muni.state;
      let origDistrict = muni.district;
      let origCity = muni.city;

      // Set fallback defaults for dummy seeded municipalities
      if (!origState || origState === 'undefined' || origState === 'null') {
        origState = 'maharashtra';
        changed = true;
      }
      if (!origDistrict || origDistrict === 'undefined' || origDistrict === 'null') {
        origDistrict = 'mumbai';
        changed = true;
      }
      if (!origCity || origCity === 'undefined' || origCity === 'null') {
        origCity = 'mumbai';
        changed = true;
      }

      const normState = normalizeLocationName(origState);
      const normDistrict = normalizeLocationName(origDistrict);
      const normCity = normalizeLocationName(origCity);

      if (muni.state !== normState) {
        muni.state = normState;
        changed = true;
      }
      if (muni.district !== normDistrict) {
        muni.district = normDistrict;
        changed = true;
      }
      if (muni.city !== normCity) {
        muni.city = normCity;
        changed = true;
      }

      if (changed) {
        console.log(`Municipality [${muni.name}] updated: State "${origState}" -> "${normState}", District "${origDistrict}" -> "${normDistrict}", City "${origCity}" -> "${normCity}"`);
        await muni.save();
        muniChanges++;
      }
    }
    console.log(`Total municipalities updated: ${muniChanges}`);

    console.log('\n--- 3. CREATING MISSING MUNICIPALITY DOCUMENTS ---');
    const approvedMuniUsers = await User.find({ role: 'municipality', approvalStatus: 'approved' });
    let createdMunis = 0;
    for (const user of approvedMuniUsers) {
      let muniDoc = await Municipality.findOne({ adminUser: user._id });
      if (!muniDoc) {
        // Try matching by name/location
        muniDoc = await Municipality.findOne({
          name: user.organizationName || user.name,
          state: user.location.state,
          district: user.location.district,
          city: user.location.city,
        });
      }

      if (!muniDoc) {
        muniDoc = await Municipality.create({
          name: user.organizationName || user.name,
          state: user.location.state,
          district: user.location.district,
          city: user.location.city,
          adminUser: user._id,
          pincodes: [],
        });
        console.log(`Created missing Municipality document for user "${user.email}" (Org: "${user.organizationName || user.name}"): Location [${muniDoc.state}, ${muniDoc.district}, ${muniDoc.city}]`);
        createdMunis++;
      } else if (!muniDoc.adminUser) {
        muniDoc.adminUser = user._id;
        await muniDoc.save();
        console.log(`Linked existing Municipality document "${muniDoc.name}" to adminUser "${user.email}"`);
      }
    }
    console.log(`Total missing municipalities created: ${createdMunis}`);

    console.log('\n--- 4. AUDITING & CLEANING UP ISSUES ---');
    const issues = await Issue.find();
    let issueChanges = 0;
    for (const issue of issues) {
      let changed = false;

      // Handle geocodedAddress normalization / geocoding recovery
      if (!issue.geocodedAddress || !issue.geocodedAddress.state || issue.geocodedAddress.state === '') {
        const [lng, lat] = issue.location.coordinates;
        console.log(`Geocoding coordinates [${lng}, ${lat}] for issue [${issue._id}]...`);
        const { reverseGeocode } = require('../services/geocodeService');
        const geocoded = await reverseGeocode(lat, lng);
        if (geocoded && geocoded.state) {
          issue.geocodedAddress = {
            state: geocoded.state,
            district: geocoded.district,
            city: geocoded.city,
            pincode: geocoded.pincode
          };
          changed = true;
          console.log(`Geocoded address for issue [${issue._id}]: ${JSON.stringify(issue.geocodedAddress)}`);
        }
      } else {
        const origState = issue.geocodedAddress.state;
        const origDistrict = issue.geocodedAddress.district;
        const origCity = issue.geocodedAddress.city;

        const normState = normalizeLocationName(origState);
        const normDistrict = normalizeLocationName(origDistrict);
        const normCity = normalizeLocationName(origCity);

        if (origState !== normState) {
          issue.geocodedAddress.state = normState;
          changed = true;
        }
        if (origDistrict !== normDistrict) {
          issue.geocodedAddress.district = normDistrict;
          changed = true;
        }
        if (origCity !== normCity) {
          issue.geocodedAddress.city = normCity;
          changed = true;
        }
      }

      // Automatically re-run assignment if the issue is currently unassigned
      if (issue.assignmentStatus === 'Unassigned') {
        // Look up corresponding approved municipality
        let addressToUse = issue.geocodedAddress || {};
        if (addressToUse.state && addressToUse.district) {
          const matchingMuni = await Municipality.findOne({
            state: addressToUse.state,
            district: addressToUse.district,
          });

          if (matchingMuni && matchingMuni.adminUser) {
            const muniUser = await User.findById(matchingMuni.adminUser);
            if (muniUser && muniUser.approvalStatus === 'approved' && muniUser.isActive === true) {
              issue.assignedTo = matchingMuni.adminUser;
              issue.assignedMunicipality = matchingMuni._id;
              issue.assignmentStatus = 'Assigned';
              changed = true;
              console.log(`Reassigned Unassigned Issue [${issue._id}] at "${issue.address}" to approved Municipality "${matchingMuni.name}"`);
            }
          }
        }
      }

      if (changed) {
        await issue.save();
        issueChanges++;
      }
    }
    console.log(`Total issues updated/reassigned: ${issueChanges}`);

    console.log('\nMigration and Clean-up completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
