const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tictactoe';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let isDbConnected = false;
const inMemoryHistory = [];

const gameHistorySchema = new mongoose.Schema(
  {
    playerX: { type: String, required: true, trim: true },
    playerO: { type: String, required: true, trim: true },
    winner: { type: String, required: true },
    winnerUsername: { type: String, default: '' },
    totalMoves: { type: Number, required: true },
    boardState: { type: [String], default: [] },
    winningLine: { type: [Number], default: [] },
    playedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

const GameHistory = mongoose.models.GameHistory || mongoose.model('GameHistory', gameHistorySchema);

async function connectDatabase() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 3000
    });
    isDbConnected = true;
    console.log('MongoDB connected successfully:', MONGODB_URI);
  } catch (err) {
    isDbConnected = false;
    console.warn('MongoDB connection not available. Using local in-memory persistence fallback.');
  }
}
connectDatabase();

async function saveGameRecord(record) {
  try {
    const formattedRecord = {
      playerX: record.playerX,
      playerO: record.playerO,
      winner: record.winner,
      winnerUsername: record.winnerUsername,
      totalMoves: record.totalMoves,
      boardState: record.boardState || [],
      winningLine: record.winningLine || [],
      playedAt: new Date()
    };

    inMemoryHistory.unshift({
      _id: 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      ...formattedRecord,
      createdAt: new Date().toISOString()
    });
    if (inMemoryHistory.length > 50) inMemoryHistory.pop();

    if (isDbConnected) {
      const newDoc = new GameHistory(formattedRecord);
      await newDoc.save();
    }
  } catch (error) {
    console.error('Error saving game record:', error.message);
  }
}

app.get('/api/history', async (req, res) => {
  try {
    if (isDbConnected) {
      const records = await GameHistory.find().sort({ createdAt: -1 }).limit(20);
      return res.json({ success: true, source: 'mongodb', data: records });
    }
    return res.json({ success: true, source: 'memory', data: inMemoryHistory.slice(0, 20) });
  } catch (err) {
    return res.json({ success: true, source: 'memory-fallback', data: inMemoryHistory.slice(0, 20) });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    database: isDbConnected ? 'connected' : 'in-memory-fallback',
    activePlayers: players.length,
    gameInProgress: gameState.gameStarted && !gameState.isGameOver
  });
});

const WINNING_COMBINATIONS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

let players = [];
let gameState = {
  board: Array(9).fill(null),
  currentTurn: 'X',
  moves: 0,
  isGameOver: false,
  winner: null,
  winningLine: null,
  gameStarted: false
};

function checkWinner(board) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winningLine: combo };
    }
  }
  return null;
}

function resetGameState() {
  gameState.board = Array(9).fill(null);
  gameState.currentTurn = 'X';
  gameState.moves = 0;
  gameState.isGameOver = false;
  gameState.winner = null;
  gameState.winningLine = null;
  gameState.gameStarted = players.length === 2;
}

