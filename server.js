// ============================================
// server.js - Main Server File
// Real-Time Multiplayer Tic Tac Toe Game
// ============================================

// ---------- Load Environment Variables ----------
// dotenv reads the .env file and puts variables into process.env
const dotenv = require('dotenv');
dotenv.config();

// ---------- Import Required Packages ----------
const express = require('express');       // Web framework for serving files
const http = require('http');             // Node.js built-in HTTP module
const { Server } = require('socket.io'); // Socket.io for real-time communication
const cors = require('cors');             // Allow cross-origin requests
const { createClient } = require('@supabase/supabase-js'); // Supabase database client

// ---------- Initialize Express App ----------
const app = express();
app.use(cors()); // Enable CORS for all routes

// Serve static files from the "public" folder (index.html, style.css, script.js)
app.use(express.static('public'));

// ---------- Create HTTP Server and Attach Socket.io ----------
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow connections from any origin (fine for development)
  }
});

// ---------- Initialize Supabase Client ----------
// Supabase credentials come from .env file - NEVER expose these in frontend code
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// ---------- Game State Variables ----------
// These variables store the entire game state on the server
// The server is the "single source of truth" - clients cannot cheat

let players = {};       // Object to store connected players: { socketId: { username, symbol } }
let board = ['', '', '', '', '', '', '', '', '']; // 3x3 board represented as array of 9 cells
let currentTurn = 'X';  // X always goes first
let gameStarted = false; // True when 2 players have joined
let gameOver = false;    // True when someone wins or it's a draw
let totalMoves = 0;      // Count of moves made in current game

// ---------- All 8 Winning Combinations ----------
// Each sub-array contains 3 board indices that form a winning line
const winningCombinations = [
  [0, 1, 2], // Top row
  [3, 4, 5], // Middle row
  [6, 7, 8], // Bottom row
  [0, 3, 6], // Left column
  [1, 4, 7], // Middle column
  [2, 5, 8], // Right column
  [0, 4, 8], // Diagonal top-left to bottom-right
  [2, 4, 6], // Diagonal top-right to bottom-left
];

// ============================================
// Helper Functions
// ============================================

/**
 * Get the number of currently connected players
 * @returns {number} Number of players (0, 1, or 2)
 */
function getPlayerCount() {
  return Object.keys(players).length;
}

/**
 * Get an array of player info for sending to clients
 * @returns {Array} Array of { username, symbol } objects
 */
function getPlayersArray() {
  return Object.values(players);
}

/**
 * Check if a username is already taken by another player
 * @param {string} username - The username to check
 * @returns {boolean} True if username is already in use
 */
function isUsernameTaken(username) {
  const playerList = Object.values(players);
  for (let i = 0; i < playerList.length; i++) {
    if (playerList[i].username === username) {
      return true;
    }
  }
  return false;
}

/**
 * Check the board for a winner
 * @returns {string|null} 'X', 'O', or null if no winner yet
 */
function checkWinner() {
  for (let i = 0; i < winningCombinations.length; i++) {
    const [a, b, c] = winningCombinations[i];
    // If all three cells match and are not empty, we have a winner
    if (board[a] !== '' && board[a] === board[b] && board[a] === board[c]) {
      return board[a]; // Return 'X' or 'O'
    }
  }
  return null; // No winner found
}

/**
 * Check if the board is completely full (draw condition)
 * @returns {boolean} True if all cells are filled
 */
function isBoardFull() {
  for (let i = 0; i < board.length; i++) {
    if (board[i] === '') {
      return false; // Found an empty cell, board is not full
    }
  }
  return true; // All cells are filled
}

/**
 * Reset the entire game state back to defaults
 * This is called when a game ends and players want to play again,
 * or when a player disconnects
 */
function resetGameState() {
  board = ['', '', '', '', '', '', '', '', ''];
  currentTurn = 'X';
  gameStarted = false;
  gameOver = false;
  totalMoves = 0;
}

