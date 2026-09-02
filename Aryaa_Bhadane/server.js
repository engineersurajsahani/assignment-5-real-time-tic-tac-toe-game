/**
 * server.js — Real-Time Multiplayer Tic Tac Toe Server
 *
 * This file boots an Express + Socket.io server that:
 *  1. Serves the static frontend from public/
 *  2. Manages a 2-player Tic Tac Toe game entirely in memory
 *  3. Persists finished-game records to MongoDB via Mongoose
 *  4. Exposes a REST endpoint (GET /api/history) for game history
 *
 * The SERVER is the single source of truth for all game state —
 * clients only send intentions (login, make-move, reset-game)
 * and the server validates, updates, and broadcasts results.
 */

// ──────────────────────────────────────────────
//  1. IMPORTS & ENVIRONMENT
// ──────────────────────────────────────────────

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config(); // Load .env variables (MONGO_URI, PORT)

// ──────────────────────────────────────────────
//  2. EXPRESS + HTTP + SOCKET.IO SETUP
// ──────────────────────────────────────────────

const app = express();
const server = http.createServer(app);

// Attach Socket.io to the HTTP server with permissive CORS for local dev
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files from the public/ directory
app.use(express.static(path.join(__dirname, 'public')));

// ──────────────────────────────────────────────
//  3. MONGOOSE CONNECTION + GAME-HISTORY MODEL
// ──────────────────────────────────────────────

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tic-tac-toe';

// In-memory fallback history for environments without local MongoDB (e.g., Render cloud)
const inMemoryHistory = [];

mongoose
  .connect(MONGO_URI, {
    serverSelectionTimeoutMS: 3000 // Fast timeout if MongoDB is not running locally/cloud
  })
  .then(() => console.log('✅ Connected to MongoDB at', MONGO_URI))
  .catch((err) => console.log('⚠️ MongoDB not connected (using in-memory history mode):', err.message));

/**
 * GameHistory schema — one document per completed game.
 * Fields:
 *   playerX   – username of the X player
 *   playerO   – username of the O player
 *   winner    – "X", "O", or "Draw"
 *   totalMoves – number of moves made before the game ended
 *   playedAt  – timestamp (defaults to now)
 */
const gameHistorySchema = new mongoose.Schema({
  playerX: { type: String, required: true },
  playerO: { type: String, required: true },
  winner: { type: String, required: true }, // "X" | "O" | "Draw"
  totalMoves: { type: Number, required: true },
  playedAt: { type: Date, default: Date.now }
});

const GameHistory = mongoose.model('GameHistory', gameHistorySchema);

// ──────────────────────────────────────────────
//  4. REST ENDPOINT — GAME HISTORY
// ──────────────────────────────────────────────

/**
 * GET /api/history
 * Returns the most recent game-history records, sorted newest-first.
 * Uses MongoDB if connected; otherwise falls back to in-memory history.
 */
app.get('/api/history', async (_req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const history = await GameHistory.find().sort({ playedAt: -1 }).limit(50);
      return res.json(history);
    }
  } catch (err) {
    console.error('Error fetching game history from MongoDB:', err.message);
  }
  // Return in-memory history if DB is not connected or query fails
  const sorted = [...inMemoryHistory].sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));
  res.json(sorted.slice(0, 50));
});

// ──────────────────────────────────────────────
//  5. IN-MEMORY GAME STATE
// ──────────────────────────────────────────────

/**
 * We keep all live game state in memory (not in MongoDB).
 * MongoDB is only used to persist completed-game records.
 *
 * board      – Array of 9 cells, each null | "X" | "O"
 * players    – Map<socketId, { username, symbol }>
 * currentTurn – "X" or "O" — whose turn it is
 * gameActive – true while a game is in progress
 * moveCount  – tracks number of moves made (for totalMoves field)
 */
let board = Array(9).fill(null);
let players = {};           // socketId -> { username, symbol }
let currentTurn = 'X';      // X always goes first
let gameActive = false;
let moveCount = 0;

