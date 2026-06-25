const mongoose = require('mongoose');
require('dotenv').config();
const User = require('../models/User');

async function seedAdmin() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('DB Connected.');

    const adminEmail = 'rahmanabdulshaik826@gmail.com';

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log(`Admin user with email ${adminEmail} already exists!`);
      process.exit(0);
    }

    // Create Admin Account
    const admin = await User.create({
      name: 'System Administrator',
      email: adminEmail,
      password: 'Rahman@2005',
      role: 'admin',
      approvalStatus: 'approved',
      isVerified: true,
      isActive: true
    });

    console.log('Admin account seeded successfully:');
    console.log({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      approvalStatus: admin.approvalStatus,
      isVerified: admin.isVerified
    });

    process.exit(0);
  } catch (err) {
    console.error('Seeding admin failed:', err);
    process.exit(1);
  }
}

seedAdmin();
