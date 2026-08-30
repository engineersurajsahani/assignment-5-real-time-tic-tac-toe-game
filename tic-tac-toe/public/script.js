/**
 * script.js — Tic Tac Toe Client
 *
 * Connects to the Socket.io server, handles all real-time events,
 * renders the board dynamically, and manages UI transitions
 * (login → game → result modal → game history).
 */

// ──────────────────────────────────────────────
//  1. SOCKET CONNECTION
// ──────────────────────────────────────────────

const socket = io(); // auto-connects to the server that served this page

// ──────────────────────────────────────────────
//  2. DOM REFERENCES
// ──────────────────────────────────────────────

const connectionDot   = document.getElementById('connection-status');
const connectionText  = document.getElementById('connection-text');
const playerCountEl   = document.getElementById('player-count');

const loginSection    = document.getElementById('login-section');
const loginForm       = document.getElementById('login-form');
const usernameInput   = document.getElementById('username-input');
const loginError      = document.getElementById('login-error');

const gameSection     = document.getElementById('game-section');
const boardEl         = document.getElementById('board');
const turnIndicator   = document.getElementById('turn-indicator');
const playerXBadge    = document.getElementById('player-x');
const playerOBadge    = document.getElementById('player-o');

const modalOverlay    = document.getElementById('modal-overlay');
const modalTitle      = document.getElementById('modal-title');
const modalMessage    = document.getElementById('modal-message');
const modalClose      = document.getElementById('modal-close');

const historyList     = document.getElementById('history-list');

// ──────────────────────────────────────────────
//  3. LOCAL STATE
// ──────────────────────────────────────────────

let myUsername = null;   // set on login-success
let mySymbol   = null;   // "X" or "O"
let currentBoard = Array(9).fill(null);
let myTurn     = false;
let gameActive = false;

// ──────────────────────────────────────────────
//  4. CONNECTION STATUS INDICATORS
// ──────────────────────────────────────────────

socket.on('connect', () => {
  connectionDot.className  = 'status-dot connected';
  connectionText.textContent = 'Connected';
});

socket.on('disconnect', () => {
  connectionDot.className  = 'status-dot disconnected';
  connectionText.textContent = 'Disconnected';
});

// ──────────────────────────────────────────────
//  5. LOGIN HANDLING
// ──────────────────────────────────────────────

// Submit the login form
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;
  loginError.textContent = '';
  socket.emit('user-login', { username });
});

// Server confirms login — transition to game view
socket.on('login-success', ({ username, symbol }) => {
  myUsername = username;
  mySymbol   = symbol;
  loginSection.classList.add('hidden');
  gameSection.classList.remove('hidden');
  turnIndicator.textContent = 'Waiting for opponent…';
});

// Server rejects login — show error message
socket.on('login-error', ({ message }) => {
  loginError.textContent = message;
});

// ──────────────────────────────────────────────
//  6. PLAYERS UPDATE
// ──────────────────────────────────────────────

socket.on('players-update', ({ players, count }) => {
  playerCountEl.textContent = `${count} / 2 players`;

  // Update player badges
  const px = players.find((p) => p.symbol === 'X');
  const po = players.find((p) => p.symbol === 'O');

  playerXBadge.querySelector('.name').textContent = px ? px.username : '—';
  playerOBadge.querySelector('.name').textContent = po ? po.username : '—';
});

// ──────────────────────────────────────────────
//  7. GAME START
// ──────────────────────────────────────────────

socket.on('game-start', ({ players, board, turn }) => {
  currentBoard = [...board];
  gameActive = true;
  renderBoard();
  updateTurn(turn);
});

// ──────────────────────────────────────────────
//  8. BOARD RENDERING (dynamic — never hardcoded)
// ──────────────────────────────────────────────

/**
 * renderBoard – builds 9 cell divs from the currentBoard array.
 * Each cell gets a click handler to send a move.
 */
function renderBoard() {
  boardEl.innerHTML = '';
  currentBoard.forEach((value, index) => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    cell.dataset.index = index;

    if (value) {
      cell.textContent = value;
      cell.classList.add(value.toLowerCase(), 'taken');
    }

    // Click handler — send move only when valid locally
    cell.addEventListener('click', () => {
      if (!gameActive || !myTurn || currentBoard[index] !== null) return;
      socket.emit('make-move', { index, symbol: mySymbol });
    });

    boardEl.appendChild(cell);
  });
}

// ──────────────────────────────────────────────
//  9. MOVE MADE
// ──────────────────────────────────────────────

