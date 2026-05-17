const ActivityLog = require('../models/ActivityLog');

exports.logActivity = (action, targetType) => {
  return async (req, res, next) => {
    // We'll capture the original res.send to log AFTER the request finishes successfully
    const oldSend = res.send;

    res.send = function (data) {
      res.send = oldSend;
      
      // Only log successful operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const responseData = JSON.parse(data);
        
        // Asynchronous logging to not block the response
        ActivityLog.create({
          user: req.user?.id,
          role: req.user?.role,
          action: action,
          targetType: targetType,
          targetId: req.params.id || responseData?.data?._id || null,
          metadata: {
            method: req.method,
            url: req.originalUrl,
            body: req.method !== 'GET' ? req.body : null,
          },
          ipAddress: req.ip || req.connection.remoteAddress,
        }).catch(err => console.error('Logging Error:', err));
      }
      
      return res.send(data);
    };

    next();
  };
};

/**
 * Manual logging function for events not triggered by a direct request (e.g. escalations)
 */
exports.manualLog = async ({ user, role, action, targetType, targetId, metadata, ipAddress }) => {
  try {
    await ActivityLog.create({
      user,
      role,
      action,
      targetType,
      targetId,
      metadata,
      ipAddress
    });
  } catch (err) {
    console.error('Manual Logging Error:', err);
  }
};
