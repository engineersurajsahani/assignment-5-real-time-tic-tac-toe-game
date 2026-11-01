// script.js - Client-side logic for Real-Time Tic Tac Toe
// Handles: login, board rendering, socket events, view switching, history

const socket = io();

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------
const lampDot = document.getElementById('lamp-dot');
const lampLabel = document.getElementById('lamp-label');
const activePlayersEl = document.getElementById('active-players');

const loginView = document.getElementById('login-view');
const gameView = document.getElementById('game-view');
const gameoverView = document.getElementById('gameover-view');
const historyView = document.getElementById('history-view');

const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username-input');
const loginError = document.getElementById('login-error');

const slotX = document.getElementById('slot-x');
const slotO = document.getElementById('slot-o');

const hudX = document.getElementById('hud-x');
const hudO = document.getElementById('hud-o');
const hudXName = document.getElementById('hud-x-name');
const hudOName = document.getElementById('hud-o-name');
const hudTurn = document.getElementById('hud-turn');

const boardEl = document.getElementById('board');
const cells = Array.from(document.querySelectorAll('.cell'));
const moveFeedback = document.getElementById('move-feedback');

const gameoverTitle = document.getElementById('gameover-title');
const gameoverSub = document.getElementById('gameover-sub');
const playAgainBtn = document.getElementById('play-again-btn');

const historyList = document.getElementById('history-list');
const historyBtn = document.getElementById('history-btn');
const resetBtn = document.getElementById('reset-btn');

// ---------------------------------------------------------------------------
// Local state
// ---------------------------------------------------------------------------
let mySymbol = null;
let myUsername = null;
let currentTurn = 'X';
let lastView = 'login'; // tracks which view to return to from history

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

// ---------------------------------------------------------------------------
// View helpers
// ---------------------------------------------------------------------------
function showView(view) {
  [loginView, gameView, gameoverView, historyView].forEach(v => v.classList.add('hidden'));
  view.classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Connection status
// ---------------------------------------------------------------------------
socket.on('connect', () => {
  lampDot.classList.add('on');
  lampLabel.textContent = 'ONLINE';
});

socket.on('disconnect', () => {
  lampDot.classList.remove('on');
  lampLabel.textContent = 'OFFLINE';
});

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  loginError.textContent = '';
  if (!username) {
    loginError.textContent = 'Please enter a name.';
    return;
  }
  socket.emit('user-login', username);
});

socket.on('login-success', ({ username, symbol }) => {
  mySymbol = symbol;
  myUsername = username;
  loginError.textContent = '';
  usernameInput.disabled = true;
});

socket.on('login-error', (message) => {
  loginError.textContent = message;
});

// ---------------------------------------------------------------------------
// Players list / lobby preview
// ---------------------------------------------------------------------------
socket.on('players-update', (players) => {
  activePlayersEl.textContent = `${players.length}/2 PLAYERS ONLINE`;

  const px = players.find(p => p.symbol === 'X');
  const po = players.find(p => p.symbol === 'O');

  updateSlot(slotX, px);
  updateSlot(slotO, po);

  hudXName.textContent = px ? px.username : '—';
  hudOName.textContent = po ? po.username : '—';

  // If we've been reset back to 0/1 players, make sure we're on the login view
  if (players.length < 2) {
    if (players.length === 0) {
      mySymbol = null;
      myUsername = null;
      usernameInput.disabled = false;
      usernameInput.value = '';
    } else if (!mySymbol) {
      usernameInput.disabled = false;
    } else {
      usernameInput.disabled = true;
    }
    if (lastView !== 'history') showView(loginView);
  }
});

function updateSlot(slotEl, player) {
  const nameEl = slotEl.querySelector('.slot-name');
  if (player) {
    nameEl.textContent = player.username;
    slotEl.classList.add('filled');
  } else {
    nameEl.textContent = 'waiting…';
    slotEl.classList.remove('filled');
  }
}

// ---------------------------------------------------------------------------
// Game start / board rendering
// ---------------------------------------------------------------------------
socket.on('game-start', ({ board, currentTurn: turn, players }) => {
  currentTurn = turn;
  renderBoard(board);
  const px = players.find(p => p.symbol === 'X');
  const po = players.find(p => p.symbol === 'O');
  hudXName.textContent = px ? px.username : '—';
  hudOName.textContent = po ? po.username : '—';
  updateTurnHud();
  moveFeedback.textContent = '';
  lastView = 'game';
  showView(gameView);
});

function renderBoard(board) {
  cells.forEach((cell, i) => {
    cell.textContent = board[i] || '';
    cell.disabled = !!board[i];
    cell.classList.remove('win');
  });
}

