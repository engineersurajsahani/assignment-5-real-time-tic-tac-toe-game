const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const GameHistory = require('./models/GameHistory');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '../frontend')));

// REST API Endpoint: Fetch Game History (returns only real MongoDB records)
app.get('/api/history', async (req, res) => {
  try {
    const history = await GameHistory.find().sort({ timestamp: -1 }).limit(50);
    res.json(history);
  } catch (error) {
    console.error('Error fetching game history:', error.message);
    res.status(500).json({ error: 'Failed to retrieve game history' });
  }
});

// Multi-Room In-Memory Architecture
// Map key: roomCode (string e.g. "A7K9P2"), value: Room Object
const rooms = new Map();

// Helper: Generate a unique 6-character uppercase room code
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms.has(code));
  return code;
}

// Winning combinations for 3x3 grid
const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper to check for a winner
function checkWinner(currentBoard) {
  for (const combination of WINNING_COMBINATIONS) {
    const [a, b, c] = combination;
    if (
      currentBoard[a] &&
      currentBoard[a] === currentBoard[b] &&
      currentBoard[a] === currentBoard[c]
    ) {
      return { winnerSymbol: currentBoard[a], winningLine: combination };
    }
  }
  return null;
}

// Socket.io Multi-Room Engine
io.on('connection', (socket) => {
  console.log(`🔌 New socket connection: ${socket.id}`);

  // Event: create-room
  socket.on('create-room', (data) => {
    const username = data && data.username ? data.username.trim() : '';

    if (!username) {
      socket.emit('login-error', { message: 'Username is required to create a room.' });
      return;
    }

    const roomCode = generateRoomCode();
    const newPlayer = { socketId: socket.id, username, symbol: 'X' };

    const newRoom = {
      roomCode,
      players: [newPlayer],
      board: Array(9).fill(null),
      currentTurn: 'X',
      gameActive: false,
      totalMoves: 0,
      autoResetTimer: null
    };

    rooms.set(roomCode, newRoom);
    socket.join(roomCode);
    socket.roomCode = roomCode;

    console.log(`🏠 Room ${roomCode} created by ${username} (${socket.id})`);

    socket.emit('login-success', {
      username,
      symbol: 'X',
      roomCode,
      playerNum: 1
    });

    io.to(roomCode).emit('players-update', {
      players: newRoom.players.map(p => ({ username: p.username, symbol: p.symbol })),
      activeCount: 1,
      roomCode
    });
  });

  // Event: user-login (Join Room)
  socket.on('user-login', (data) => {
    const username = data && data.username ? data.username.trim() : '';
    const roomCode = data && data.roomCode ? data.roomCode.trim().toUpperCase() : '';

    if (!username) {
      socket.emit('login-error', { message: 'Username is required.' });
      return;
    }

    if (!roomCode) {
      socket.emit('login-error', { message: 'Room code is required to join.' });
      return;
    }

    const room = rooms.get(roomCode);

    if (!room) {
      socket.emit('login-error', { message: 'Room code not found. Please verify the code.' });
      return;
    }

    if (room.players.length >= 2) {
      socket.emit('login-error', { message: 'Room is full. Maximum 2 players allowed.' });
      return;
    }

    if (room.players.some(p => p.username.toLowerCase() === username.toLowerCase())) {
      socket.emit('login-error', { message: 'Username is already taken in this room.' });
      return;
    }

    const newPlayer = { socketId: socket.id, username, symbol: 'O' };
    room.players.push(newPlayer);

    socket.join(roomCode);
    socket.roomCode = roomCode;

    console.log(`👤 Player ${username} joined Room ${roomCode} as Player O`);

    socket.emit('login-success', {
      username,
      symbol: 'O',
      roomCode,
      playerNum: 2
    });

    io.to(roomCode).emit('players-update', {
      players: room.players.map(p => ({ username: p.username, symbol: p.symbol })),
      activeCount: room.players.length,
      roomCode
    });

    // Start game when 2 players have joined the room
    if (room.players.length === 2) {
      room.board = Array(9).fill(null);
      room.currentTurn = 'X';
      room.gameActive = true;
      room.totalMoves = 0;

      console.log(`🎮 Game starting in Room ${roomCode} between ${room.players[0].username} and ${room.players[1].username}`);

      io.to(roomCode).emit('game-start', {
        roomCode,
        board: room.board,
        currentTurn: room.currentTurn,
        players: room.players.map(p => ({ username: p.username, symbol: p.symbol }))
      });
    }
  });

  // Event: make-move
  socket.on('make-move', (data) => {
    const roomCode = socket.roomCode || (data && data.roomCode);
    if (!roomCode) return;

    const room = rooms.get(roomCode);
    if (!room || !room.gameActive) return;

    const { index, symbol } = data || {};

    // SERVER AUTHENTICATION & VALIDATION:
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player || player.symbol !== symbol || player.symbol !== room.currentTurn) {
      console.warn(`⚠️ Move rejected in Room ${roomCode}: Turn/Symbol mismatch.`);
      return;
    }

    if (typeof index !== 'number' || index < 0 || index > 8 || room.board[index] !== null) {
      console.warn(`⚠️ Move rejected in Room ${roomCode}: Invalid or occupied cell.`);
      return;
    }

    // Apply move
    room.board[index] = symbol;
    room.totalMoves++;

    console.log(`🎯 Move in Room ${roomCode}: ${player.username} (${symbol}) at index ${index}`);

    const winResult = checkWinner(room.board);

    if (winResult) {
      room.gameActive = false;
      const playerX = room.players.find(p => p.symbol === 'X')?.username || 'Player X';
      const playerO = room.players.find(p => p.symbol === 'O')?.username || 'Player O';
      const winnerUsername = player.username;

      io.to(roomCode).emit('move-made', {
        roomCode,
        board: room.board,
        currentTurn: room.currentTurn,
        lastMove: { index, symbol }
      });

      io.to(roomCode).emit('game-over', {
        winner: winnerUsername,
        winningLine: winResult.winningLine,
        isDraw: false,
        board: room.board
      });

      // Save match result to MongoDB with explicit totalMoves property
      GameHistory.create({
        playerX,
        playerO,
        winner: winnerUsername,
        totalMoves: room.totalMoves
      }).then(() => {
        console.log(`💾 Match from Room ${roomCode} saved to MongoDB.`);
      }).catch(err => {
        console.error('❌ Failed to save match history:', err.message);
      });

      // Auto-reset room state after 5 seconds
      room.autoResetTimer = setTimeout(() => {
        io.to(roomCode).emit('game-reset', { message: 'Game room auto-reset after match completion. Returning to landing screen.' });
        rooms.delete(roomCode);
      }, 5000);

    } else if (room.totalMoves === 9) {
      room.gameActive = false;
      const playerX = room.players.find(p => p.symbol === 'X')?.username || 'Player X';
      const playerO = room.players.find(p => p.symbol === 'O')?.username || 'Player O';

      io.to(roomCode).emit('move-made', {
        roomCode,
        board: room.board,
        currentTurn: room.currentTurn,
        lastMove: { index, symbol }
      });

      io.to(roomCode).emit('game-over', {
        winner: 'Draw',
        winningLine: null,
        isDraw: true,
        board: room.board
      });

      // Save draw match result to MongoDB with explicit totalMoves property
      GameHistory.create({
        playerX,
        playerO,
        winner: 'Draw',
        totalMoves: 9
      }).then(() => {
        console.log(`💾 Draw match from Room ${roomCode} saved to MongoDB.`);
      }).catch(err => {
        console.error('❌ Failed to save draw history:', err.message);
      });

      // Auto-reset room state after 5 seconds
      room.autoResetTimer = setTimeout(() => {
        io.to(roomCode).emit('game-reset', { message: 'Game room auto-reset after match completion. Returning to landing screen.' });
        rooms.delete(roomCode);
      }, 5000);

    } else {
      // Toggle turn
      room.currentTurn = room.currentTurn === 'X' ? 'O' : 'X';

      io.to(roomCode).emit('move-made', {
        roomCode,
        board: room.board,
        currentTurn: room.currentTurn,
        lastMove: { index, symbol }
      });
    }
  });

  // Event: reset-game
  socket.on('reset-game', () => {
    const roomCode = socket.roomCode;
    if (!roomCode) return;

    console.log(`🔄 Manual reset requested in Room ${roomCode}`);
    const room = rooms.get(roomCode);
    if (room && room.autoResetTimer) {
      clearTimeout(room.autoResetTimer);
    }
    io.to(roomCode).emit('game-reset', { message: 'Game room reset requested. Returning to landing screen.' });
    rooms.delete(roomCode);
  });

  // Event: disconnect
  socket.on('disconnect', () => {
    const roomCode = socket.roomCode;
    if (!roomCode) return;

    const room = rooms.get(roomCode);
    if (room) {
      const disconnectedPlayer = room.players.find(p => p.socketId === socket.id);
      console.log(`🔴 Player ${disconnectedPlayer?.username || socket.id} disconnected from Room ${roomCode}`);

      if (room.autoResetTimer) {
        clearTimeout(room.autoResetTimer);
      }

      io.to(roomCode).emit('game-reset', {
        message: `Opponent disconnected from Room ${roomCode}. Game room has been reset.`
      });

      rooms.delete(roomCode);
    }
  });
});

// Start HTTP & Socket Server
server.listen(PORT, () => {
  console.log(`🚀 Multi-Room Tic Tac Toe Server running on http://localhost:${PORT}`);
});
