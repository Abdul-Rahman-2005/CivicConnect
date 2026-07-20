const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Issue = require('../models/Issue');
const Municipality = require('../models/Municipality');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

async function cleanupDB() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('DB Connected.\n');

    // ── 1. Find the admin account first ──────────────────────────────
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.error('ERROR: No admin account found! Aborting to prevent full data loss.');
      process.exit(1);
    }
    console.log(`Admin account found: ${admin.email} (will be kept)\n`);

    // ── 2. Delete all non-admin users ────────────────────────────────
    const usersResult = await User.deleteMany({ role: { $ne: 'admin' } });
    console.log(`✅ Deleted ${usersResult.deletedCount} non-admin user(s)`);

    // ── 3. Delete all issues ─────────────────────────────────────────
    const issuesResult = await Issue.deleteMany({});
    console.log(`✅ Deleted ${issuesResult.deletedCount} issue(s)`);

    // ── 4. Delete all municipalities ─────────────────────────────────
    const muniResult = await Municipality.deleteMany({});
    console.log(`✅ Deleted ${muniResult.deletedCount} municipality record(s)`);

    // ── 5. Delete all notifications ──────────────────────────────────
    const notifResult = await Notification.deleteMany({});
    console.log(`✅ Deleted ${notifResult.deletedCount} notification(s)`);

    // ── 6. Delete all activity logs ──────────────────────────────────
    const logResult = await ActivityLog.deleteMany({});
    console.log(`✅ Deleted ${logResult.deletedCount} activity log(s)`);

    console.log('\n─────────────────────────────────────────');
    console.log('Cleanup complete. Database is now clean.');
    console.log(`Admin account preserved: ${admin.email}`);
    console.log('─────────────────────────────────────────');

    process.exit(0);
  } catch (err) {
    console.error('Cleanup failed:', err);
    process.exit(1);
  }
}

cleanupDB();
