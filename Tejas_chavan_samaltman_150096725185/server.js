// server.js - Main server file
// Real-Time Multiplayer Tic Tac Toe
// Stack: Node.js + Express + Socket.io + Supabase

require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const { createClient } = require('@supabase/supabase-js');

// ---------------------------------------------------------------------------
// App / Server / Socket.io setup
// ---------------------------------------------------------------------------
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' } // allow any origin for local/dev use
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Supabase setup
// ---------------------------------------------------------------------------
// Table used for storing game history. Create it in Supabase with:
//
// create table game_history (
//   id uuid primary key default gen_random_uuid(),
//   player_x text not null,
//   player_o text not null,
//   winner text,               -- 'X' | 'O' | 'Draw'
//   total_moves int not null,
//   played_at timestamptz default now()
// );
//
let supabase = null;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
  console.log('✅ Supabase client initialized');
} else {
  console.warn('⚠️  Supabase credentials not found. Game history will NOT be saved.');
  console.warn('   Add SUPABASE_URL and SUPABASE_KEY to your .env file.');
}

// ---------------------------------------------------------------------------
// In-memory game state
// ---------------------------------------------------------------------------
// Only one game "room" is managed here (2-player limit as required by the
// assignment). For a multi-room version this state would be keyed by room id.
let players = {};          // socket.id -> { username, symbol }
let board = Array(9).fill(null);
let currentTurn = 'X';
let gameActive = false;
let moveCount = 0;

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6]             // diagonals
];

// Check the board for a winner. Returns 'X', 'O', 'Draw', or null.
function checkWinner(b) {
  for (const [a, bIdx, c] of WINNING_COMBINATIONS) {
    if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) {
      return b[a];
    }
  }
  if (b.every(cell => cell !== null)) {
    return 'Draw';
  }
  return null;
}

// Reset the board/game state, but keep already-logged-in players.
function resetGame() {
  board = Array(9).fill(null);
  currentTurn = 'X';
  gameActive = Object.keys(players).length === 2;
  moveCount = 0;
}

// Build the public player list broadcast to clients.
function getPlayersList() {
  return Object.values(players).map(p => ({
    username: p.username,
    symbol: p.symbol
  }));
}

// Persist a finished game to Supabase.
async function saveGameHistory({ playerX, playerO, winner, totalMoves }) {
  if (!supabase) return; // Skip silently if DB isn't configured

  try {
    const { error } = await supabase.from('game_history').insert([
      {
        player_x: playerX,
        player_o: playerO,
        winner,
        total_moves: totalMoves
      }
    ]);
    if (error) {
      console.error('❌ Failed to save game history:', error.message);
    } else {
      console.log('💾 Game history saved to Supabase');
    }
  } catch (err) {
    console.error('❌ Supabase insert error:', err.message);
  }
}

// Fetch recent game history (used by the frontend "History" panel).
app.get('/api/history', async (req, res) => {
  if (!supabase) {
    return res.json({ enabled: false, history: [] });
  }
  try {
    const { data, error } = await supabase
      .from('game_history')
      .select('*')
      .order('played_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    res.json({ enabled: true, history: data });
  } catch (err) {
    res.status(500).json({ enabled: true, history: [], error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Socket.io event handling
// ---------------------------------------------------------------------------
io.on('connection', (socket) => {
  console.log(`🔌 New connection: ${socket.id}`);

  // --- user-login ---------------------------------------------------------
  socket.on('user-login', (username) => {
    username = (username || '').trim();

    // Validate username
    if (!username) {
      socket.emit('login-error', 'Username cannot be empty.');
      return;
    }
    if (username.length > 20) {
      socket.emit('login-error', 'Username must be 20 characters or fewer.');
      return;
    }
    const usernameTaken = Object.values(players).some(
      p => p.username.toLowerCase() === username.toLowerCase()
    );
    if (usernameTaken) {
      socket.emit('login-error', 'That username is already taken.');
      return;
    }

    // Enforce 2-player limit
    const playerCount = Object.keys(players).length;
    if (playerCount >= 2) {
      socket.emit('login-error', 'Game is full. Only 2 players allowed.');
      return;
    }

    // Assign symbol: first player gets X, second gets O
    const symbol = playerCount === 0 ? 'X' : 'O';
    players[socket.id] = { username, symbol };

    socket.emit('login-success', { username, symbol });
    io.emit('players-update', getPlayersList());

    console.log(`👤 ${username} logged in as ${symbol}`);

    // Start the game once 2 players have joined
    if (Object.keys(players).length === 2) {
      gameActive = true;
      board = Array(9).fill(null);
      currentTurn = 'X';
      moveCount = 0;
      io.emit('game-start', {
        board,
        currentTurn,
        players: getPlayersList()
      });
      console.log('🎮 Game started!');
    }
  });

  // --- make-move ------------------------------------------------------------
  socket.on('make-move', ({ index, symbol }) => {
    const player = players[socket.id];

    if (!player) {
      socket.emit('login-error', 'You are not logged in.');
      return;
    }
    if (!gameActive) {
      socket.emit('move-error', 'Game is not active yet. Waiting for another player.');
      return;
    }
    if (player.symbol !== symbol || symbol !== currentTurn) {
      socket.emit('move-error', "It's not your turn.");
      return;
    }
    if (index < 0 || index > 8 || board[index] !== null) {
      socket.emit('move-error', 'Invalid move.');
      return;
    }

    // Apply the move
    board[index] = symbol;
    moveCount++;

    io.emit('move-made', { index, symbol, board });

    // Check for a winner or draw
    const result = checkWinner(board);
    if (result) {
      gameActive = false;

      const playerX = Object.values(players).find(p => p.symbol === 'X');
      const playerO = Object.values(players).find(p => p.symbol === 'O');

      io.emit('game-over', {
        result,               // 'X' | 'O' | 'Draw'
        board,
        totalMoves: moveCount
      });

      saveGameHistory({
        playerX: playerX ? playerX.username : 'Unknown',
        playerO: playerO ? playerO.username : 'Unknown',
        winner: result,
        totalMoves: moveCount
      });

      console.log(`🏁 Game over: ${result}`);
      return;
    }

    // Switch turns
    currentTurn = currentTurn === 'X' ? 'O' : 'X';
    io.emit('turn-update', { currentTurn });
  });

  // --- reset-game -----------------------------------------------------------
  socket.on('reset-game', () => {
    // Per the assignment spec, after game over the game auto-resets and
    // users must log in again — so a full reset also clears players.
    players = {};
    resetGame();
    io.emit('game-reset');
    io.emit('players-update', getPlayersList());
    console.log('🔄 Game reset. Players must log in again.');
  });

  // --- disconnect -------------------------------------------------------
  socket.on('disconnect', () => {
    const player = players[socket.id];
    if (player) {
      console.log(`❌ ${player.username} disconnected`);
      delete players[socket.id];

      // If a game was in progress or lobby had players, reset game state
      players = {};
      resetGame();

      io.emit('players-update', getPlayersList());
      io.emit('opponent-disconnected', {
        message: `${player.username} has disconnected. The game has been reset.`
      });
    } else {
      console.log(`🔌 Connection closed: ${socket.id}`);
    }
  });
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
