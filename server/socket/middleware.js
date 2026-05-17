const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Socket.io JWT authentication middleware.
 * Validates token from handshake auth, attaches user to socket.
 */
async function socketAuth(socket, next) {
  try {
    let token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      token = decodeURIComponent(token);
    } catch {
      /* use raw token */
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('name email role location organizationName approvalStatus isActive');

    if (!user) return next(new Error('User not found'));
    if (!user.isActive) return next(new Error('Account inactive'));
    if (user.role !== 'admin' && user.approvalStatus !== 'approved') {
      return next(new Error('Account not approved'));
    }

    socket.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location || {},
      organizationName: user.organizationName || '',
    };

    next();
  } catch (err) {
    next(new Error('Invalid or expired token'));
  }
}

module.exports = { socketAuth };
