const state = {
  socket: null,
  isLoggedIn: false,
  username: '',
  symbol: null,
  playerNumber: null,
  currentTurn: 'X',
  board: Array(9).fill(null),
  isGameOver: false,
  soundEnabled: true,
  players: [],
  scores: { X: 0, O: 0 }
};

const elements = {
  connectionStatus: document.getElementById('connection-status'),
  connectionText: document.getElementById('connection-text'),
  activePlayersCount: document.getElementById('active-players-count'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),
  soundIcon: document.getElementById('sound-icon'),
  historyToggleBtn: document.getElementById('history-toggle-btn'),

  loginSection: document.getElementById('login-section'),
  gameSection: document.getElementById('game-section'),

  loginForm: document.getElementById('login-form'),
  usernameInput: document.getElementById('username-input'),
  loginErrorMsg: document.getElementById('login-error-msg'),
  joinBtn: document.getElementById('join-btn'),
  slotLabelX: document.getElementById('slot-label-x'),
  slotLabelO: document.getElementById('slot-label-o'),

  playerCardX: document.getElementById('player-card-x'),
  playerCardO: document.getElementById('player-card-o'),
  playerXName: document.getElementById('player-x-name'),
  playerOName: document.getElementById('player-o-name'),
  playerXYouBadge: document.getElementById('player-x-you-badge'),
  playerOYouBadge: document.getElementById('player-o-you-badge'),
  playerXScore: document.getElementById('player-x-score'),
  playerOScore: document.getElementById('player-o-score'),
  turnAnnouncer: document.getElementById('turn-announcer'),
  turnText: document.getElementById('turn-text'),
  waitingPlayerBanner: document.getElementById('waiting-player-banner'),
  openPlayer2Btn: document.getElementById('open-player2-btn'),
  broadcastBar: document.getElementById('broadcast-bar'),
  broadcastMsg: document.getElementById('broadcast-msg'),

  board: document.getElementById('board'),
  cells: Array.from(document.querySelectorAll('.grid-cell')),
  resetGameBtn: document.getElementById('reset-game-btn'),
  movesCountDisplay: document.getElementById('moves-count-display'),

  gameOverModal: document.getElementById('game-over-modal'),
  modalBadgeTheme: document.getElementById('modal-badge-theme'),
  winnerIcon: document.getElementById('winner-icon'),
  modalTitle: document.getElementById('modal-title'),
  modalSubtitle: document.getElementById('modal-subtitle'),
  modalWinnerName: document.getElementById('modal-winner-name'),
  modalTotalMoves: document.getElementById('modal-total-moves'),
  modalResetBtn: document.getElementById('modal-reset-btn'),
  modalCloseBtn: document.getElementById('modal-close-btn'),

  historyModal: document.getElementById('history-modal'),
  historyCloseBtn: document.getElementById('history-close-btn'),
  historyTableBody: document.getElementById('history-table-body'),
  refreshHistoryBtn: document.getElementById('refresh-history-btn'),
  historySourceBadge: document.getElementById('history-source-badge'),

  confettiCanvas: document.getElementById('confetti-canvas')
};

class SoundSynth {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type, duration, gainVal = 0.15) {
    if (!state.soundEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  moveX() {
    this.playTone(587.33, 'triangle', 0.18, 0.2);
  }

  moveO() {
    this.playTone(440.00, 'sine', 0.22, 0.22);
  }

  win() {
    if (!state.soundEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.35, 0.25), idx * 110);
    });
  }

  draw() {
    if (!state.soundEnabled) return;
    const notes = [440, 392, 349];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sawtooth', 0.25, 0.1), idx * 120);
    });
  }

  reset() {
    this.playTone(330, 'triangle', 0.15, 0.15);
  }

  error() {
    this.playTone(180, 'square', 0.2, 0.15);
  }
}
const audio = new SoundSynth();

class ConfettiEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animId = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  launch() {
    this.particles = [];
    const colors = ['#00f2fe', '#ff2a7a', '#ffd700', '#10b981', '#a855f7', '#ffffff'];
    for (let i = 0; i < 120; i++) {
      this.particles.push({
        x: this.canvas.width / 2 + (Math.random() - 0.5) * 200,
        y: this.canvas.height / 2,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 1) * 14 - 3,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        opacity: 1
      });
    }

    if (this.animId) cancelAnimationFrame(this.animId);
    this.update();
  }

  update() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    let activeParticles = 0;
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.vx *= 0.98;
      p.rotation += p.rotSpeed;
      p.opacity -= 0.008;

      if (p.opacity > 0) {
        activeParticles++;
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = Math.max(0, p.opacity);
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        this.ctx.restore();
      }
    }

    if (activeParticles > 0) {
      this.animId = requestAnimationFrame(() => this.update());
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
const confetti = new ConfettiEngine(elements.confettiCanvas);

function initSocket() {
  state.socket = io();

  state.socket.on('connect', () => {
    elements.connectionStatus.className = 'status-badge connected';
    elements.connectionText.textContent = 'Live Connected';
  });

  state.socket.on('disconnect', () => {
    elements.connectionStatus.className = 'status-badge error';
    elements.connectionText.textContent = 'Disconnected';
  });

  state.socket.on('connect_error', () => {
    elements.connectionStatus.className = 'status-badge error';
    elements.connectionText.textContent = 'Connection Error';
  });

  state.socket.on('login-success', (data) => {
    state.isLoggedIn = true;
    state.username = data.username;
    state.symbol = data.symbol;
    state.playerNumber = data.playerNumber;

    elements.loginSection.classList.remove('active');
    elements.loginSection.classList.add('hidden');
    elements.gameSection.classList.remove('hidden');
    elements.gameSection.classList.add('active');

    if (state.symbol === 'X') {
      elements.playerXYouBadge.classList.remove('hidden');
      elements.playerOYouBadge.classList.add('hidden');
    } else {
      elements.playerOYouBadge.classList.remove('hidden');
      elements.playerXYouBadge.classList.add('hidden');
    }

    showBroadcast(`Welcome ${state.username}! You are Player ${state.symbol}.`);
    updateTurnDisplay();
  });

  state.socket.on('login-error', (data) => {
    audio.error();
    elements.loginErrorMsg.textContent = data.message || 'Login failed. Please try again.';
    elements.loginErrorMsg.classList.remove('hidden');
    elements.joinBtn.disabled = false;
  });

  state.socket.on('players-update', (data) => {
    state.players = data.players || [];
    const count = data.count || 0;

    elements.activePlayersCount.textContent = `${count}/2`;

    const playerX = state.players.find(p => p.symbol === 'X');
    const playerO = state.players.find(p => p.symbol === 'O');

    elements.slotLabelX.textContent = playerX ? `${playerX.username} (Ready)` : 'Player 1 (Waiting)';
    elements.slotLabelO.textContent = playerO ? `${playerO.username} (Ready)` : 'Player 2 (Waiting)';

    if (playerX) {
      elements.playerXName.textContent = playerX.username;
    } else {
      elements.playerXName.textContent = 'Waiting...';
    }

    if (playerO) {
      elements.playerOName.textContent = playerO.username;
    } else {
      elements.playerOName.textContent = 'Waiting...';
    }

    if (state.isLoggedIn) {
      if (state.symbol === 'X') {
        elements.playerXYouBadge.classList.remove('hidden');
        elements.playerOYouBadge.classList.add('hidden');
      } else if (state.symbol === 'O') {
        elements.playerOYouBadge.classList.remove('hidden');
        elements.playerXYouBadge.classList.add('hidden');
      }
    }

    if (count < 2) {
      if (elements.waitingPlayerBanner) elements.waitingPlayerBanner.classList.remove('hidden');
      if (state.isLoggedIn) {
        elements.turnAnnouncer.className = 'turn-banner waiting';
        elements.turnText.textContent = 'Waiting for Player 2 to join...';
      }
    } else {
      if (elements.waitingPlayerBanner) elements.waitingPlayerBanner.classList.add('hidden');
    }
  });

  state.socket.on('game-start', (data) => {
    state.board = data.board || Array(9).fill(null);
    state.currentTurn = data.currentTurn || 'X';
    state.isGameOver = false;

    if (elements.waitingPlayerBanner) elements.waitingPlayerBanner.classList.add('hidden');
    renderBoard();
    updateTurnDisplay();
    showBroadcast(data.message || 'Game has started!');
  });

  state.socket.on('move-made', (data) => {
    const { index, symbol, board, nextTurn, totalMoves } = data;

    state.board = board;
    if (nextTurn) state.currentTurn = nextTurn;

    if (symbol === 'X') {
      audio.moveX();
    } else {
      audio.moveO();
    }

    renderBoard();
    elements.movesCountDisplay.textContent = `${totalMoves} / 9`;
    updateTurnDisplay();
  });

  state.socket.on('move-error', (data) => {
    audio.error();
    showBroadcast(`⚠️ ${data.message}`);
  });

  state.socket.on('game-over', (data) => {
    state.isGameOver = true;
    state.board = data.board;
    renderBoard();

    const { winner, winnerUsername, winningLine, isDraw, totalMoves } = data;

    if (winningLine && Array.isArray(winningLine)) {
      winningLine.forEach(idx => {
        elements.cells[idx].classList.add('winning-cell');
      });
    }

    if (isDraw) {
      audio.draw();
      openGameOverModal({
        badge: 'STALEMATE',
        icon: '🤝',
        title: "It's a Draw!",
        subtitle: `Well fought battle! Match ended in a draw after ${totalMoves} moves.`,
        winner: 'Draw (Tie)',
        moves: totalMoves
      });
    } else {
      audio.win();
      confetti.launch();

      if (winner === 'X') {
        state.scores.X++;
        elements.playerXScore.textContent = state.scores.X;
      } else if (winner === 'O') {
        state.scores.O++;
        elements.playerOScore.textContent = state.scores.O;
      }

      const isWinnerYou = state.symbol === winner;

      openGameOverModal({
        badge: isWinnerYou ? 'VICTORY' : 'DEFEAT',
        icon: isWinnerYou ? '🏆' : '💀',
        title: isWinnerYou ? 'You Won the Match!' : `${winnerUsername} Won!`,
        subtitle: `Decisive victory by ${winnerUsername} (${winner}) in ${totalMoves} moves.`,
        winner: `${winnerUsername} (${winner})`,
        moves: totalMoves
      });
    }

    fetchMatchHistory();
  });

  state.socket.on('game-reset', (data) => {
    audio.reset();
    state.board = data.board || Array(9).fill(null);
    state.currentTurn = data.currentTurn || 'X';
    state.isGameOver = false;

    elements.cells.forEach(cell => {
      cell.classList.remove('winning-cell');
    });

    renderBoard();
    elements.movesCountDisplay.textContent = '0 / 9';
    updateTurnDisplay();
    closeGameOverModal();

    if (data.resetBy) {
      showBroadcast(`Round was reset by ${data.resetBy}.`);
    }
  });

  state.socket.on('player-disconnected', (data) => {
    audio.error();
    showBroadcast(data.message || 'Opponent disconnected.');
    elements.turnAnnouncer.className = 'turn-banner waiting';
    elements.turnText.textContent = 'Opponent left. Waiting for new challenger...';
  });
}

function renderBoard() {
  state.board.forEach((val, idx) => {
    const cell = elements.cells[idx];
    cell.textContent = val || '';
    cell.classList.remove('cell-x', 'cell-o');

    if (val === 'X') {
      cell.classList.add('cell-x');
      cell.disabled = true;
    } else if (val === 'O') {
      cell.classList.add('cell-o');
      cell.disabled = true;
    } else {
      cell.disabled = state.isGameOver || state.players.length < 2 || state.currentTurn !== state.symbol;
    }
  });
}

function updateTurnDisplay() {
  if (state.players.length < 2) {
    elements.turnAnnouncer.className = 'turn-banner waiting';
    elements.turnText.textContent = 'Waiting for opponent...';
    elements.playerCardX.classList.remove('active-turn');
    elements.playerCardO.classList.remove('active-turn');
    return;
  }

  if (state.isGameOver) {
    elements.turnAnnouncer.className = 'turn-banner waiting';
    elements.turnText.textContent = 'Round Complete';
    elements.playerCardX.classList.remove('active-turn');
    elements.playerCardO.classList.remove('active-turn');
    return;
  }

  if (state.currentTurn === 'X') {
    elements.playerCardX.classList.add('active-turn');
    elements.playerCardO.classList.remove('active-turn');
  } else {
    elements.playerCardO.classList.add('active-turn');
    elements.playerCardX.classList.remove('active-turn');
  }

  const isMyTurn = state.currentTurn === state.symbol;
  if (isMyTurn) {
    elements.turnAnnouncer.className = 'turn-banner your-turn';
    elements.turnText.textContent = `Your Turn (${state.symbol}) — Make a move!`;
  } else {
    elements.turnAnnouncer.className = 'turn-banner opponent-turn';
    elements.turnText.textContent = `Opponent's Turn (${state.currentTurn})...`;
  }
}

function showBroadcast(msg) {
  elements.broadcastMsg.textContent = msg;
  elements.broadcastBar.classList.remove('hidden');
  setTimeout(() => {
    elements.broadcastBar.classList.add('hidden');
  }, 4500);
}

function openGameOverModal({ badge, icon, title, subtitle, winner, moves }) {
  elements.modalBadgeTheme.textContent = badge;
  elements.winnerIcon.textContent = icon;
  elements.modalTitle.textContent = title;
  elements.modalSubtitle.textContent = subtitle;
  elements.modalWinnerName.textContent = winner;
  elements.modalTotalMoves.textContent = moves;
  elements.gameOverModal.classList.remove('hidden');
}

function closeGameOverModal() {
  elements.gameOverModal.classList.add('hidden');
}

async function fetchMatchHistory() {
  elements.historyTableBody.innerHTML = `<tr><td colspan="5" class="table-empty">Fetching records from database...</td></tr>`;

  try {
    const res = await fetch('/api/history');
    const result = await res.json();

    if (!result.success || !result.data || result.data.length === 0) {
      elements.historyTableBody.innerHTML = `<tr><td colspan="5" class="table-empty">No games recorded yet. Play a match to record history!</td></tr>`;
      return;
    }

    elements.historySourceBadge.textContent = `Database Storage: ${result.source === 'mongodb' ? 'MongoDB (Mongoose)' : 'Local Memory Store'}`;

    elements.historyTableBody.innerHTML = result.data.map(game => {
      const date = new Date(game.playedAt || game.createdAt);
      const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      let winnerBadgeClass = 'winner-draw';
      let winnerLabel = 'Draw';

      if (game.winner === 'X') {
        winnerBadgeClass = 'winner-x';
        winnerLabel = `${game.playerX} (X)`;
      } else if (game.winner === 'O') {
        winnerBadgeClass = 'winner-o';
        winnerLabel = `${game.playerO} (O)`;
      }

      return `
        <tr>
          <td>${formattedDate}</td>
          <td><strong>${escapeHtml(game.playerX)}</strong> (X)</td>
          <td><strong>${escapeHtml(game.playerO)}</strong> (O)</td>
          <td><span class="winner-badge-pill ${winnerBadgeClass}">${escapeHtml(winnerLabel)}</span></td>
          <td>${game.totalMoves || 0}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    elements.historyTableBody.innerHTML = `<tr><td colspan="5" class="table-empty">Failed to load history: ${err.message}</td></tr>`;
  }
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

elements.loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  audio.init();
  const username = elements.usernameInput.value.trim();

  if (!username) return;

  elements.loginErrorMsg.classList.add('hidden');
  elements.joinBtn.disabled = true;

  state.socket.emit('user-login', { username });
});

elements.cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const index = parseInt(cell.dataset.index, 10);

    if (!state.isLoggedIn || state.isGameOver || state.players.length < 2) return;
    if (state.currentTurn !== state.symbol) return;
    if (state.board[index] !== null) return;

    state.socket.emit('make-move', {
      index,
      symbol: state.symbol
    });
  });
});

if (elements.resetGameBtn) {
  elements.resetGameBtn.addEventListener('click', () => {
    if (!state.isLoggedIn) return;
    state.socket.emit('reset-game');
  });
}

if (elements.openPlayer2Btn) {
  elements.openPlayer2Btn.addEventListener('click', () => {
    window.open(window.location.href, '_blank');
  });
}

elements.modalResetBtn.addEventListener('click', () => {
  if (!state.isLoggedIn) return;
  state.socket.emit('reset-game');
});

elements.modalCloseBtn.addEventListener('click', () => {
  closeGameOverModal();
});

elements.soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  elements.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
  elements.soundToggleBtn.title = state.soundEnabled ? 'Sound Enabled' : 'Sound Muted';
});

elements.historyToggleBtn.addEventListener('click', () => {
  elements.historyModal.classList.remove('hidden');
  fetchMatchHistory();
});

elements.historyCloseBtn.addEventListener('click', () => {
  elements.historyModal.classList.add('hidden');
});

elements.refreshHistoryBtn.addEventListener('click', () => {
  fetchMatchHistory();
});

elements.gameOverModal.addEventListener('click', (e) => {
  if (e.target === elements.gameOverModal) closeGameOverModal();
});

elements.historyModal.addEventListener('click', (e) => {
  if (e.target === elements.historyModal) elements.historyModal.classList.add('hidden');
});

window.addEventListener('DOMContentLoaded', () => {
  initSocket();
});
