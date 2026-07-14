const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let ioInstance = null;

function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: '*', // Allow all origins for compatibility, match express server cors policy
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  ioInstance = io;

  // Authentication middleware
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
    
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    // Remove Bearer prefix if present
    const tokenString = token.startsWith('Bearer ') ? token.slice(7) : token;

    try {
      const JWT_SECRET = process.env.JWT_SECRET;
      if (!JWT_SECRET) {
        return next(new Error('Server configuration error: JWT_SECRET missing'));
      }
      const decoded = jwt.verify(tokenString, JWT_SECRET);
      
      const User = require('../models/User');
      const user = await User.findById(decoded.id || decoded.userId);
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }
      if (!user.isEmailVerified || !user.isPhoneVerified) {
        return next(new Error('Authentication error: Please verify both your email and phone number in your profile to access chat.'));
      }

      socket.user = user;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id || socket.user._id;
    console.log(`🔌 User connected to WebSocket: ${userId} (Socket: ${socket.id})`);

    // Join personal room for private messages
    socket.join(`user_${userId}`);

    // Join group rooms
    socket.on('join_group', (groupId) => {
      socket.join(`group_${groupId}`);
      console.log(`👥 Socket ${socket.id} joined group_${groupId}`);
    });

    // Leave group rooms
    socket.on('leave_group', (groupId) => {
      socket.leave(`group_${groupId}`);
      console.log(`👥 Socket ${socket.id} left group_${groupId}`);
    });

    // Handle private message sending (DMs)
    socket.on('send_dm', ({ recipientId, message }) => {
      console.log(`💬 DM from ${userId} to ${recipientId}`);
      socket.to(`user_${recipientId}`).emit('receive_dm', {
        senderId: userId,
        message
      });
    });

    // Handle group message sending
    socket.on('send_group_message', ({ groupId, message }) => {
      console.log(`💬 Group message from ${userId} to group_${groupId}`);
      socket.to(`group_${groupId}`).emit('receive_group_message', {
        groupId,
        senderId: userId,
        message
      });
    });

    // Handle typing indicator
    socket.on('typing', ({ targetId, isGroup, isTyping }) => {
      if (isGroup) {
        socket.to(`group_${targetId}`).emit('typing_update', {
          senderId: userId,
          isGroup: true,
          isTyping
        });
      } else {
        socket.to(`user_${targetId}`).emit('typing_update', {
          senderId: userId,
          isGroup: false,
          isTyping
        });
      }
    });

    // Voice/video call events
    socket.on('call_user', ({ recipientId, type, offer }) => {
      socket.to(`user_${recipientId}`).emit('call_incoming', {
        callerId: userId,
        type,
        offer
      });
    });

    socket.on('answer_call', ({ callerId, answer }) => {
      socket.to(`user_${callerId}`).emit('call_answered', {
        answer
      });
    });

    socket.on('reject_call', ({ callerId }) => {
      socket.to(`user_${callerId}`).emit('call_rejected', {
        userId
      });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected from WebSocket: ${userId}`);
    });
  });

  return io;
}

function getIo() {
  return ioInstance;
}

module.exports = {
  initSocket,
  getIo
};