/**
 * Save game result to Supabase database
 * @param {string} playerX - Username of player X
 * @param {string} playerO - Username of player O
 * @param {string} winner - Username of winner or "Draw"
 */
async function saveGameToDatabase(playerX, playerO, winner) {
  try {
    // Get current date and time in a readable format
    const now = new Date();

    // Format date as DD/MM/YYYY
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = now.getFullYear();
    const dateStr = day + '/' + month + '/' + year;

    // Format time as HH:MM:SS AM/PM
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 becomes 12
    const timeStr = String(hours).padStart(2, '0') + ':' + minutes + ':' + seconds + ' ' + ampm;

    // Insert the game record into the game_history table
    const { data, error } = await supabase
      .from('game_history')
      .insert([
        {
          player_x: playerX,
          player_o: playerO,
          winner: winner,
          date: dateStr,
          time: timeStr,
          total_moves: totalMoves
        }
      ]);

    if (error) {
      console.error('Error saving game to Supabase:', error.message);
    } else {
      console.log('Game saved to database successfully');
    }
  } catch (err) {
    console.error('Unexpected error saving game:', err.message);
  }
}

/**
 * Fetch the latest 20 game history records from Supabase
 * @returns {Array} Array of game history records
 */
async function getGameHistory() {
  try {
    const { data, error } = await supabase
      .from('game_history')
      .select('*')
      .order('id', { ascending: false }) // Newest games first
      .limit(20); // Only get the latest 20 games

    if (error) {
      console.error('Error fetching game history:', error.message);
      return [];
    }

    return data;
  } catch (err) {
    console.error('Unexpected error fetching history:', err.message);
    return [];
  }
}