function updateTurnHud() {
  hudX.classList.toggle('active', currentTurn === 'X');
  hudO.classList.toggle('active', currentTurn === 'O');
  const whoseTurn = currentTurn === mySymbol ? 'YOUR TURN' : `${currentTurn}'S TURN`;
  hudTurn.textContent = whoseTurn;
}

// ---------------------------------------------------------------------------
// Making moves
// ---------------------------------------------------------------------------
boardEl.addEventListener('click', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell || cell.disabled) return;
  if (!mySymbol) {
    moveFeedback.textContent = 'Log in first.';
    return;
  }
  if (currentTurn !== mySymbol) {
    moveFeedback.textContent = "It's not your turn.";
    return;
  }
  const index = parseInt(cell.dataset.index, 10);
  socket.emit('make-move', { index, symbol: mySymbol });
});

socket.on('move-made', ({ board }) => {
  moveFeedback.textContent = '';
  renderBoard(board);
});

socket.on('move-error', (message) => {
  moveFeedback.textContent = message;
});

socket.on('turn-update', ({ currentTurn: turn }) => {
  currentTurn = turn;
  updateTurnHud();
});

// ---------------------------------------------------------------------------
// Game over
// ---------------------------------------------------------------------------
socket.on('game-over', ({ result, board }) => {
  renderBoard(board);
  highlightWinningLine(board, result);

  if (result === 'Draw') {
    gameoverTitle.textContent = "IT'S A DRAW";
    gameoverSub.textContent = 'Nobody wins this round.';
  } else {
    const isMe = result === mySymbol;
    gameoverTitle.textContent = `${result} WINS!`;
    gameoverSub.textContent = isMe ? 'Victory is yours. 🏆' : 'Better luck next round.';
  }

  setTimeout(() => showView(gameoverView), 500);
});

function highlightWinningLine(board, result) {
  if (result === 'Draw') return;
  const combo = WINNING_COMBINATIONS.find(
    ([a, b, c]) => board[a] === result && board[b] === result && board[c] === result
  );
  if (combo) {
    combo.forEach(i => cells[i].classList.add('win'));
  }
}

playAgainBtn.addEventListener('click', () => {
  socket.emit('reset-game');
});

// ---------------------------------------------------------------------------
// Reset / disconnection handling
// ---------------------------------------------------------------------------
resetBtn.addEventListener('click', () => {
  // If we're browsing the history log, B acts as "back" instead of resetting.
  if (!historyView.classList.contains('hidden')) {
    if (mySymbol) {
      lastView = 'game';
      showView(gameView);
    } else {
      lastView = 'login';
      showView(loginView);
    }
    return;
  }
  socket.emit('reset-game');
});

socket.on('game-reset', () => {
  mySymbol = null;
  myUsername = null;
  usernameInput.disabled = false;
  usernameInput.value = '';
  loginError.textContent = '';
  moveFeedback.textContent = '';
  cells.forEach(cell => {
    cell.textContent = '';
    cell.disabled = false;
    cell.classList.remove('win');
  });
  lastView = 'login';
  showView(loginView);
});

socket.on('opponent-disconnected', ({ message }) => {
  moveFeedback.textContent = message;
  loginError.textContent = message;
  mySymbol = null;
  usernameInput.disabled = false;
  usernameInput.value = '';
  lastView = 'login';
  showView(loginView);
});

// ---------------------------------------------------------------------------
// History view
// ---------------------------------------------------------------------------
historyBtn.addEventListener('click', async () => {
  lastView = 'history';
  showView(historyView);
  historyList.innerHTML = '<p class="view-hint">Loading match log…</p>';

  try {
    const res = await fetch('/api/history');
    const data = await res.json();

    if (!data.enabled) {
      historyList.innerHTML = '<p class="view-hint">Database not configured. Add Supabase credentials to see match history.</p>';
      return;
    }
    if (!data.history || data.history.length === 0) {
      historyList.innerHTML = '<p class="view-hint">No matches recorded yet.</p>';
      return;
    }

    historyList.innerHTML = data.history.map(entry => {
      const date = new Date(entry.played_at).toLocaleString();
      const winnerText = entry.winner === 'Draw' ? 'Draw' : `${entry.winner} (${entry.winner === 'X' ? entry.player_x : entry.player_o})`;
      return `
        <div class="history-entry">
          <b>${entry.player_x}</b> (X) vs <b>${entry.player_o}</b> (O)<br/>
          Result: <b>${winnerText}</b> · ${entry.total_moves} moves<br/>
          ${date}
        </div>
      `;
    }).join('');
  } catch (err) {
    historyList.innerHTML = '<p class="view-hint">Could not load match history.</p>';
  }
});

// Clicking anywhere in the history view's back path: reuse the B button to go back
// We repurpose the B (reset) button while in history to mean "back" if no game running.
