const mongoose = require('mongoose');

const stateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a state name'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Please add a state code'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      required: [true, 'Please add a type'],
      enum: ['state', 'union_territory'],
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
stateSchema.pre('save', function (next) {
  if (this.name) {
    this.name = toTitleCase(this.name);
  }
  if (this.code) {
    this.code = this.code.trim().toUpperCase();
  }
  next();
});

// Indexes are automatically created for unique fields (name, code)
module.exports = mongoose.model('State', stateSchema);
