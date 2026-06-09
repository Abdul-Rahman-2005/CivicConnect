const mongoose = require('mongoose');

const municipalitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      unique: true,
    },
    state: {
      type: String,
      required: [true, 'Please add a state'],
    },
    district: {
      type: String,
      required: [true, 'Please add a district'],
    },
    city: {
      type: String,
    },
    pincodes: {
      type: [String],
      default: [],
    },
    boundary: {
      type: {
        type: String,
        enum: ['Polygon'],
      },
      coordinates: {
        type: [[[Number]]], // Array of arrays of arrays of numbers for Polygon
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

const { normalizeLocationName } = require('../utils/locationUtils');

municipalitySchema.pre('save', function () {
  if (this.state) this.state = normalizeLocationName(this.state);
  if (this.district) this.district = normalizeLocationName(this.district);
  if (this.city) this.city = normalizeLocationName(this.city);
});

// GeoSpatial Index (only if boundary is present)
municipalitySchema.index({ boundary: '2dsphere' }, { sparse: true });
// Pincode lookup index
municipalitySchema.index({ pincodes: 1 });
municipalitySchema.index({ state: 1, district: 1 });

module.exports = mongoose.model('Municipality', municipalitySchema);
