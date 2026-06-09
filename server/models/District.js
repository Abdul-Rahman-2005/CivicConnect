const mongoose = require('mongoose');

const districtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a district name'],
      trim: true,
    },
    stateName: {
      type: String,
      required: [true, 'Please add a state name'],
      trim: true,
    },
    stateCode: {
      type: String,
      required: [true, 'Please add a state code'],
      trim: true,
      uppercase: true,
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
districtSchema.pre('save', function (next) {
  if (this.name) {
    this.name = toTitleCase(this.name);
  }
  if (this.stateName) {
    this.stateName = toTitleCase(this.stateName);
  }
  if (this.stateCode) {
    this.stateCode = this.stateCode.trim().toUpperCase();
  }
  next();
});

// Compound index for fast regional queries
districtSchema.index({ stateName: 1, name: 1 });

module.exports = mongoose.model('District', districtSchema);
