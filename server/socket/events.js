/**
 * Socket event handlers for client-initiated actions.
 */

function registerEvents(socket, io, presence) {
  // Mark notification as read — sync across tabs
  socket.on('notification:read', (notificationId) => {
    socket.to(`user_${socket.user.id}`).emit('notification:read_sync', notificationId);
  });

  // Mark all notifications read
  socket.on('notification:read_all', () => {
    socket.to(`user_${socket.user.id}`).emit('notification:read_all_sync');
  });

  // Request current presence stats (admin only)
  socket.on('presence:request', () => {
    if (socket.user.role === 'admin') {
      socket.emit('presence:stats', presence.getStats());
    }
  });

  // Heartbeat for presence
  socket.on('heartbeat', () => {
    presence.touch(socket.user.id);
  });
}

module.exports = { registerEvents };
