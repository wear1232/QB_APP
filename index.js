javascript
// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// Allow CORS so your Vercel frontend can connect
const io = new Server(server, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Host creates a room
  socket.on('create_room', (data, callback) => {
    const roomId = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit code
    socket.join(roomId);
    socket.roomId = roomId; // attach to socket state
    callback({ roomId });
    console.log(`${data.hostName} created room: ${roomId}`);
  });

  // Client joins a room
  socket.on('join_room', (data, callback) => {
    const { roomId, clientName } = data;
    
    const room = io.sockets.adapter.rooms.get(roomId);
    if (room && room.size > 0) {
      socket.join(roomId);
      socket.roomId = roomId;
      callback({ success: true });
      // Notify the host
      socket.to(roomId).emit('player_joined', { clientName });
      console.log(`${clientName} joined room: ${roomId}`);
    } else {
      callback({ success: false, message: 'Room not found or empty.' });
    }
  });

  // Host sends questions to start match
  socket.on('start_match', (data) => {
    socket.to(data.roomId).emit('match_started', {
      hostName: data.hostName,
      questions: data.questions
    });
  });

  // Syncing scores and answers in real-time
  socket.on('progress_update', (data) => {
    socket.to(data.roomId).emit('opponent_progress', {
      answered: data.answered,
      score: data.score
    });
  });

  // Player finishes exam
  socket.on('match_ended', (data) => {
    socket.to(data.roomId).emit('opponent_ended');
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    if (socket.roomId) {
      socket.to(socket.roomId).emit('opponent_disconnected');
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});
```