// ──────────────────────────────────────────────
//  6. HELPER FUNCTIONS
// ──────────────────────────────────────────────

/**
 * All eight winning lines on a 3×3 board.
 * Each sub-array holds three cell indices that form a line.
 */
const WIN_LINES = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left column
  [1, 4, 7], // middle column
  [2, 5, 8], // right column
  [0, 4, 8], // diagonal ↘
  [2, 4, 6]  // diagonal ↙
];

/**
 * checkWinner – inspects the board for a winner.
 * @returns "X" | "O" if there is a winner, or null otherwise.
 */
function checkWinner() {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]; // "X" or "O"
    }
  }
  return null;
}

/**
 * checkDraw – returns true when the board is full and no winner exists.
 */
function checkDraw() {
  return board.every((cell) => cell !== null) && !checkWinner();
}

/**
 * resetGameState – clears the board and resets all game variables.
 * Also removes all players so they must re-login for the next game.
 */
function resetGameState() {
  board = Array(9).fill(null);
  currentTurn = 'X';
  gameActive = false;
  moveCount = 0;
  players = {};
}

/**
 * getPlayerCount – returns how many players are currently logged in.
 */
function getPlayerCount() {
  return Object.keys(players).length;
}

/**
 * getPlayersArray – builds a safe array of player info for the client.
 */
function getPlayersArray() {
  return Object.values(players).map((p) => ({
    username: p.username,
    symbol: p.symbol
  }));
}

/**
 * assignSymbol – gives the first player "X" and the second "O".
 * Returns null if both slots are taken.
 */
function assignSymbol() {
  const taken = Object.values(players).map((p) => p.symbol);
  if (!taken.includes('X')) return 'X';
  if (!taken.includes('O')) return 'O';
  return null; // no slot available
}