socket.on('move-made', ({ index, symbol, board, nextTurn }) => {
  currentBoard = [...board];

  // Re-render the full board
  renderBoard();

  // Animate the cell that was just played
  const cell = boardEl.children[index];
  if (cell) cell.classList.add('pop');

  updateTurn(nextTurn);
});

// ──────────────────────────────────────────────
//  10. TURN INDICATOR
// ──────────────────────────────────────────────

/**
 * updateTurn – updates the turn text and highlights the active player badge.
 */
function updateTurn(turn) {
  myTurn = (turn === mySymbol);

  if (myTurn) {
    turnIndicator.textContent = 'Your turn!';
  } else {
    turnIndicator.textContent = "Opponent's turn";
  }

  // Highlight active badge
  playerXBadge.classList.toggle('active-turn', turn === 'X');
  playerOBadge.classList.toggle('active-turn', turn === 'O');
}

// ──────────────────────────────────────────────
//  11. GAME OVER — WINNER / DRAW MODAL
// ──────────────────────────────────────────────

/** All 8 win lines (same as server, for highlighting) */
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

socket.on('game-over', ({ winner, board, totalMoves }) => {
  gameActive = false;
  myTurn = false;
  currentBoard = [...board];
  renderBoard();

  // Highlight winning cells if there's a winner (not a draw)
  if (winner !== 'Draw') {
    for (const [a, b, c] of WIN_LINES) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        [a, b, c].forEach((i) => {
          const cell = boardEl.children[i];
          if (cell) cell.classList.add('win-cell');
        });
        break; // only one winning line matters
      }
    }
  }

  // Build result message
  if (winner === 'Draw') {
    modalTitle.textContent   = "It's a Draw!";
    modalMessage.textContent = `The game ended in a draw after ${totalMoves} moves.`;
  } else {
    // Find the winner's username from badges
    const winnerName = winner === 'X'
      ? playerXBadge.querySelector('.name').textContent
      : playerOBadge.querySelector('.name').textContent;
    modalTitle.textContent   = `${winnerName} Wins! 🎉`;
    modalMessage.textContent = `${winnerName} (${winner}) won in ${totalMoves} moves.`;
  }

  // Show modal
  modalOverlay.classList.remove('hidden');

  // Refresh history after a short delay (let DB write complete)
  setTimeout(fetchHistory, 1500);
});

// Close modal button
modalClose.addEventListener('click', () => {
  modalOverlay.classList.add('hidden');
});

// ──────────────────────────────────────────────
//  12. GAME RESET
// ──────────────────────────────────────────────

socket.on('game-reset', ({ board }) => {
  // Reset local state
  currentBoard = [...board];
  gameActive = false;
  myTurn = false;
  myUsername = null;
  mySymbol = null;

  // Re-render empty board
  renderBoard();

  // Reset UI: show login, hide game
  loginSection.classList.remove('hidden');
  gameSection.classList.add('hidden');
  usernameInput.value = '';
  loginError.textContent = '';
  turnIndicator.textContent = 'Waiting…';
  playerXBadge.querySelector('.name').textContent = '—';
  playerOBadge.querySelector('.name').textContent = '—';
  playerXBadge.classList.remove('active-turn');
  playerOBadge.classList.remove('active-turn');
});

// ──────────────────────────────────────────────
//  13. GAME HISTORY (REST + render)
// ──────────────────────────────────────────────

/**
 * fetchHistory – calls GET /api/history and renders the list.
 */
async function fetchHistory() {
  try {
    const res  = await fetch('/api/history');
    const data = await res.json();
    renderHistory(data);
  } catch (err) {
    console.error('Failed to fetch history:', err);
  }
}

/**
 * renderHistory – builds HTML for each history record.
 */
function renderHistory(records) {
  if (!records || records.length === 0) {
    historyList.innerHTML = '<p class="muted">No games played yet.</p>';
    return;
  }

  historyList.innerHTML = records.map((r) => {
    const date = new Date(r.playedAt).toLocaleString();
    const isDraw = r.winner === 'Draw';
    const resultText = isDraw
      ? 'Draw'
      : `${r.winner} wins`;

    return `
      <div class="history-item">
        <span class="players">${r.playerX} vs ${r.playerO}</span>
        <span class="result ${isDraw ? 'draw' : ''}">${resultText}</span>
        <span class="date">${date}</span>
      </div>
    `;
  }).join('');
}

// ──────────────────────────────────────────────
//  14. INITIAL SETUP
// ──────────────────────────────────────────────

// Render an empty board on page load
renderBoard();

// Fetch game history on page load
fetchHistory();
