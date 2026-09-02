document.addEventListener('DOMContentLoaded', () => {
  const socket = io();

  // Local State Variables
  let myUsername = '';
  let mySymbol = null;
  let currentRoomCode = '';
  let currentTurn = 'X';
  let isGameActive = false;
  let resetCountdownInterval = null;

  // Theme Toggle Elements & Setup
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  const themeText = document.getElementById('theme-text');

  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyTheme(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const currentTheme = document.body.getAttribute('data-theme') || 'dark';
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(newTheme);
      localStorage.setItem('theme', newTheme);
    });
  }

  function applyTheme(theme) {
    document.body.setAttribute('data-theme', theme);
    if (themeIcon && themeText) {
      if (theme === 'light') {
        themeIcon.textContent = '🌙';
        themeText.textContent = 'Dark';
      } else {
        themeIcon.textContent = '☀️';
        themeText.textContent = 'Light';
      }
    }
  }

  // DOM Elements
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const activeCountEl = document.getElementById('active-count');
  const headerRoomPill = document.getElementById('header-room-pill');
  const headerRoomCode = document.getElementById('header-room-code');
  const loginErrorMsg = document.getElementById('login-error-msg');

  // Landing Section Elements
  const landingSection = document.getElementById('landing-section');
  const createRoomForm = document.getElementById('create-room-form');
  const createUsernameInput = document.getElementById('create-username-input');
  const createRoomBtn = document.getElementById('create-room-btn');

  const joinRoomForm = document.getElementById('join-room-form');
  const joinRoomCodeInput = document.getElementById('join-roomcode-input');
  const joinUsernameInput = document.getElementById('join-username-input');
  const joinRoomBtn = document.getElementById('join-room-btn');
  const genCodeBtn = document.getElementById('gen-code-btn');

  // Waiting Room Elements
  const waitingSection = document.getElementById('waiting-section');
  const waitingRoomCode = document.getElementById('waiting-room-code');
  const copyCodeBtn = document.getElementById('copy-code-btn');
  const copyLinkBtn = document.getElementById('copy-link-btn');

  // Active Game Section Elements
  const gameSection = document.getElementById('game-section');
  const turnBanner = document.getElementById('turn-banner');
  const turnText = document.getElementById('turn-text');

  const playerXCard = document.getElementById('player-x-card');
  const playerXName = document.getElementById('player-x-name');
  const playerXTag = document.getElementById('player-x-tag');

  const playerOCard = document.getElementById('player-o-card');
  const playerOName = document.getElementById('player-o-name');
  const playerOTag = document.getElementById('player-o-tag');

  const gameBoard = document.getElementById('game-board');
  const cells = document.querySelectorAll('.cell');
  const resetBtn = document.getElementById('reset-btn');

  // Modal Elements
  const resultModal = document.getElementById('result-modal');
  const modalIcon = document.getElementById('modal-icon');
  const modalTitle = document.getElementById('modal-title');
  const modalSubtitle = document.getElementById('modal-subtitle');
  const timerCountdown = document.getElementById('timer-countdown');
  const modalResetBtn = document.getElementById('modal-reset-btn');

  // History Elements
  const refreshHistoryBtn = document.getElementById('refresh-history-btn');
  const historyTbody = document.getElementById('history-tbody');
  const historyEmptyState = document.getElementById('history-empty-state');

  // Auto-fill room code from URL query parameter (e.g., ?room=A7K9P2)
  const urlParams = new URLSearchParams(window.location.search);
  const inviteRoom = urlParams.get('room');
  if (inviteRoom) {
    joinRoomCodeInput.value = inviteRoom.trim().toUpperCase();
  }

  // Helper button to generate a random 6-character room code on the Join form
  if (genCodeBtn) {
    genCodeBtn.addEventListener('click', () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      joinRoomCodeInput.value = code;
    });
  }

  // Fetch initial game history from REST API
  fetchGameHistory();

  // Socket Connection Status Listeners
  socket.on('connect', () => {
    statusDot.className = 'status-dot connected';
    statusText.textContent = 'Connected';
  });

  socket.on('disconnect', () => {
    statusDot.className = 'status-dot disconnected';
    statusText.textContent = 'Disconnected';
  });

  // 1. Form Submission: Create Room
  createRoomForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = createUsernameInput.value.trim();
    if (!username) return;

    hideError();
    createRoomBtn.disabled = true;
    socket.emit('create-room', { username });
  });

  // 2. Form Submission: Join Room
  joinRoomForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = joinUsernameInput.value.trim();
    const roomCode = joinRoomCodeInput.value.trim().toUpperCase();

    if (!username || !roomCode) return;

    hideError();
    joinRoomBtn.disabled = true;
    socket.emit('user-login', { username, roomCode });
  });

  // 3. Socket Event: login-success
  socket.on('login-success', (data) => {
    myUsername = data.username;
    mySymbol = data.symbol;
    currentRoomCode = data.roomCode;

    headerRoomCode.textContent = currentRoomCode;
    headerRoomPill.classList.remove('hidden');
    landingSection.classList.add('hidden');

    createRoomBtn.disabled = false;
    joinRoomBtn.disabled = false;

    if (data.playerNum === 1) {
      // Creator waiting for opponent
      waitingRoomCode.textContent = currentRoomCode;
      waitingSection.classList.remove('hidden');
      gameSection.classList.add('hidden');
    }
  });

  // 4. Socket Event: login-error
  socket.on('login-error', (data) => {
    showError(data.message || 'An error occurred. Please try again.');
    createRoomBtn.disabled = false;
    joinRoomBtn.disabled = false;
  });

  // 5. Socket Event: players-update
  socket.on('players-update', (data) => {
    const { players, activeCount } = data || {};
    activeCountEl.textContent = activeCount || 0;

    const playerX = players.find(p => p.symbol === 'X');
    const playerO = players.find(p => p.symbol === 'O');

    playerXName.textContent = playerX ? playerX.username : 'Waiting...';
    playerOName.textContent = playerO ? playerO.username : 'Waiting...';
  });

  // 6. Socket Event: game-start (Fires when 2 players join the room)
  socket.on('game-start', (data) => {
    isGameActive = true;
    currentTurn = data.currentTurn;

    waitingSection.classList.add('hidden');
    gameSection.classList.remove('hidden');
    gameBoard.classList.remove('disabled');

    renderBoard(data.board);
    updateTurnIndicator();
  });

  // Cell Click Handler for Making Moves
  cells.forEach(cell => {
    cell.addEventListener('click', () => {
      if (!isGameActive || currentTurn !== mySymbol) return;

      const index = parseInt(cell.getAttribute('data-index'), 10);
      if (cell.textContent !== '') return;

      socket.emit('make-move', {
        roomCode: currentRoomCode,
        index,
        symbol: mySymbol
      });
    });
  });

  // 7. Socket Event: move-made
  socket.on('move-made', (data) => {
    currentTurn = data.currentTurn;
    renderBoard(data.board);
    updateTurnIndicator();
  });

  // 8. Socket Event: game-over
  socket.on('game-over', (data) => {
    isGameActive = false;
    gameBoard.classList.add('disabled');

    const { winner, winningLine, isDraw } = data;

    // Highlight winning cells
    if (winningLine && Array.isArray(winningLine)) {
      winningLine.forEach(idx => {
        if (cells[idx]) cells[idx].classList.add('winning-cell');
      });
    }

    // Display Result Modal
    if (isDraw) {
      modalIcon.textContent = '🤝';
      modalTitle.textContent = "It's a Draw!";
      modalSubtitle.textContent = 'Total Moves: 9 • Great match by both players!';
    } else {
      modalIcon.textContent = '🏆';
      modalTitle.textContent = `🎉 ${winner} Wins!`;
      modalSubtitle.textContent = winner === myUsername ? 'Congratulations! You won the match!' : 'Better luck next time!';
    }

    resultModal.classList.remove('hidden');
    startAutoResetCountdown(5);

    // Refresh history table to display the newly saved real match record
    setTimeout(fetchGameHistory, 1000);
  });

  // 9. Socket Event: game-reset
  socket.on('game-reset', (data) => {
    resetLocalState();
    if (data && data.message) {
      showError(data.message);
    }
  });

  // Clipboard Actions: Copy Code
  copyCodeBtn.addEventListener('click', () => {
    if (!currentRoomCode) return;
    navigator.clipboard.writeText(currentRoomCode).then(() => {
      const orig = copyCodeBtn.textContent;
      copyCodeBtn.textContent = '✅ Code Copied!';
      setTimeout(() => copyCodeBtn.textContent = orig, 2000);
    });
  });

  // Clipboard Actions: Copy Invite Link
  copyLinkBtn.addEventListener('click', () => {
    if (!currentRoomCode) return;
    const inviteUrl = `${window.location.origin}/?room=${currentRoomCode}`;
    navigator.clipboard.writeText(inviteUrl).then(() => {
      const orig = copyLinkBtn.textContent;
      copyLinkBtn.textContent = '✅ Link Copied!';
      setTimeout(() => copyLinkBtn.textContent = orig, 2000);
    });
  });

  // Reset Button Handler
  resetBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset this game room?')) {
      socket.emit('reset-game');
    }
  });

  // Modal Reset Button Handler
  modalResetBtn.addEventListener('click', () => {
    if (resetCountdownInterval) clearInterval(resetCountdownInterval);
    socket.emit('reset-game');
  });

  // Refresh History Handler
  refreshHistoryBtn.addEventListener('click', fetchGameHistory);

  // Helper: Render Board
  function renderBoard(boardState) {
    cells.forEach((cell, idx) => {
      const val = boardState[idx];
      cell.textContent = val || '';
      cell.className = 'cell';
      if (val === 'X') cell.classList.add('symbol-x');
      if (val === 'O') cell.classList.add('symbol-o');
    });
  }

  // Helper: Update Turn Indicator & Player Cards
  function updateTurnIndicator() {
    if (!isGameActive) {
      turnText.textContent = 'Waiting for second player to join...';
      playerXCard.classList.remove('active-turn');
      playerOCard.classList.remove('active-turn');
      return;
    }

    if (currentTurn === 'X') {
      playerXCard.classList.add('active-turn');
      playerOCard.classList.remove('active-turn');
      playerXTag.textContent = 'TURN';
      playerOTag.textContent = '--';
    } else {
      playerOCard.classList.add('active-turn');
      playerXCard.classList.remove('active-turn');
      playerOTag.textContent = 'TURN';
      playerXTag.textContent = '--';
    }

    if (currentTurn === mySymbol) {
      turnText.textContent = `🎯 Your Turn (${mySymbol})`;
    } else {
      turnText.textContent = `⌛ Opponent's Turn (${currentTurn})`;
    }
  }

  // Helper: Reset Local Frontend State
  function resetLocalState() {
    if (resetCountdownInterval) clearInterval(resetCountdownInterval);
    myUsername = '';
    mySymbol = null;
    currentRoomCode = '';
    currentTurn = 'X';
    isGameActive = false;

    headerRoomPill.classList.add('hidden');
    headerRoomCode.textContent = '--';
    activeCountEl.textContent = '0';

    renderBoard(Array(9).fill(null));
    gameBoard.classList.add('disabled');
    resultModal.classList.add('hidden');
    waitingSection.classList.add('hidden');
    gameSection.classList.add('hidden');

    landingSection.classList.remove('hidden');
  }

  // Helper: Countdown Timer for Outcome Modal
  function startAutoResetCountdown(seconds) {
    let timeLeft = seconds;
    timerCountdown.textContent = timeLeft;

    if (resetCountdownInterval) clearInterval(resetCountdownInterval);

    resetCountdownInterval = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        clearInterval(resetCountdownInterval);
      } else {
        timerCountdown.textContent = timeLeft;
      }
    }, 1000);
  }

  // Helper: Fetch Real Match History from REST API
  async function fetchGameHistory() {
    try {
      const res = await fetch('/api/history');
      if (!res.ok) throw new Error('Failed to fetch history');

      const history = await res.json();
      renderHistoryTable(history);
    } catch (err) {
      console.error('Error loading history:', err.message);
    }
  }

  // Helper: Render Match History Table
  function renderHistoryTable(historyData) {
    historyTbody.innerHTML = '';

    if (!historyData || historyData.length === 0) {
      historyEmptyState.classList.remove('hidden');
      return;
    }

    historyEmptyState.classList.add('hidden');

    historyData.forEach(match => {
      const tr = document.createElement('tr');
      const dateStr = new Date(match.timestamp).toLocaleString();
      const movesCount = match.totalMoves !== undefined ? match.totalMoves : (match.movesCount || '-');

      tr.innerHTML = `
        <td><strong>${escapeHtml(match.playerX)}</strong></td>
        <td><strong>${escapeHtml(match.playerO)}</strong></td>
        <td><span class="badge">${escapeHtml(match.winner)}</span></td>
        <td><strong>${movesCount}</strong></td>
        <td>${dateStr}</td>
      `;

      historyTbody.appendChild(tr);
    });
  }

  // Security Helper: Escape HTML string to prevent XSS
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m]));
  }

  function showError(msg) {
    loginErrorMsg.textContent = msg;
    loginErrorMsg.classList.remove('hidden');
  }

  function hideError() {
    loginErrorMsg.classList.add('hidden');
  }
});
