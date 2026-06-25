const mongoose = require('mongoose');
require('dotenv').config();

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('DB Connected.');

  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
  const Municipality = mongoose.model('Municipality', new mongoose.Schema({}, { strict: false }));

  const users = await User.find({ role: 'municipality' });
  console.log('Municipality Users:');
  users.forEach(u => {
    console.log({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      approvalStatus: u.approvalStatus,
      isActive: u.isActive,
      location: u.location
    });
  });

  const munis = await Municipality.find({});
  console.log('\nMunicipalities in Municipality collection:');
  munis.forEach(m => {
    console.log({
      _id: m._id,
      name: m.name,
      state: m.state,
      district: m.district,
      city: m.city,
      pincodes: m.pincodes,
      adminUser: m.adminUser
    });
  });

  process.exit(0);
}

check();
