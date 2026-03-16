const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');

// Store active users and their socket connections
const activeUsers = new Map();
const videoRooms = new Map();

const socketHandlers = (io) => {
  // Authentication middleware for Socket.io
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);

    // Add user to active users
    activeUsers.set(socket.user.id, {
      socketId: socket.id,
      user: socket.user,
      connectedAt: new Date()
    });

    // Join user's personal room
    socket.join(`user:${socket.user.id}`);

    // Handle joining video/audio consultation room
    socket.on('join-room', ({ roomId }) => {
      socket.join(roomId);
      
      // Track room participants
      if (!videoRooms.has(roomId)) {
        videoRooms.set(roomId, new Set());
      }
      videoRooms.get(roomId).add(socket.user.id);

      // Notify others in the room
      socket.to(roomId).emit('user-joined', {
        userId: socket.user.id,
        participants: Array.from(videoRooms.get(roomId))
      });

      // Send current participants to the joining user
      socket.emit('room-participants', {
        participants: Array.from(videoRooms.get(roomId))
      });
    });

    // Handle leaving video/audio room
    socket.on('leave-room', ({ roomId }) => {
      socket.leave(roomId);
      
      if (videoRooms.has(roomId)) {
        videoRooms.get(roomId).delete(socket.user.id);
        
        socket.to(roomId).emit('user-left', {
          userId: socket.user.id,
          participants: Array.from(videoRooms.get(roomId))
        });
      }
    });

    // Handle WebRTC signaling
    socket.on('offer', ({ roomId, offer, targetUserId }) => {
      socket.to(roomId).emit('offer', {
        offer,
        senderId: socket.user.id
      });
    });

    socket.on('answer', ({ roomId, answer, targetUserId }) => {
      socket.to(roomId).emit('answer', {
        answer,
        senderId: socket.user.id
      });
    });

    socket.on('ice-candidate', ({ roomId, candidate, targetUserId }) => {
      socket.to(roomId).emit('ice-candidate', {
        candidate,
        senderId: socket.user.id
      });
    });

    // Handle chat messages
    socket.on('send-message', ({ recipientId, message }) => {
      const recipientSocket = activeUsers.get(recipientId);
      
      if (recipientSocket) {
        io.to(`user:${recipientId}`).emit('new-message', {
          senderId: socket.user.id,
          message,
          timestamp: new Date().toISOString()
        });
      }
    });

    // Handle typing indicator
    socket.on('typing', ({ recipientId }) => {
      io.to(`user:${recipientId}`).emit('user-typing', {
        userId: socket.user.id,
        isTyping: true
      });
    });

    socket.on('stop-typing', ({ recipientId }) => {
      io.to(`user:${recipientId}`).emit('user-typing', {
        userId: socket.user.id,
        isTyping: false
      });
    });

    // Handle consultation status updates
    socket.on('consultation-status', ({ consultationId, status }) => {
      // Broadcast to relevant parties
      io.emit('consultation-update', {
        consultationId,
        status,
        updatedBy: socket.user.id
      });
    });

    // Handle emergency alerts
    socket.on('emergency-alert', ({ location }) => {
      // In production, this would notify emergency services
      io.emit('emergency-notification', {
        userId: socket.user.id,
        location,
        timestamp: new Date().toISOString()
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
      
      // Remove from active users
      activeUsers.delete(socket.user.id);

      // Remove from video rooms
      videoRooms.forEach((participants, roomId) => {
        if (participants.has(socket.user.id)) {
          participants.delete(socket.user.id);
          socket.to(roomId).emit('user-left', {
            userId: socket.user.id,
            participants: Array.from(participants)
          });
        }
      });
    });
  });

  // Helper function to send notification
  const sendNotification = (userId, notification) => {
    io.to(`user:${userId}`).emit('notification', notification);
  };

  return { io, activeUsers, videoRooms, sendNotification };
};

module.exports = socketHandlers;
