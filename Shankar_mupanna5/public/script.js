// ==========================================================================
// Tic Tac Toe - Client-Side Socket.io & UI Interaction Script
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Socket.io Connection
  const socket = io();

  // Client State Variables
  let myUsername = '';
  let mySymbol = null; // 'X' or 'O'
  let currentTurn = 'X';
  let gameStarted = false;
  let gameOver = false;
  let boardState = ["", "", "", "", "", "", "", "", ""];
  let countdownTimerId = null;

  // DOM Elements - Navigation & Views
  const loginScreen = document.getElementById('login-screen');
  const waitingScreen = document.getElementById('waiting-screen');
  const gameScreen = document.getElementById('game-screen');
  const winnerModal = document.getElementById('winner-modal');

  // DOM Elements - Status & Connection
  const connectionStatus = document.getElementById('connection-status');
  const statusText = document.getElementById('status-text');

  // DOM Elements - Login
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('username-input');
  const loginBtn = document.getElementById('login-btn');
  const loginErrorMsg = document.getElementById('login-error-msg');

  // DOM Elements - Waiting
  const userSymbolBadge = document.getElementById('user-symbol-badge');
  const waitingCount = document.getElementById('waiting-count');

  // DOM Elements - Game Screen
  const playerXName = document.getElementById('player-x-name');
  const playerOName = document.getElementById('player-o-name');
  const playerXCard = document.getElementById('player-x-card');
  const playerOCard = document.getElementById('player-o-card');
  const turnBanner = document.getElementById('turn-banner');
  const turnIndicatorSymbol = document.getElementById('turn-indicator-symbol');
  const turnText = document.getElementById('turn-text');
  const boardCells = document.querySelectorAll('.cell');
  const activePlayersCount = document.getElementById('active-players-count');

  // DOM Elements - Modal
  const modalIcon = document.getElementById('modal-icon');
  const modalTitle = document.getElementById('modal-title');
  const modalSubtitle = document.getElementById('modal-subtitle');
  const modalMoves = document.getElementById('modal-moves');
  const countdownProgress = document.getElementById('countdown-progress');

  // DOM Elements - History
  const historyTableBody = document.getElementById('history-table-body');
  const refreshHistoryBtn = document.getElementById('refresh-history-btn');

  // Load initial history on page load
  loadGameHistory();

  // -------------------------------------------------------------
  // VIEW SWITCHING FUNCTIONS
  // -------------------------------------------------------------
  function showLoginScreen() {
    loginScreen.classList.remove('hidden');
    loginScreen.classList.add('active');
    waitingScreen.classList.add('hidden');
    gameScreen.classList.add('hidden');
    hideWinnerModal();
  }

  function showWaitingScreen() {
    loginScreen.classList.add('hidden');
    waitingScreen.classList.remove('hidden');
    waitingScreen.classList.add('active');
    gameScreen.classList.add('hidden');
    hideWinnerModal();
  }

  function showGameScreen() {
    loginScreen.classList.add('hidden');
    waitingScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameScreen.classList.add('active');
  }

  function hideWinnerModal() {
    winnerModal.classList.add('hidden');
    if (countdownTimerId) {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
  }

  // -------------------------------------------------------------
  // USER LOGIN EVENT HANDLERS
  // -------------------------------------------------------------
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();

    if (!username) {
      showError('Please enter a valid username.');
      return;
    }
    if (username.length < 2) {
      showError('Username must be at least 2 characters.');
      return;
    }
    if (username.length > 20) {
      showError('Username cannot exceed 20 characters.');
      return;
    }

    loginErrorMsg.classList.add('hidden');
    loginBtn.disabled = true;

    // Emit login event to server
    socket.emit('user-login', { username });
  });

  function showError(msg) {
    loginErrorMsg.textContent = msg;
    loginErrorMsg.classList.remove('hidden');
    loginBtn.disabled = false;
  }

  // -------------------------------------------------------------
  // GAME BOARD RENDERING & INTERACTION
  // -------------------------------------------------------------
  function renderBoard() {
    boardCells.forEach((cell, idx) => {
      const cellVal = boardState[idx];
      cell.textContent = cellVal;
      cell.className = 'cell'; // Reset classes

      if (cellVal === 'X') {
        cell.classList.add('cell-x', 'filled');
        cell.disabled = true;
      } else if (cellVal === 'O') {
        cell.classList.add('cell-o', 'filled');
        cell.disabled = true;
      } else {
        // Empty cell
        const isMyTurn = mySymbol && currentTurn === mySymbol && gameStarted && !gameOver;
        cell.disabled = !isMyTurn;
      }
    });

    updateTurnUI();
  }

  function updateTurnUI() {
    if (!gameStarted) return;

    turnIndicatorSymbol.textContent = currentTurn;
    turnIndicatorSymbol.className = `symbol-inline symbol-${currentTurn.toLowerCase()}`;

    if (mySymbol && currentTurn === mySymbol) {
      turnText.textContent = "'s Turn (YOUR TURN!)";
      turnBanner.style.borderColor = currentTurn === 'X' ? 'var(--color-x)' : 'var(--color-o)';
    } else {
      turnText.textContent = "'s Turn (Waiting for opponent)";
      turnBanner.style.borderColor = 'var(--card-border)';
    }

    // Highlight player card
    if (currentTurn === 'X') {
      playerXCard.classList.add('active-turn');
      playerOCard.classList.remove('active-turn');
    } else {
      playerOCard.classList.add('active-turn');
      playerXCard.classList.remove('active-turn');
    }
  }

  // Click handler for game cells
  boardCells.forEach(cell => {
    cell.addEventListener('click', () => {
      const index = parseInt(cell.getAttribute('data-index'), 10);

      // Verify client conditions before emitting
      if (!mySymbol) return;
      if (!gameStarted || gameOver) return;
      if (currentTurn !== mySymbol) return;
      if (boardState[index] !== "") return;

      // Emit move to server
      socket.emit('make-move', {
        index,
        symbol: mySymbol
      });
    });
  });

  // -------------------------------------------------------------
  // WINNER MODAL & CONFETTI ANIMATION
  // -------------------------------------------------------------
  function showGameOverModal(data) {
    const { winner, result, winningLine, totalMoves } = data;

    // Highlight winning line if available
    if (winningLine && Array.isArray(winningLine)) {
      winningLine.forEach(idx => {
        const cell = document.getElementById(`cell-${idx}`);
        if (cell) cell.classList.add('winning-cell');
      });
    }

    modalMoves.textContent = totalMoves || 0;

    if (result === 'Draw') {
      modalIcon.textContent = '🤝';
      modalTitle.textContent = "IT'S A DRAW!";
      modalSubtitle.textContent = 'Great match! Neither player surrendered ground.';
    } else if (winner === myUsername) {
      modalIcon.textContent = '🏆';
      modalTitle.textContent = 'YOU WON!';
      modalSubtitle.textContent = 'Outstanding performance! Victory is yours.';
    } else {
      modalIcon.textContent = '👑';
      modalTitle.textContent = `${winner.toUpperCase()} WINS!`;
      modalSubtitle.textContent = 'Better luck next time!';
    }

    winnerModal.classList.remove('hidden');

    // Start 8s countdown progress animation
    let duration = 8000; // 8 seconds
    let startTime = Date.now();
    countdownProgress.style.width = '100%';

    if (countdownTimerId) clearInterval(countdownTimerId);

    countdownTimerId = setInterval(() => {
      let elapsed = Date.now() - startTime;
      let remainingPercent = Math.max(0, 100 - (elapsed / duration) * 100);
      countdownProgress.style.width = `${remainingPercent}%`;

      if (elapsed >= duration) {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
      }
    }, 100);
  }

  // -------------------------------------------------------------
  // GAME HISTORY FETCHING & TABLE RENDERING
  // -------------------------------------------------------------
  async function loadGameHistory() {
    try {
      historyTableBody.innerHTML = '<tr><td colspan="5" class="loading-td">Fetching history...</td></tr>';
      const response = await fetch('/api/history');
      const data = await response.json();

      if (!Array.isArray(data) || data.length === 0) {
        historyTableBody.innerHTML = '<tr><td colspan="5" class="empty-td">No games played yet. Be the first to finish a match!</td></tr>';
        return;
      }

      historyTableBody.innerHTML = '';
      data.forEach(item => {
        const tr = document.createElement('tr');

        let resultBadgeHtml = '';
        if (item.result === 'X') {
          resultBadgeHtml = `<span class="result-badge win-x">${item.winner} won (X)</span>`;
        } else if (item.result === 'O') {
          resultBadgeHtml = `<span class="result-badge win-o">${item.winner} won (O)</span>`;
        } else {
          resultBadgeHtml = `<span class="result-badge draw">Draw</span>`;
        }

        const dateStr = item.playedAt 
          ? new Date(item.playedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
          : 'N/A';

        tr.innerHTML = `
          <td><strong>${escapeHtml(item.playerX)}</strong></td>
          <td><strong>${escapeHtml(item.playerO)}</strong></td>
          <td>${resultBadgeHtml}</td>
          <td>${item.totalMoves}</td>
          <td>${dateStr}</td>
        `;
        historyTableBody.appendChild(tr);
      });
    } catch (err) {
      console.error('Failed to load history:', err);
      historyTableBody.innerHTML = '<tr><td colspan="5" class="empty-td">Failed to load match history.</td></tr>';
    }
  }

  refreshHistoryBtn.addEventListener('click', loadGameHistory);

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[m];
    });
  }

  // -------------------------------------------------------------
  // SOCKET.IO EVENT LISTENERS
  // -------------------------------------------------------------

  // 1. Connection Status
  socket.on('connect', () => {
    connectionStatus.className = 'connection-status connected';
    statusText.textContent = 'Connected';
  });

  socket.on('disconnect', () => {
    connectionStatus.className = 'connection-status disconnected';
    statusText.textContent = 'Disconnected';
  });

  socket.on('connect_error', () => {
    connectionStatus.className = 'connection-status disconnected';
    statusText.textContent = 'Connection Error';
  });

  // 2. Server -> Client: login-success
  socket.on('login-success', (data) => {
    myUsername = data.username;
    mySymbol = data.symbol;

    userSymbolBadge.textContent = mySymbol;
    userSymbolBadge.className = `symbol-tag symbol-${mySymbol.toLowerCase()}`;

    showWaitingScreen();
  });

  // 3. Server -> Client: login-error
  socket.on('login-error', (msg) => {
    showError(msg);
  });

  // 4. Server -> Client: players-update
  socket.on('players-update', (data) => {
    const { players, count } = data;
    waitingCount.textContent = count;
    activePlayersCount.textContent = count;

    const pX = players.find(p => p.symbol === 'X');
    const pO = players.find(p => p.symbol === 'O');

    playerXName.textContent = pX ? pX.username : 'Waiting...';
    playerOName.textContent = pO ? pO.username : 'Waiting...';
  });

  // 5. Server -> Client: game-start
  socket.on('game-start', (data) => {
    gameStarted = true;
    gameOver = false;
    boardState = data.board;
    currentTurn = data.currentTurn;

    showGameScreen();
    renderBoard();
  });

  // 6. Server -> Client: move-made
  socket.on('move-made', (data) => {
    boardState = data.board;
    currentTurn = data.currentTurn;

    renderBoard();
  });

  // 7. Server -> Client: game-over
  socket.on('game-over', (data) => {
    gameOver = true;
    gameStarted = false;
    boardState = data.board;

    renderBoard();
    showGameOverModal(data);
    loadGameHistory(); // Auto refresh history when game finishes
  });

  // 8. Server -> Client: game-reset
  socket.on('game-reset', (data) => {
    mySymbol = null;
    myUsername = '';
    gameStarted = false;
    gameOver = false;
    boardState = ["", "", "", "", "", "", "", "", ""];
    usernameInput.value = '';
    loginBtn.disabled = false;

    showLoginScreen();

    if (data && data.message) {
      showError(data.message);
    }
  });

});
