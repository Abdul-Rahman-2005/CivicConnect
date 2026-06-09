require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Municipality = require('../models/Municipality');
const Issue = require('../models/Issue');
const { normalizeLocationName } = require('../utils/locationUtils');

async function migrate() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected!');

    const report = {
      users: { scanned: 0, updated: 0, changes: [] },
      municipalities: { scanned: 0, updated: 0, changes: [] },
      issues: { scanned: 0, updated: 0, changes: [] }
    };

    // 1. Scan Users Collection
    console.log('\nScanning Users...');
    const users = await User.find({});
    report.users.scanned = users.length;
    for (const u of users) {
      if (u.location) {
        let changed = false;
        const origState = u.location.state;
        const origDistrict = u.location.district;
        const origCity = u.location.city;

        const normState = normalizeLocationName(origState);
        const normDistrict = normalizeLocationName(origDistrict);
        const normCity = normalizeLocationName(origCity);

        if (origState !== normState) {
          u.location.state = normState;
          changed = true;
        }
        if (origDistrict !== normDistrict) {
          u.location.district = normDistrict;
          changed = true;
        }
        if (origCity !== normCity) {
          u.location.city = normCity;
          changed = true;
        }

        if (changed) {
          await u.save();
          report.users.updated++;
          report.users.changes.push({
            userId: u._id,
            name: u.name || u.email,
            before: { state: origState, district: origDistrict, city: origCity },
            after: { state: normState, district: normDistrict, city: normCity }
          });
        }
      }
    }

    // 2. Scan Municipalities Collection
    console.log('Scanning Municipalities...');
    const municipalities = await Municipality.find({});
    report.municipalities.scanned = municipalities.length;
    for (const m of municipalities) {
      let changed = false;
      const origState = m.state;
      const origDistrict = m.district;
      const origCity = m.city;

      const normState = normalizeLocationName(origState);
      const normDistrict = normalizeLocationName(origDistrict);
      const normCity = normalizeLocationName(origCity);

      if (origState !== normState) {
        m.state = normState;
        changed = true;
      }
      if (origDistrict !== normDistrict) {
        m.district = normDistrict;
        changed = true;
      }
      if (origCity !== normCity) {
        m.city = normCity;
        changed = true;
      }

      if (changed) {
        await m.save();
        report.municipalities.updated++;
        report.municipalities.changes.push({
          muniId: m._id,
          name: m.name,
          before: { state: origState, district: origDistrict, city: origCity },
          after: { state: normState, district: normDistrict, city: normCity }
        });
      }
    }

    // 3. Scan Issues Collection
    console.log('Scanning Issues...');
    const issues = await Issue.find({});
    report.issues.scanned = issues.length;
    for (const i of issues) {
      if (i.geocodedAddress) {
        let changed = false;
        const origState = i.geocodedAddress.state;
        const origDistrict = i.geocodedAddress.district;
        const origCity = i.geocodedAddress.city;

        const normState = normalizeLocationName(origState);
        const normDistrict = normalizeLocationName(origDistrict);
        const normCity = normalizeLocationName(origCity);

        if (origState !== normState) {
          i.geocodedAddress.state = normState;
          changed = true;
        }
        if (origDistrict !== normDistrict) {
          i.geocodedAddress.district = normDistrict;
          changed = true;
        }
        if (origCity !== normCity) {
          i.geocodedAddress.city = normCity;
          changed = true;
        }

        if (changed) {
          await i.save();
          report.issues.updated++;
          report.issues.changes.push({
            issueId: i._id,
            category: i.category,
            before: { state: origState, district: origDistrict, city: origCity },
            after: { state: normState, district: normDistrict, city: normCity }
          });
        }
      }
    }

    // Output Migration Audit Report
    console.log('\n==================================================');
    console.log('            LOCATION MIGRATION REPORT');
    console.log('==================================================');
    
    console.log(`\nUsers Scanned: ${report.users.scanned}`);
    console.log(`Users Updated/Normalized: ${report.users.updated}`);
    if (report.users.changes.length > 0) {
      console.log('Detailed User Changes:');
      report.users.changes.forEach(c => {
        console.log(`  - User "${c.name}" (${c.userId}):`);
        console.log(`    Before: state="${c.before.state}", district="${c.before.district}", city="${c.before.city}"`);
        console.log(`    After:  state="${c.after.state}", district="${c.after.district}", city="${c.after.city}"`);
      });
    }

    console.log(`\nMunicipalities Scanned: ${report.municipalities.scanned}`);
    console.log(`Municipalities Updated/Normalized: ${report.municipalities.updated}`);
    if (report.municipalities.changes.length > 0) {
      console.log('Detailed Municipality Changes:');
      report.municipalities.changes.forEach(c => {
        console.log(`  - Municipality "${c.name}" (${c.muniId}):`);
        console.log(`    Before: state="${c.before.state}", district="${c.before.district}", city="${c.before.city}"`);
        console.log(`    After:  state="${c.after.state}", district="${c.after.district}", city="${c.after.city}"`);
      });
    }

    console.log(`\nIssues Scanned: ${report.issues.scanned}`);
    console.log(`Issues Updated/Normalized: ${report.issues.updated}`);
    if (report.issues.changes.length > 0) {
      console.log('Detailed Issue Changes:');
      report.issues.changes.forEach(c => {
        console.log(`  - Issue ID: ${c.issueId} (Category: ${c.category}):`);
        console.log(`    Before: state="${c.before.state}", district="${c.before.district}", city="${c.before.city}"`);
        console.log(`    After:  state="${c.after.state}", district="${c.after.district}", city="${c.after.city}"`);
      });
    }

    console.log('\nMigration and auto-fixes applied successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
