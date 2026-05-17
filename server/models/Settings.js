const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    platformName: {
      type: String,
      default: 'CivicConnect',
    },
    escalationDays: {
      type: Number,
      default: 3,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    sessionDurationDays: {
      type: Number,
      default: 30,
    },
    emailNotificationToggle: {
      type: Boolean,
      default: true,
    },
    approvalAlerts: {
      type: Boolean,
      default: true,
    },
    escalationAlerts: {
      type: Boolean,
      default: true,
    },
    smsNotificationToggle: {
      type: Boolean,
      default: false,
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Ensure only one settings document exists
settingsSchema.statics.getInstance = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
