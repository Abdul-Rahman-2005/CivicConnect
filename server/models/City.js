const mongoose = require('mongoose');

const citySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a city name'],
      trim: true,
    },
    districtName: {
      type: String,
      required: [true, 'Please add a district name'],
      trim: true,
    },
    stateName: {
      type: String,
      required: [true, 'Please add a state name'],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save normalization: Title Case names
const { toTitleCase } = require('../utils/locationUtils');
citySchema.pre('save', function (next) {
  if (this.name) this.name = toTitleCase(this.name);
  if (this.districtName) this.districtName = toTitleCase(this.districtName);
  if (this.stateName) this.stateName = toTitleCase(this.stateName);
  next();
});

// Indexes for fast lookup
citySchema.index({ districtName: 1 });
citySchema.index({ stateName: 1 });

module.exports = mongoose.model('City', citySchema);
