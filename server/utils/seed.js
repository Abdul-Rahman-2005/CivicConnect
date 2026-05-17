const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Municipality = require('../models/Municipality');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Clear existing data
    await User.deleteMany();
    await Municipality.deleteMany();

    // Create Admin Account
    await User.create({
      name: 'System Administrator',
      email: 'rahmanabdulshaik826@gmail.com',
      password: 'Rahman@2005',
      role: 'admin',
      approvalStatus: 'approved',
      isVerified: true
    });

    // Create Sample Municipalities (GeoJSON polygons)
    const municipalities = [
      {
        name: 'Downtown District',
        boundary: {
          type: 'Polygon',
          coordinates: [[
            [72.8, 19.0], [72.9, 19.0], [72.9, 19.1], [72.8, 19.1], [72.8, 19.0]
          ]]
        }
      },
      {
        name: 'North Zone',
        boundary: {
          type: 'Polygon',
          coordinates: [[
            [72.8, 19.1], [72.9, 19.1], [72.9, 19.2], [72.8, 19.2], [72.8, 19.1]
          ]]
        }
      }
    ];

    await Municipality.insertMany(municipalities);

    console.log('Data Seeded Successfully');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedData();
