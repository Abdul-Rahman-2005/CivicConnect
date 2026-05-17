/**
 * Role-based room management for Socket.io.
 * Joins each socket to the appropriate rooms based on user role and location.
 */

function joinRooms(socket) {
  const { id, role, location, organizationName } = socket.user;

  // Personal room — every user gets one
  socket.join(`user_${id}`);

  switch (role) {
    case 'citizen':
      socket.join(`citizen_${id}`);
      if (location.district) socket.join(`district_${location.district}`);
      break;

    case 'municipality':
      if (location.district) socket.join(`municipality_${location.district}`);
      if (organizationName) socket.join(`municipality_${organizationName}`);
      if (location.state) socket.join(`state_${location.state}`);
      break;

    case 'higher_authority':
      if (location.district) socket.join(`authority_${location.district}`);
      if (location.state) socket.join(`authority_${location.state}`);
      break;

    case 'admin':
      socket.join('admin_global');
      break;
  }

  // Global room for platform-wide broadcasts
  socket.join('platform_global');
}

function leaveAllRooms(socket) {
  const rooms = [...socket.rooms];
  rooms.forEach((room) => {
    if (room !== socket.id) socket.leave(room);
  });
}

module.exports = { joinRooms, leaveAllRooms };
