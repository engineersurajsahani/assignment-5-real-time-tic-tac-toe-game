require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const GameHistory = require('./models/GameHistory');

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

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection Setup with Graceful Error Handling & Fallback
let isDbConnected = false;
const inMemoryHistory = [];

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('⚡ Connected successfully to MongoDB');
  isDbConnected = true;
})
.catch((err) => {
  console.error('⚠️ MongoDB connection warning:', err.message);
  console.log('ℹ️ Server will continue operating using in-memory history fallback.');
});

// API Endpoint to fetch completed game history
app.get('/api/history', async (req, res) => {
  try {
    if (isDbConnected) {
      const history = await GameHistory.find().sort({ playedAt: -1 }).limit(20);
      return res.json(history);
    }
    // Fallback if DB is unavailable
    return res.json(inMemoryHistory.slice(0, 20));
  } catch (error) {
    console.error('Error fetching game history:', error);
    return res.json(inMemoryHistory.slice(0, 20));
  }
});

// -------------------------------------------------------------
// GAME STATE MANAGEMENT ON SERVER
// -------------------------------------------------------------
let activePlayers = []; // [{ socketId, username, symbol }]
let board = ["", "", "", "", "", "", "", "", ""];
let currentTurn = "X";
let gameStarted = false;
let gameOver = false;
let totalMoves = 0;
let autoResetTimer = null;
let hasSavedCurrentGame = false;

// Winning Combinations
const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper: Check Winner
function checkWinner(currentBoard) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (
      currentBoard[a] &&
      currentBoard[a] === currentBoard[b] &&
      currentBoard[a] === currentBoard[c]
    ) {
      return { winnerSymbol: currentBoard[a], combo };
    }
  }

  const isDraw = currentBoard.every(cell => cell !== "");
  if (isDraw) {
    return { winnerSymbol: "Draw", combo: null };
  }

  return null; // Game continues
}

// Helper: Reset Game State
function resetGameState() {
  if (autoResetTimer) {
    clearTimeout(autoResetTimer);
    autoResetTimer = null;
  }
  board = ["", "", "", "", "", "", "", "", ""];
  currentTurn = "X";
  gameStarted = false;
  gameOver = false;
  totalMoves = 0;
  hasSavedCurrentGame = false;
  activePlayers = [];
}

