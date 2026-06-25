const mongoose = require('mongoose');
require('dotenv').config();

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('DB Connected.');

  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
  const users = await User.find({});
  console.log(`Total Users: ${users.length}`);
  users.forEach(u => {
    console.log({
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      approvalStatus: u.approvalStatus,
      isVerified: u.isVerified,
      isActive: u.isActive,
      location: u.location,
      createdAt: u.createdAt
    });
  });

  process.exit(0);
}

check();
