// ============================================
// script.js - Frontend Game Logic
// Real-Time Multiplayer Tic Tac Toe Game
// ============================================
// NOTE: No database credentials are used in this file.
// All database operations happen on the server side.

// ---------- Connect to Socket.io Server ----------
// Socket.io client library is loaded from the server automatically
const socket = io();

// ---------- Player State Variables ----------
let myUsername = '';  // The current user's username
let mySymbol = '';   // 'X' or 'O' assigned by the server

// ---------- DOM Element References ----------
// Login screen elements
const loginScreen = document.getElementById('login-screen');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const loginMessage = document.getElementById('login-message');

// Game screen elements
const gameScreen = document.getElementById('game-screen');
const connectionStatus = document.getElementById('connection-status');
const playerCount = document.getElementById('player-count');
const playerXName = document.getElementById('player-x-name');
const playerOName = document.getElementById('player-o-name');
const playerXCard = document.getElementById('player-x-card');
const playerOCard = document.getElementById('player-o-card');
const turnMessage = document.getElementById('turn-message');
const boardElement = document.getElementById('board');
const cells = document.querySelectorAll('.cell');

// Popup elements
const popupOverlay = document.getElementById('popup-overlay');
const popupTitle = document.getElementById('popup-title');
const popupMessage = document.getElementById('popup-message');

// History elements
const historyContainer = document.getElementById('history-container');

// ============================================
// Login Functions
// ============================================

/**
 * Handle the login button click
 * Sends the username to the server for validation
 */
function handleLogin() {
  const username = usernameInput.value.trim();

  // Basic client-side check (server also validates)
  if (username === '') {
    showLoginMessage('Please enter a username.', 'error');
    return;
  }

  // Clear any previous messages
  showLoginMessage('Joining game...', 'success');

  // Send the username to the server
  socket.emit('user-login', username);
}

/**
 * Display a message on the login screen
 * @param {string} msg - The message text
 * @param {string} type - 'error' or 'success'
 */
function showLoginMessage(msg, type) {
  loginMessage.textContent = msg;
  loginMessage.className = 'message ' + type;
}

// Allow pressing Enter to login
usernameInput.addEventListener('keypress', function (e) {
  if (e.key === 'Enter') {
    handleLogin();
  }
});

// ============================================
// Screen Navigation
// ============================================

/**
 * Switch to the game screen
 */
function showGameScreen() {
  loginScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  popupOverlay.classList.add('hidden');
}

/**
 * Switch to the login screen
 */
function showLoginScreen() {
  gameScreen.classList.add('hidden');
  popupOverlay.classList.add('hidden');
  loginScreen.classList.remove('hidden');

  // Clear login input and messages
  usernameInput.value = '';
  loginMessage.textContent = '';
  loginMessage.className = 'message';

  // Reset local state
  myUsername = '';
  mySymbol = '';
}

// ============================================
// Board Functions
// ============================================

/**
 * Handle a cell click on the board
 * Sends the move to the server for validation
 * @param {number} index - Board position (0-8)
 */
function handleCellClick(index) {
  // Send the move to the server - the server will validate everything
  socket.emit('make-move', index);
}

/**
 * Update the visual board based on the board array from the server
 * @param {Array} board - Array of 9 strings ('X', 'O', or '')
 */
function updateBoard(board) {
  for (let i = 0; i < 9; i++) {
    const cell = cells[i];
    cell.textContent = board[i]; // Set X, O, or empty

    // Remove old classes
    cell.classList.remove('x', 'o', 'taken');

    // Add appropriate class based on content
    if (board[i] === 'X') {
      cell.classList.add('x', 'taken');
    } else if (board[i] === 'O') {
      cell.classList.add('o', 'taken');
    }
  }
}

/**
 * Update the turn message and highlight active player card
 * @param {string} currentTurn - 'X' or 'O'
 */
function updateTurnDisplay(currentTurn) {
  // Remove active classes from both cards
  playerXCard.classList.remove('active-x');
  playerOCard.classList.remove('active-o');

  if (currentTurn === 'X') {
    turnMessage.textContent = "X's turn";
    playerXCard.classList.add('active-x');
  } else {
    turnMessage.textContent = "O's turn";
    playerOCard.classList.add('active-o');
  }

  // Add personal indicator if it's my turn
  if (currentTurn === mySymbol) {
    turnMessage.textContent += ' (Your turn!)';
  }
}

// ============================================
// Reset Functions
// ============================================

/**
 * Handle the reset/play-again button click
 * Sends reset request to the server
 */
function handleReset() {
  socket.emit('reset-game');
}

// ============================================
// Game History Functions
// ============================================

/**
 * Request game history from the server
 */
function loadHistory() {
  socket.emit('get-history');
}

/**
 * Display game history cards in the history section
 * @param {Array} history - Array of game history records from Supabase
 */