io.on('connection', (socket) => {
  socket.emit('players-update', {
    players: players.map(p => ({ username: p.username, symbol: p.symbol, id: p.id })),
    count: players.length,
    maxPlayers: 2
  });

  socket.on('user-login', (data) => {
    const username = (typeof data === 'object' && data !== null ? data.username : data || '').toString().trim();

    if (!username || username.length < 2 || username.length > 20) {
      socket.emit('login-error', { message: 'Username must be between 2 and 20 characters.' });
      return;
    }

    if (!/^[a-zA-Z0-9 _-]+$/.test(username)) {
      socket.emit('login-error', { message: 'Username can only contain letters, numbers, spaces, underscores, or hyphens.' });
      return;
    }

    const existingPlayer = players.find(p => p.id === socket.id);
    if (existingPlayer) {
      socket.emit('login-error', { message: 'You are already logged in.' });
      return;
    }

    if (players.some(p => p.username.toLowerCase() === username.toLowerCase())) {
      socket.emit('login-error', { message: `Username "${username}" is already taken by another player.` });
      return;
    }

    if (players.length >= 2) {
      socket.emit('login-error', { message: 'Game room is full! Maximum 2 players allowed.' });
      return;
    }

    const symbol = players.length === 0 ? 'X' : 'O';
    const newPlayer = {
      id: socket.id,
      username,
      symbol,
      joinedAt: new Date()
    };

    players.push(newPlayer);

    socket.emit('login-success', {
      username: newPlayer.username,
      symbol: newPlayer.symbol,
      playerNumber: players.length,
      id: newPlayer.id
    });

    io.emit('players-update', {
      players: players.map(p => ({ username: p.username, symbol: p.symbol, id: p.id })),
      count: players.length,
      maxPlayers: 2
    });

    if (players.length === 2) {
      resetGameState();
      const playerX = players.find(p => p.symbol === 'X');
      const playerO = players.find(p => p.symbol === 'O');

      io.emit('game-start', {
        board: gameState.board,
        currentTurn: gameState.currentTurn,
        players: {
          X: { username: playerX.username, id: playerX.id },
          O: { username: playerO.username, id: playerO.id }
        },
        message: `Game started! ${playerX.username} (X) goes first.`
      });
    }
  });

  socket.on('make-move', (data) => {
    const { index, symbol } = data || {};

    const player = players.find(p => p.id === socket.id);
    if (!player) {
      socket.emit('login-error', { message: 'You must be logged in to make a move.' });
      return;
    }

    if (players.length < 2) {
      return;
    }

    if (gameState.isGameOver) {
      return;
    }

    if (player.symbol !== gameState.currentTurn || symbol !== gameState.currentTurn) {
      socket.emit('move-error', { message: "It's not your turn!" });
      return;
    }

    if (typeof index !== 'number' || index < 0 || index > 8) {
      socket.emit('move-error', { message: 'Invalid move position.' });
      return;
    }

    if (gameState.board[index] !== null) {
      socket.emit('move-error', { message: 'Cell is already occupied.' });
      return;
    }

    gameState.board[index] = player.symbol;
    gameState.moves++;

    const winResult = checkWinner(gameState.board);

    if (winResult) {
      gameState.isGameOver = true;
      gameState.winner = winResult.winner;
      gameState.winningLine = winResult.winningLine;

      const playerX = players.find(p => p.symbol === 'X');
      const playerO = players.find(p => p.symbol === 'O');
      const winnerPlayer = players.find(p => p.symbol === winResult.winner);

      io.emit('move-made', {
        index,
        symbol: player.symbol,
        board: gameState.board,
        nextTurn: null,
        totalMoves: gameState.moves
      });

      io.emit('game-over', {
        winner: winResult.winner,
        winnerUsername: winnerPlayer ? winnerPlayer.username : winResult.winner,
        winningLine: winResult.winningLine,
        isDraw: false,
        totalMoves: gameState.moves,
        board: gameState.board
      });

      if (playerX && playerO) {
        saveGameRecord({
          playerX: playerX.username,
          playerO: playerO.username,
          winner: winResult.winner,
          winnerUsername: winnerPlayer ? winnerPlayer.username : winResult.winner,
          totalMoves: gameState.moves,
          boardState: gameState.board,
          winningLine: winResult.winningLine
        });
      }

      return;
    }

    if (gameState.moves >= 9 || !gameState.board.includes(null)) {
      gameState.isGameOver = true;
      gameState.winner = 'Draw';
      gameState.winningLine = null;

      const playerX = players.find(p => p.symbol === 'X');
      const playerO = players.find(p => p.symbol === 'O');

      io.emit('move-made', {
        index,
        symbol: player.symbol,
        board: gameState.board,
        nextTurn: null,
        totalMoves: gameState.moves
      });

      io.emit('game-over', {
        winner: 'Draw',
        winnerUsername: 'Draw',
        winningLine: null,
        isDraw: true,
        totalMoves: gameState.moves,
        board: gameState.board
      });

      if (playerX && playerO) {
        saveGameRecord({
          playerX: playerX.username,
          playerO: playerO.username,
          winner: 'Draw',
          winnerUsername: 'Draw',
          totalMoves: gameState.moves,
          boardState: gameState.board,
          winningLine: []
        });
      }

      return;
    }

    gameState.currentTurn = gameState.currentTurn === 'X' ? 'O' : 'X';

    io.emit('move-made', {
      index,
      symbol: player.symbol,
      board: gameState.board,
      nextTurn: gameState.currentTurn,
      totalMoves: gameState.moves
    });
  });

  socket.on('reset-game', () => {
    const player = players.find(p => p.id === socket.id);
    if (!player) return;

    resetGameState();

    const playerX = players.find(p => p.symbol === 'X');
    const playerO = players.find(p => p.symbol === 'O');

    io.emit('game-reset', {
      board: gameState.board,
      currentTurn: gameState.currentTurn,
      players: {
        X: playerX ? { username: playerX.username, id: playerX.id } : null,
        O: playerO ? { username: playerO.username, id: playerO.id } : null
      },
      resetBy: player.username
    });
  });

  socket.on('disconnect', () => {
    const disconnectedPlayerIndex = players.findIndex(p => p.id === socket.id);

    if (disconnectedPlayerIndex !== -1) {
      const disconnectedPlayer = players[disconnectedPlayerIndex];
      players.splice(disconnectedPlayerIndex, 1);

      resetGameState();
      gameState.gameStarted = false;

      io.emit('players-update', {
        players: players.map(p => ({ username: p.username, symbol: p.symbol, id: p.id })),
        count: players.length,
        maxPlayers: 2
      });

      io.emit('player-disconnected', {
        username: disconnectedPlayer.username,
        symbol: disconnectedPlayer.symbol,
        message: `${disconnectedPlayer.username} left the game. Waiting for a new challenger...`
      });
    }
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: Port ${PORT} is already in use by another process.`);
    console.error(`👉 To fix: Run "npx kill-port ${PORT}" or set a different PORT in .env\n`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`===========================================`);
  console.log(`🚀 Tic Tac Toe Server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.io initialized`);
  console.log(`===========================================`);
});
