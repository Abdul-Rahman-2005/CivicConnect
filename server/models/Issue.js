const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: [true, 'Please add a category'],
      enum: ['garbage', 'drainage', 'streetlights', 'roads', 'water', 'other'],
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
    },
    mediaUrl: {
      type: String,
      required: [true, 'Please add an image/video'],
    },
    mediaPublicId: String,
    mediaResourceType: String,
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    address: {
      type: String,
      required: true,
    },
    accuracy: {
      type: Number,
      required: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Usually a municipality user
    },
    assignedMunicipality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Municipality',
    },
    assignmentStatus: {
      type: String,
      enum: ['Assigned', 'Unassigned'],
      default: 'Unassigned',
    },
    geocodedAddress: {
      state: String,
      district: String,
      city: String,
      pincode: String,
    },
    assignmentDebug: {
      coordinates: {
        type: [Number],
        default: undefined
      },
      reverseGeocode: mongoose.Schema.Types.Mixed,
      state: String,
      district: String,
      municipality: String,
      municipalityFound: Boolean,
      municipalityApproved: Boolean,
      assignedMunicipality: mongoose.Schema.Types.ObjectId,
      assignmentStatus: String,
      failureReason: String,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    isEscalated: {
      type: Boolean,
      default: false,
    },
    escalatedDate: {
      type: Date,
    },
    resolutionProof: {
      mediaUrl: String,
      publicId: String,
      resourceType: String,
      timestamp: Date,
      comments: String,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    history: [
      {
        status: String,
        updatedAt: {
          type: Date,
          default: Date.now,
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        comment: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// GeoSpatial Index
issueSchema.index({ location: '2dsphere' });

const { normalizeLocationName } = require('../utils/locationUtils');

issueSchema.pre('save', function () {
  if (this.geocodedAddress) {
    if (this.geocodedAddress.state) this.geocodedAddress.state = normalizeLocationName(this.geocodedAddress.state);
    if (this.geocodedAddress.district) this.geocodedAddress.district = normalizeLocationName(this.geocodedAddress.district);
    if (this.geocodedAddress.city) this.geocodedAddress.city = normalizeLocationName(this.geocodedAddress.city);
  }
});

module.exports = mongoose.model('Issue', issueSchema);