function displayHistory(history) {
  // Clear existing history
  historyContainer.innerHTML = '';

  // If no games found
  if (!history || history.length === 0) {
    historyContainer.innerHTML = '<p class="history-empty">No game history found.</p>';
    return;
  }

  // Create a card for each game
  for (let i = 0; i < history.length; i++) {
    const game = history[i];

    const card = document.createElement('div');
    card.className = 'history-card';

    card.innerHTML =
      '<span>Player X:</span> <strong>' + escapeHtml(game.player_x) + '</strong>' +
      '<span>Player O:</span> <strong>' + escapeHtml(game.player_o) + '</strong>' +
      '<span>Winner:</span> <strong>' + escapeHtml(game.winner) + '</strong>' +
      '<span>Moves:</span> <strong>' + game.total_moves + '</strong>' +
      '<span>Date:</span> <strong>' + escapeHtml(game.date) + '</strong>' +
      '<span>Time:</span> <strong>' + escapeHtml(game.time) + '</strong>';

    historyContainer.appendChild(card);
  }
}

/**
 * Escape HTML to prevent XSS attacks
 * @param {string} text - Raw text
 * @returns {string} Escaped text safe for innerHTML
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// Socket.io Event Handlers
// ============================================

// ---------- Connection Events ----------

// When connected to the server
socket.on('connect', function () {
  connectionStatus.textContent = '🟢 Connected';
  connectionStatus.className = 'status connected';
});

// When disconnected from the server
socket.on('disconnect', function () {
  connectionStatus.textContent = '🔴 Disconnected';
  connectionStatus.className = 'status disconnected';
});

// ---------- Login Events ----------

// Server confirmed login was successful
socket.on('login-success', function (data) {
  myUsername = data.username;
  mySymbol = data.symbol;

  console.log('Logged in as ' + myUsername + ' (' + mySymbol + ')');

  // Switch to game screen
  showGameScreen();
});

// Server rejected the login attempt
socket.on('login-error', function (data) {
  showLoginMessage(data.message, 'error');
});

// ---------- Player Update Events ----------

// Server sends updated player list
socket.on('players-update', function (data) {
  // Update player count display
  playerCount.textContent = 'Players: ' + data.count + '/2';

  // Update player name cards
  playerXName.textContent = 'Waiting...';
  playerOName.textContent = 'Waiting...';

  for (let i = 0; i < data.players.length; i++) {
    var p = data.players[i];
    if (p.symbol === 'X') {
      playerXName.textContent = p.username;
    } else if (p.symbol === 'O') {
      playerOName.textContent = p.username;
    }
  }
});

// ---------- Game Events ----------

// Server signals the game has started (2 players joined)
socket.on('game-start', function (data) {
  console.log('Game started!');

  // Update the board display
  updateBoard(data.board);

  // Update the turn indicator
  updateTurnDisplay(data.currentTurn);
});

// Server confirmed a valid move was made
socket.on('move-made', function (data) {
  // Update the board with the new move
  updateBoard(data.board);

  // Update whose turn it is
  updateTurnDisplay(data.currentTurn);
});

// Server announces the game is over
socket.on('game-over', function (data) {
  // Update the board one final time
  updateBoard(data.board);

  // Clear turn message
  turnMessage.textContent = 'Game Over!';
  playerXCard.classList.remove('active-x');
  playerOCard.classList.remove('active-o');

  // Show the winner/draw popup
  if (data.winner === 'Draw') {
    popupTitle.textContent = "🤝 It's a Draw!";
    popupMessage.textContent = 'No one wins this time. Total moves: ' + data.totalMoves;
  } else {
    popupTitle.textContent = '🏆 ' + data.winnerName + ' Wins!';
    popupMessage.textContent = data.winnerName + ' won as ' + data.winner + ' in ' + data.totalMoves + ' moves!';
  }

  // Show popup overlay
  popupOverlay.classList.remove('hidden');
});

// Server resets the game (after reset or disconnect)
socket.on('game-reset', function () {
  console.log('Game has been reset');

  // Hide popup if visible
  popupOverlay.classList.add('hidden');

  // Go back to login screen
  showLoginScreen();

  // Clear the board visually
  for (let i = 0; i < 9; i++) {
    cells[i].textContent = '';
    cells[i].classList.remove('x', 'o', 'taken');
  }

  // Reset player cards
  playerXName.textContent = 'Waiting...';
  playerOName.textContent = 'Waiting...';
  playerXCard.classList.remove('active-x');
  playerOCard.classList.remove('active-o');
  turnMessage.textContent = 'Waiting for players...';
  playerCount.textContent = 'Players: 0/2';
});

// ---------- History Events ----------

// Server sends game history data
socket.on('game-history', function (data) {
  displayHistory(data);
});