// ============================================
// Socket.io Connection Handler
// ============================================

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // ------------------------------------------
  // EVENT: user-login
  // Client sends this when a user enters their username
  // ------------------------------------------
  socket.on('user-login', (username) => {
    // Validate: username must not be empty
    if (!username || username.trim() === '') {
      socket.emit('login-error', { message: 'Username cannot be empty.' });
      return;
    }

    // Clean up the username (remove extra spaces)
    username = username.trim();

    // Validate: check if the game already has 2 players
    if (getPlayerCount() >= 2) {
      socket.emit('login-error', { message: 'Game is full. Only 2 players are allowed.' });
      return;
    }

    // Validate: check if the username is already taken
    if (isUsernameTaken(username)) {
      socket.emit('login-error', { message: 'Username is already taken. Please choose a different one.' });
      return;
    }

    // Assign symbol: first player gets X, second gets O
    const symbol = getPlayerCount() === 0 ? 'X' : 'O';

    // Store the player in our players object
    players[socket.id] = {
      username: username,
      symbol: symbol
    };

    console.log(username + ' joined as ' + symbol);

    // Send login success to this player
    socket.emit('login-success', {
      username: username,
      symbol: symbol
    });

    // Broadcast updated player list to ALL connected clients
    io.emit('players-update', {
      players: getPlayersArray(),
      count: getPlayerCount()
    });

    // If we now have 2 players, start the game!
    if (getPlayerCount() === 2) {
      // Reset game state for a fresh game
      resetGameState();
      gameStarted = true;

      console.log('Game started!');

      // Tell all clients the game has started
      io.emit('game-start', {
        board: board,
        currentTurn: currentTurn,
        players: getPlayersArray()
      });
    }
  });

  // ------------------------------------------
  // EVENT: make-move
  // Client sends this when a player clicks a board cell
  // ------------------------------------------
  socket.on('make-move', (index) => {
    // Validate: check if the player is actually logged in
    if (!players[socket.id]) {
      socket.emit('login-error', { message: 'You are not logged in.' });
      return;
    }

    // Validate: game must have started
    if (!gameStarted) {
      return; // Silently ignore - game hasn't started yet
    }

    // Validate: game must not be over
    if (gameOver) {
      return; // Silently ignore - game is already finished
    }

    // Validate: it must be this player's turn
    const player = players[socket.id];
    if (player.symbol !== currentTurn) {
      return; // Not this player's turn - ignore
    }

    // Validate: index must be a valid number between 0 and 8
    if (typeof index !== 'number' || index < 0 || index > 8) {
      return; // Invalid index - ignore
    }

    // Validate: the cell must be empty
    if (board[index] !== '') {
      return; // Cell is already occupied - ignore
    }

    // ---- Move is valid! Update the game state ----

    // Place the symbol on the board
    board[index] = player.symbol;
    totalMoves++;

    // Switch the turn to the other player
    currentTurn = currentTurn === 'X' ? 'O' : 'X';

    // Broadcast the move to all clients
    io.emit('move-made', {
      index: index,
      symbol: player.symbol,
      board: board,
      currentTurn: currentTurn
    });

    // Check if someone won
    const winner = checkWinner();
    if (winner) {
      gameOver = true;

      // Find the winner's username
      const playerList = Object.values(players);
      let winnerName = '';
      for (let i = 0; i < playerList.length; i++) {
        if (playerList[i].symbol === winner) {
          winnerName = playerList[i].username;
          break;
        }
      }

      // Find player names for database
      let playerXName = '';
      let playerOName = '';
      for (let i = 0; i < playerList.length; i++) {
        if (playerList[i].symbol === 'X') playerXName = playerList[i].username;
        if (playerList[i].symbol === 'O') playerOName = playerList[i].username;
      }

      // Broadcast game over event
      io.emit('game-over', {
        winner: winner,
        winnerName: winnerName,
        board: board,
        totalMoves: totalMoves
      });

      // Save the result to database
      saveGameToDatabase(playerXName, playerOName, winnerName);

      console.log('Game Over! Winner: ' + winnerName);
      return;
    }

    // Check if it's a draw (board full but no winner)
    if (isBoardFull()) {
      gameOver = true;

      // Find player names for database
      const playerList = Object.values(players);
      let playerXName = '';
      let playerOName = '';
      for (let i = 0; i < playerList.length; i++) {
        if (playerList[i].symbol === 'X') playerXName = playerList[i].username;
        if (playerList[i].symbol === 'O') playerOName = playerList[i].username;
      }

      // Broadcast game over with "Draw"
      io.emit('game-over', {
        winner: 'Draw',
        winnerName: 'Draw',
        board: board,
        totalMoves: totalMoves
      });

      // Save the draw to database
      saveGameToDatabase(playerXName, playerOName, 'Draw');

      console.log('Game Over! It\'s a Draw!');
    }
  });

  // ------------------------------------------
  // EVENT: reset-game
  // Client sends this to reset the game
  // ------------------------------------------
  socket.on('reset-game', () => {
    console.log('Game reset requested');

    // Reset all game state
    resetGameState();
    players = {}; // Clear all players so they must login again

    // Broadcast reset to all clients
    io.emit('game-reset');

    // Broadcast updated player count (now 0)
    io.emit('players-update', {
      players: [],
      count: 0
    });
  });

  // ------------------------------------------
  // EVENT: get-history
  // Client requests game history from the database
  // ------------------------------------------
  socket.on('get-history', async () => {
    const history = await getGameHistory();
    socket.emit('game-history', history);
  });

  // ------------------------------------------
  // EVENT: disconnect
  // Fires automatically when a player closes their browser or loses connection
  // ------------------------------------------
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);

    // Check if the disconnected socket was a logged-in player
    if (players[socket.id]) {
      const disconnectedPlayer = players[socket.id];
      console.log(disconnectedPlayer.username + ' left the game');

      // Remove the disconnected player
      delete players[socket.id];

      // Reset the game state since we need 2 players
      resetGameState();

      // Clear remaining players too so the other person goes back to login
      players = {};

      // Notify remaining clients to reset
      io.emit('game-reset');

      // Update player count
      io.emit('players-update', {
        players: [],
        count: 0
      });
    }
  });
});

// ============================================
// Start the Server
// ============================================
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log('=================================');
  console.log('Tic Tac Toe Server is running!');
  console.log('Open: http://localhost:' + PORT);
  console.log('=================================');
});
