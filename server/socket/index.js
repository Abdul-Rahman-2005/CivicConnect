const { Server } = require('socket.io');
const { socketAuth } = require('./middleware');
const { joinRooms, leaveAllRooms } = require('./rooms');
const { registerEvents } = require('./events');
const { getSocketCorsOptions } = require('../config/cors');

/** In-memory presence tracker */
class PresenceTracker {
  constructor() {
    this.users = new Map(); // userId -> { role, name, socketIds: Set, lastActive }
  }

  add(userId, socketId, meta) {
    const existing = this.users.get(userId);
    if (existing) {
      existing.socketIds.add(socketId);
      existing.lastActive = Date.now();
    } else {
      this.users.set(userId, {
        role: meta.role,
        name: meta.name,
        socketIds: new Set([socketId]),
        lastActive: Date.now(),
      });
    }
  }

  remove(userId, socketId) {
    const entry = this.users.get(userId);
    if (!entry) return;
    entry.socketIds.delete(socketId);
    if (entry.socketIds.size === 0) this.users.delete(userId);
  }

  touch(userId) {
    const entry = this.users.get(userId);
    if (entry) entry.lastActive = Date.now();
  }

  getStats() {
    let citizens = 0, municipalities = 0, authorities = 0, admins = 0;
    for (const [, u] of this.users) {
      if (u.role === 'citizen') citizens++;
      else if (u.role === 'municipality') municipalities++;
      else if (u.role === 'higher_authority') authorities++;
      else if (u.role === 'admin') admins++;
    }
    return { total: this.users.size, citizens, municipalities, authorities, admins };
  }
}

let ioInstance = null;
const presence = new PresenceTracker();

function initSocket(httpServer) {
  // Client may request /socket.io?EIO=4 — Engine.IO needs /socket.io/?EIO=4
  httpServer.prependListener('request', (req) => {
    if (req.url && /^\/socket\.io\?/.test(req.url)) {
      req.url = req.url.replace('/socket.io?', '/socket.io/?');
    }
  });

  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: getSocketCorsOptions(),
    pingTimeout: 60000,
    pingInterval: 25000,
    allowEIO3: true,
  });

  io.use(socketAuth);

  io.on('connection', (socket) => {
    const { id, name, role } = socket.user;
    console.log(`[Socket] ${role}:${name} connected (${socket.id})`);

    // Join role-based rooms
    joinRooms(socket);

    // Track presence
    presence.add(id, socket.id, socket.user);
    io.to('admin_global').emit('presence:update', presence.getStats());

    // Register client-initiated events
    registerEvents(socket, io, presence);

    socket.on('disconnect', () => {
      console.log(`[Socket] ${role}:${name} disconnected`);
      leaveAllRooms(socket);
      presence.remove(id, socket.id);
      io.to('admin_global').emit('presence:update', presence.getStats());
    });
  });

  ioInstance = io;
  return io;
}

/** Get the live io instance for use in controllers/services */
function getIO() {
  return ioInstance;
}

module.exports = { initSocket, getIO, presence };
