const User = require('../models/User');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// Generate JWT
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id, 
      role: user.role, 
      approvalStatus: user.approvalStatus 
    }, 
    process.env.JWT_SECRET, 
    { expiresIn: '30d' }
  );
};

const { normalizeLocationName } = require('../utils/locationUtils');

// @desc    Register Citizen
// @route   POST /api/auth/signup/citizen
// @access  Public
exports.signupCitizen = async (req, res) => {
  const { name, email, phone, password, state, district, city } = req.body;

  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    user = await User.create({
      name,
      email,
      phone,
      password,
      location: { 
        state: normalizeLocationName(state), 
        district: normalizeLocationName(district), 
        city: normalizeLocationName(city) 
      },
      role: 'citizen',
      approvalStatus: 'approved', // Auto approved after OTP
      otp: { code: otpCode, expiresAt: otpExpires }
    });

    await sendOTPEmail(email, otpCode);
    res.status(201).json({ success: true, message: 'OTP sent to email' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Register Municipality
// @route   POST /api/auth/signup/municipality
// @access  Public
exports.signupMunicipality = async (req, res) => {
  const { organizationName, email, password, state, district, city } = req.body;

  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'Email already exists' });

    user = await User.create({
      name: organizationName, // Map org name to name field
      organizationName,
      email,
      password,
      location: { 
        state: normalizeLocationName(state), 
        district: normalizeLocationName(district), 
        city: normalizeLocationName(city) 
      },
      role: 'municipality',
      approvalStatus: 'pending',
      isVerified: true // Assuming official emails don't need OTP for now, or add if needed
    });

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful. Waiting for Higher Authority approval.' 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Register Higher Authority
// @route   POST /api/auth/signup/higher-authority
// @access  Public
exports.signupHigherAuthority = async (req, res) => {
  const { name, email, password, state, district, city } = req.body;

  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'Email already exists' });

    user = await User.create({
      name,
      email,
      password,
      location: { 
        state: normalizeLocationName(state), 
        district: normalizeLocationName(district), 
        city: normalizeLocationName(city) 
      },
      role: 'higher_authority',
      approvalStatus: 'pending'
    });

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful. Waiting for Admin approval.' 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOTP = async (req, res) => {
  const { email, code } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user || user.otp.code !== code || user.otp.expiresAt < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.otp = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Login User
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  const { email, phone, password } = req.body;

  try {
    // Check for email or phone
    const user = await User.findOne({ 
      $or: [{ email: email || '' }, { phone: phone || '' }] 
    }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check approval status for non-citizens
    if (user.role !== 'admin' && user.approvalStatus !== 'approved') {
      return res.status(403).json({ 
        message: `Your account is ${user.approvalStatus}. Please contact support.` 
      });
    }

    res.status(200).json({
      success: true,
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const sendOTPEmail = async (email, code) => {
  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: '"CivicConnect" <no-reply@civicconnect.gov>',
    to: email,
    subject: 'Verification Code',
    text: `Your verification code is ${code}`,
  });
};
