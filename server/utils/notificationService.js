const Notification = require('../models/Notification');
const User = require('../models/User');
const { getIO } = require('../socket');

/**
 * Create and send a notification to a specific user.
 * Includes smart deduplication — prevents duplicate notifications for the
 * same recipient + type + issue within a 5-minute window.
 * Priority-based delivery: 'urgent' notifications bypass dedup.
 */
exports.createNotification = async ({
  recipient,
  sender,
  role,
  title,
  message,
  type,
  priority = 'medium',
  relatedIssue,
}) => {
  try {
    // Smart deduplication (skip for urgent notifications)
    if (priority !== 'urgent' && relatedIssue) {
      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
      const existing = await Notification.findOne({
        recipient,
        type,
        relatedIssue,
        createdAt: { $gte: fiveMinAgo },
      });
      if (existing) {
        // Skip duplicate — silently return existing
        return existing;
      }
    }

    const notification = await Notification.create({
      recipient, sender, role, title, message, type, priority, relatedIssue,
    });

    // Realtime push
    const io = getIO();
    if (io) {
      io.to(`user_${recipient}`).emit('notification:new', {
        _id: notification._id,
        title, message, type, priority, relatedIssue,
        read: false,
        createdAt: notification.createdAt,
      });
    }

    return notification;
  } catch (error) {
    console.error('Notification Service Error:', error);
    return null;
  }
};

/**
 * Broadcast a notification to all users of a specific role.
 */
exports.broadcastNotification = async ({
  role,
  title,
  message,
  type,
  priority = 'medium',
}) => {
  try {
    const users = await User.find({ role, isActive: true });
    const notifications = users.map((user) => ({
      recipient: user._id, role: user.role, title, message, type, priority,
    }));
    const created = await Notification.insertMany(notifications);

    // Realtime broadcast to each user's personal room
    const io = getIO();
    if (io) {
      for (const n of created) {
        io.to(`user_${n.recipient}`).emit('notification:new', {
          _id: n._id, title, message, type, priority,
          read: false, createdAt: n.createdAt,
        });
      }
    }

    return created;
  } catch (error) {
    console.error('Broadcast Notification Error:', error);
    return null;
  }
};

/**
 * Emit a generic realtime event to specific rooms (for dashboard/map sync).
 */
exports.emitRealtimeEvent = (eventName, data, rooms) => {
  const io = getIO();
  if (!io) return;
  if (Array.isArray(rooms)) {
    rooms.forEach((room) => io.to(room).emit(eventName, data));
  } else if (rooms) {
    io.to(rooms).emit(eventName, data);
  } else {
    io.emit(eventName, data);
  }
};

exports.markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { new: true }
  );
};

exports.markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
};