// ──────────────────────────────────────────────
//  7. SOCKET.IO EVENT HANDLERS
// ──────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // ── user-login ──────────────────────────────
  // Client sends { username }. Server validates, assigns a symbol,
  // and either emits login-success or login-error.
  socket.on('user-login', ({ username }) => {
    // Validate: non-empty username
    if (!username || !username.trim()) {
      socket.emit('login-error', { message: 'Username cannot be empty.' });
      return;
    }

    const trimmed = username.trim();

    // Validate: no duplicate username among active players
    const duplicate = Object.values(players).some(
      (p) => p.username.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      socket.emit('login-error', { message: 'That username is already taken.' });
      return;
    }

    // Validate: at most 2 players
    if (getPlayerCount() >= 2) {
      socket.emit('login-error', {
        message: 'Game is full — only 2 players allowed. Please wait.'
      });
      return;
    }

    // Assign symbol ("X" first, then "O")
    const symbol = assignSymbol();
    if (!symbol) {
      socket.emit('login-error', { message: 'No available slot.' });
      return;
    }

    // Register the player
    players[socket.id] = { username: trimmed, symbol };

    // Confirm login to this client
    socket.emit('login-success', { username: trimmed, symbol });
    console.log(`👤 ${trimmed} logged in as ${symbol}`);

    // Broadcast updated player list to everyone
    io.emit('players-update', {
      players: getPlayersArray(),
      count: getPlayerCount()
    });

    // If we now have 2 players, start the game automatically
    if (getPlayerCount() === 2) {
      gameActive = true;
      io.emit('game-start', {
        players: getPlayersArray(),
        board,
        turn: currentTurn
      });
      console.log('🎮 Game started!');
    }
  });

  // ── make-move ───────────────────────────────
  // Client sends { index, symbol }. Server validates the move,
  // updates the board, and broadcasts the result.
  socket.on('make-move', ({ index, symbol }) => {
    // Validate: game must be in progress
    if (!gameActive) {
      socket.emit('login-error', { message: 'No active game.' });
      return;
    }

    // Validate: sender must be a registered player
    const player = players[socket.id];
    if (!player) {
      socket.emit('login-error', { message: 'You are not a registered player.' });
      return;
    }

    // Validate: sender's symbol must match
    if (player.symbol !== symbol) {
      socket.emit('login-error', { message: 'Symbol mismatch.' });
      return;
    }

    // Validate: it must be this player's turn
    if (currentTurn !== symbol) {
      socket.emit('login-error', { message: "It's not your turn." });
      return;
    }

    // Validate: index must be 0..8 and cell must be empty
    if (index < 0 || index > 8 || board[index] !== null) {
      socket.emit('login-error', { message: 'Invalid move — cell is occupied or out of range.' });
      return;
    }

    // ── Apply the move ──
    board[index] = symbol;
    moveCount++;
    currentTurn = symbol === 'X' ? 'O' : 'X'; // toggle turn

    // Broadcast the move to all clients
    io.emit('move-made', {
      index,
      symbol,
      board,
      nextTurn: currentTurn
    });

    // ── Check for game-over conditions ──
    const winner = checkWinner();
    if (winner || checkDraw()) {
      gameActive = false;

      const result = winner || 'Draw';

      // Broadcast game-over to all clients
      io.emit('game-over', {
        winner: result,
        board,
        totalMoves: moveCount
      });

      console.log(`🏆 Game over — result: ${result}`);

      // Persist the result to MongoDB
      saveGameHistory(result);

      // After a short delay, auto-reset so both players must re-login
      setTimeout(() => {
        resetGameState();
        io.emit('game-reset', { board });
        io.emit('players-update', { players: [], count: 0 });
        console.log('🔄 Game state reset — players must re-login.');
      }, 3000); // 3-second delay so clients can show the result
    }
  });

  // ── reset-game ──────────────────────────────
  // Manual / explicit reset trigger from any client.
  socket.on('reset-game', () => {
    console.log(`🔄 Manual reset requested by ${socket.id}`);
    resetGameState();
    io.emit('game-reset', { board });
    io.emit('players-update', { players: [], count: 0 });
  });

  // ── disconnect ──────────────────────────────
  // Built-in Socket.io event — fires when a client disconnects.
  socket.on('disconnect', () => {
    const player = players[socket.id];
    if (player) {
      console.log(`🔌 ${player.username} (${player.symbol}) disconnected.`);

      // Remove the disconnected player
      delete players[socket.id];

      // If a game was in progress, reset everything
      if (gameActive) {
        console.log('⚠️  Player left mid-game — resetting.');
        resetGameState();
        io.emit('game-reset', { board });
      }

      // Broadcast updated player list
      io.emit('players-update', {
        players: getPlayersArray(),
        count: getPlayerCount()
      });
    } else {
      console.log(`🔌 Socket disconnected (not a player): ${socket.id}`);
    }
  });
});

// ──────────────────────────────────────────────
//  8. DATABASE HELPER — SAVE GAME HISTORY
// ──────────────────────────────────────────────

/**
 * saveGameHistory — persists a completed game to MongoDB (and in-memory fallback).
 * Wrapped in try/catch so a DB error never crashes the server.
 */
async function saveGameHistory(result) {
  // Resolve player usernames
  const pArr = Object.values(players);
  const px = pArr.find((p) => p.symbol === 'X');
  const po = pArr.find((p) => p.symbol === 'O');

  const historyRecord = {
    playerX: px ? px.username : 'Unknown',
    playerO: po ? po.username : 'Unknown',
    winner: result, // "X", "O", or "Draw"
    totalMoves: moveCount,
    playedAt: new Date()
  };

  // Always store in inMemoryHistory for fast fallback
  inMemoryHistory.unshift(historyRecord);

  // Try saving to MongoDB if connected
  if (mongoose.connection.readyState === 1) {
    try {
      const record = new GameHistory(historyRecord);
      await record.save();
      console.log('💾 Game history saved to MongoDB.');
    } catch (err) {
      console.error('❌ Failed to save game history to MongoDB:', err.message);
    }
  }
}

// ──────────────────────────────────────────────
//  9. START THE SERVER
// ──────────────────────────────────────────────

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
