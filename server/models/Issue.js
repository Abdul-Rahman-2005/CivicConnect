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
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    isEscalated: {
      type: Boolean,
      default: false,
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

module.exports = mongoose.model('Issue', issueSchema);
