const mongoose = require('mongoose');

const municipalitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      unique: true,
    },
    boundary: {
      type: {
        type: String,
        enum: ['Polygon'],
        required: true,
      },
      coordinates: {
        type: [[[Number]]], // Array of arrays of arrays of numbers for Polygon
        required: true,
      },
    },
    adminUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    contactEmail: String,
    contactPhone: String,
  },
  {
    timestamps: true,
  }
);

// GeoSpatial Index
municipalitySchema.index({ boundary: '2dsphere' });

module.exports = mongoose.model('Municipality', municipalitySchema);