// Socket.io Event Handling
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Send initial players state to newly connected socket
  socket.emit('players-update', {
    players: activePlayers.map(p => ({ username: p.username, symbol: p.symbol })),
    count: activePlayers.length
  });

  // 1. EVENT: user-login
  socket.on('user-login', (data) => {
    try {
      const rawUsername = data && data.username ? data.username : '';
      const username = rawUsername.trim();

      // Validation Rules
      if (!username) {
        return socket.emit('login-error', 'Username cannot be empty.');
      }
      if (username.length < 2) {
        return socket.emit('login-error', 'Username must be at least 2 characters.');
      }
      if (username.length > 20) {
        return socket.emit('login-error', 'Username must not exceed 20 characters.');
      }
      if (activePlayers.length >= 2) {
        return socket.emit('login-error', 'Game is full. Please wait for the next game.');
      }
      
      const isDuplicate = activePlayers.some(
        p => p.username.toLowerCase() === username.toLowerCase()
      );
      if (isDuplicate) {
        return socket.emit('login-error', 'Username is already taken by an active player.');
      }

      // Player Symbol Assignment (1st player = X, 2nd player = O)
      const symbol = activePlayers.length === 0 ? 'X' : 'O';
      const player = { socketId: socket.id, username, symbol };
      activePlayers.push(player);

      console.log(`👤 Player joined: ${username} (${symbol})`);

      socket.emit('login-success', { username, symbol });

      // Broadcast active players update
      io.emit('players-update', {
        players: activePlayers.map(p => ({ username: p.username, symbol: p.symbol })),
        count: activePlayers.length
      });

      // If 2 players are ready, start the game!
      if (activePlayers.length === 2) {
        gameStarted = true;
        gameOver = false;
        board = ["", "", "", "", "", "", "", "", ""];
        currentTurn = "X";
        totalMoves = 0;
        hasSavedCurrentGame = false;

        io.emit('game-start', {
          players: activePlayers.map(p => ({ username: p.username, symbol: p.symbol })),
          board,
          currentTurn
        });
      }
    } catch (err) {
      console.error('Error during user-login:', err);
      socket.emit('login-error', 'An internal error occurred. Please try again.');
    }
  });

  // 2. EVENT: make-move
  socket.on('make-move', (data) => {
    try {
      const { index, symbol } = data || {};

      // Find player by socketId
      const player = activePlayers.find(p => p.socketId === socket.id);

      // Server Validations
      if (!player) {
        return socket.emit('login-error', 'You must log in to play.');
      }
      if (!gameStarted) {
        return; // Game has not started yet
      }
      if (gameOver) {
        return; // Game already finished
      }
      if (player.symbol !== currentTurn) {
        return; // Not player's turn
      }
      if (symbol !== player.symbol) {
        return; // Symbol mismatch
      }
      if (typeof index !== 'number' || index < 0 || index > 8) {
        return; // Invalid cell index
      }
      if (board[index] !== "") {
        return; // Cell already occupied
      }

      // Execute Move
      board[index] = symbol;
      totalMoves++;

      const winResult = checkWinner(board);

      if (winResult) {
        // Game Over condition reached!
        gameOver = true;
        gameStarted = false;

        const playerX = activePlayers.find(p => p.symbol === 'X')?.username || 'Player X';
        const playerO = activePlayers.find(p => p.symbol === 'O')?.username || 'Player O';

        let winnerName = "Draw";
        let resultType = "Draw";

        if (winResult.winnerSymbol === 'X') {
          winnerName = playerX;
          resultType = 'X';
        } else if (winResult.winnerSymbol === 'O') {
          winnerName = playerO;
          resultType = 'O';
        }

        // Save to Database (and memory fallback) safely
        if (!hasSavedCurrentGame) {
          hasSavedCurrentGame = true;
          const gameRecord = {
            playerX,
            playerO,
            winner: winnerName,
            result: resultType,
            totalMoves,
            playedAt: new Date()
          };

          inMemoryHistory.unshift(gameRecord);

          if (isDbConnected) {
            GameHistory.create(gameRecord).catch(err => {
              console.error('Failed to save game history to MongoDB:', err.message);
            });
          }
        }

        // Broadcast game-over to clients
        io.emit('game-over', {
          winner: winnerName,
          result: resultType,
          board,
          winningLine: winResult.combo,
          totalMoves
        });

        // Set Auto Reset Timer (8 seconds)
        if (autoResetTimer) clearTimeout(autoResetTimer);
        autoResetTimer = setTimeout(() => {
          console.log('⏰ Auto resetting game after 8 seconds');
          resetGameState();
          io.emit('game-reset', { message: 'Game has auto-reset. Please log in for the next game.' });
          io.emit('players-update', { players: [], count: 0 });
        }, 8000);

      } else {
        // Switch Turn
        currentTurn = currentTurn === "X" ? "O" : "X";

        io.emit('move-made', {
          board,
          currentTurn,
          lastMove: { index, symbol }
        });
      }
    } catch (err) {
      console.error('Error during make-move:', err);
    }
  });

  // 3. EVENT: reset-game
  socket.on('reset-game', () => {
    const isPlayer = activePlayers.some(p => p.socketId === socket.id);
    if (isPlayer || gameOver) {
      console.log(`🔄 Manual reset requested by socket ${socket.id}`);
      resetGameState();
      io.emit('game-reset', { message: 'Game was reset. Please log in for the next game.' });
      io.emit('players-update', { players: [], count: 0 });
    }
  });

  // 4. EVENT: disconnect
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
    const playerIndex = activePlayers.findIndex(p => p.socketId === socket.id);

    if (playerIndex !== -1) {
      const disconnectedPlayer = activePlayers[playerIndex];
      console.log(`👋 Player disconnected: ${disconnectedPlayer.username}`);

      resetGameState();

      io.emit('game-reset', {
        message: `Player ${disconnectedPlayer.username} disconnected. Game has been reset.`
      });
      io.emit('players-update', { players: [], count: 0 });
    }
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`🚀 Tic Tac Toe server running at http://localhost:${PORT}`);
});
