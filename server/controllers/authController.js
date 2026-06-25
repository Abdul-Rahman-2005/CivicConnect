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

/**
 * Check for existing user by email or phone and return a specific error message.
 * @returns {string|null} Error message if conflict found, null if clear.
 */
async function checkDuplicateUser(email, phone, role) {
  const normalizedEmail = (email || '').toLowerCase().trim();

  // Check email
  const byEmail = await User.findOne({ email: normalizedEmail });
  if (byEmail) {
    // Provide role-specific message
    if (role === 'municipality' && byEmail.role === 'municipality') {
      return 'A municipality is already registered with this email address.';
    }
    if (role === 'higher_authority' && byEmail.role === 'higher_authority') {
      return 'A higher authority is already registered with this email address.';
    }
    return 'An account with this email address already exists. Please log in or use a different email.';
  }

  // Check phone (only if provided)
  if (phone && phone.trim()) {
    const byPhone = await User.findOne({ phone: phone.trim() });
    if (byPhone) {
      return 'An account with this phone number already exists. Please use a different number.';
    }
  }

  return null; // No conflict
}

// @desc    Register Citizen
// @route   POST /api/auth/signup/citizen
// @access  Public
exports.signupCitizen = async (req, res) => {
  const { name, email, phone, password, state, district, city } = req.body;

  try {
    // Input validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (!state || !district || !city) {
      return res.status(400).json({ message: 'Please select complete location details (state, district, city).' });
    }

    const duplicateError = await checkDuplicateUser(email, phone, 'citizen');
    if (duplicateError) return res.status(400).json({ message: duplicateError });

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || undefined,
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
    // Handle MongoDB duplicate key errors specifically
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      if (field === 'email') {
        return res.status(400).json({ message: 'An account with this email address already exists.' });
      }
      if (field === 'phone') {
        return res.status(400).json({ message: 'An account with this phone number already exists.' });
      }
      return res.status(400).json({ message: 'An account with these details already exists.' });
    }
    console.error('Citizen signup error:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Register Municipality
// @route   POST /api/auth/signup/municipality
// @access  Public
exports.signupMunicipality = async (req, res) => {
  const { organizationName, name, email, phone, password, state, district, city } = req.body;

  try {
    const orgName = (organizationName || name || '').trim();
    if (!orgName) {
      return res.status(400).json({ message: 'Organization name is required.' });
    }
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    if (!state || !district || !city) {
      return res.status(400).json({ message: 'Please select complete location details (state, district, city).' });
    }

    const duplicateError = await checkDuplicateUser(email, phone, 'municipality');
    if (duplicateError) return res.status(400).json({ message: duplicateError });

    const user = await User.create({
      name: orgName, // Map org name to name field
      organizationName: orgName,
      email: email.toLowerCase().trim(),
      phone: phone || undefined,
      password,
      location: { 
        state: normalizeLocationName(state), 
        district: normalizeLocationName(district), 
        city: normalizeLocationName(city) 
      },
      role: 'municipality',
      approvalStatus: 'pending',
      isVerified: true
    });

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful. Waiting for Higher Authority approval.' 
    });
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      if (field === 'email') {
        return res.status(400).json({ message: 'A municipality is already registered with this email.' });
      }
      if (field === 'phone') {
        return res.status(400).json({ message: 'An account with this phone number already exists.' });
      }
      return res.status(400).json({ message: 'A municipality with these details already exists.' });
    }
    console.error('Municipality signup error:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Register Higher Authority
// @route   POST /api/auth/signup/higher-authority
// @access  Public
exports.signupHigherAuthority = async (req, res) => {
  const { name, email, phone, password, state, district, city } = req.body;

  try {
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (!state || !district || !city) {
      return res.status(400).json({ message: 'Please select complete location details (state, district, city).' });
    }

    const duplicateError = await checkDuplicateUser(email, phone, 'higher_authority');
    if (duplicateError) return res.status(400).json({ message: duplicateError });

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || undefined,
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
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      if (field === 'email') {
        return res.status(400).json({ message: 'A higher authority is already registered with this email.' });
      }
      if (field === 'phone') {
        return res.status(400).json({ message: 'An account with this phone number already exists.' });
      }
      return res.status(400).json({ message: 'An account with these details already exists.' });
    }
    console.error('Higher authority signup error:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOTP = async (req, res) => {
  const { email, code } = req.body;

  try {
    const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
    if (!user || !user.otp || user.otp.code !== code || user.otp.expiresAt < Date.now()) {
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
    // Normalize email for lookup
    const normalizedEmail = (email || '').toLowerCase().trim();
    const normalizedPhone = (phone || '').trim();

    // Check for email or phone
    const user = await User.findOne({ 
      $or: [
        ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
      ]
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
