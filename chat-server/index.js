const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Arena-X Chat Server is running!\n');
});

const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for flexibility, or configure from env
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
  
  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }

  // Remove Bearer prefix if present
  const tokenString = token.startsWith('Bearer ') ? token.slice(7) : token;

  try {
    const decoded = jwt.verify(tokenString, JWT_SECRET);
    socket.user = decoded; // Contains user id e.g. decoded.id or decoded._id
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.user.id || socket.user._id;
  console.log(`🔌 User connected: ${userId} (Socket: ${socket.id})`);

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
    console.log(`💬 DM from ${userId} to ${recipientId}:`, message.content || message);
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
    console.log(`🔌 User disconnected: ${userId}`);
  });
});

server.listen(PORT, () => {
  console.log(`🚀 Socket.io Chat Server listening on port ${PORT}`);
});
