const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true, // Normalize to lowercase on save
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    phone: {
      type: String,
      unique: true,
      sparse: true, // Allow multiple nulls if not provided
      set: (v) => (!v || v.trim() === '' ? undefined : v.trim()), // Prevent empty string from violating unique
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['citizen', 'municipality', 'higher_authority', 'admin'],
      default: 'citizen',
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved', // Default for citizens
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    organizationName: {
      type: String,
    },
    location: {
      state: String,
      district: String,
      city: String,
    },
    avatar: {
      type: String,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    otp: {
      code: String,
      expiresAt: Date,
    },
    rejectionReason: {
      type: String,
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

const { normalizeLocationName } = require('../utils/locationUtils');

// Encrypt password using bcrypt
userSchema.pre('save', async function () {
  if (this.location) {
    if (this.location.state) this.location.state = normalizeLocationName(this.location.state);
    if (this.location.district) this.location.district = normalizeLocationName(this.location.district);
    if (this.location.city) this.location.city = normalizeLocationName(this.location.city);
  }

  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
