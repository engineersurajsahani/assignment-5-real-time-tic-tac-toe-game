const socket = io();

let myUsername = '';
let mySymbol = '';
let gameActive = false;

const loginScreen = document.getElementById('login-screen');
const gameScreen = document.getElementById('game-screen');
const usernameInput = document.getElementById('username-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const connectionStatus = document.getElementById('connection-status');
const statusText = connectionStatus.querySelector('.status-text');

const playerXName = document.getElementById('player-x-name');
const playerOName = document.getElementById('player-o-name');
const playerXCard = document.getElementById('player-x-card');
const playerOCard = document.getElementById('player-o-card');
const playersCount = document.getElementById('players-count');
const turnText = document.getElementById('turn-text');
const turnIndicator = document.getElementById('turn-indicator');
const gameBoard = document.getElementById('game-board');
const cells = document.querySelectorAll('.cell');
const historyBody = document.getElementById('history-body');

const gameModal = document.getElementById('game-modal');
const modalIcon = document.getElementById('modal-icon');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalSub = document.getElementById('modal-sub');

function showLoginError(msg) {
    loginError.textContent = msg;
    loginError.classList.add('visible');
}

function hideLoginError() {
    loginError.classList.remove('visible');
}

function showLoginScreen() {
    loginScreen.classList.add('active');
    gameScreen.classList.remove('active');
    myUsername = '';
    mySymbol = '';
    gameActive = false;
    usernameInput.value = '';
    resetBoardUI();
    playerXName.textContent = 'Waiting...';
    playerOName.textContent = 'Waiting...';
    playersCount.textContent = '0/2';
    turnText.textContent = 'Waiting for players...';
    turnText.className = 'turn-text';
    playerXCard.classList.remove('active-turn', 'x-active');
    playerOCard.classList.remove('active-turn', 'o-active');
    loginBtn.disabled = false;
}

function showGameScreen() {
    loginScreen.classList.remove('active');
    gameScreen.classList.add('active');
}

function resetBoardUI() {
    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell';
    });
}

function updateConnectionStatus(connected) {
    if (connected) {
        connectionStatus.className = 'connection-status connected';
        statusText.textContent = 'Connected';
    } else {
        connectionStatus.className = 'connection-status disconnected';
        statusText.textContent = 'Disconnected';
    }
}

function loadHistory() {
    fetch('/api/history')
        .then(res => res.json())
        .then(data => {
            historyBody.innerHTML = '';
            if (data.length === 0) {
                historyBody.innerHTML = '<tr><td colspan="5" class="no-history">No games played yet.</td></tr>';
                return;
            }
            data.forEach(game => {
                const row = document.createElement('tr');
                const date = new Date(game.playedAt);
                const dateStr = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

                let resultText = '';
                let resultClass = '';
                if (game.result === 'X_WON') {
                    resultText = `${game.playerX} Won`;
                    resultClass = 'result-x';
                } else if (game.result === 'O_WON') {
                    resultText = `${game.playerO} Won`;
                    resultClass = 'result-o';
                } else {
                    resultText = 'Draw';
                    resultClass = 'result-draw';
                }

                row.innerHTML = `
                    <td>${game.playerX}</td>
                    <td>${game.playerO}</td>
                    <td class="${resultClass}">${resultText}</td>
                    <td>${game.totalMoves}</td>
                    <td>${dateStr}</td>
                `;
                historyBody.appendChild(row);
            });
        })
        .catch(err => {
            console.error('Error loading history:', err);
            historyBody.innerHTML = '<tr><td colspan="5" class="no-history">Failed to load history.</td></tr>';
        });
}

function updateTurnIndicator(currentTurn) {
    if (!gameActive) {
        turnText.textContent = 'Waiting for players...';
        turnText.className = 'turn-text';
        return;
    }

    if (currentTurn === mySymbol) {
        turnText.textContent = 'Your Turn';
        turnText.className = 'turn-text your-turn';
    } else {
        turnText.textContent = `${currentTurn}'s Turn`;
        turnText.className = `turn-text ${currentTurn.toLowerCase()}-turn`;
    }
}

function updatePlayerCards(players, currentTurn) {
    playerXCard.classList.remove('active-turn', 'x-active');
    playerOCard.classList.remove('active-turn', 'o-active');

    let hasX = false;
    let hasO = false;

    players.forEach(p => {
        if (p.symbol === 'X') {
            playerXName.textContent = p.username;
            hasX = true;
        } else if (p.symbol === 'O') {
            playerOName.textContent = p.username;
            hasO = true;
        }
    });

    if (!hasX) playerXName.textContent = 'Waiting...';
    if (!hasO) playerOName.textContent = 'Waiting...';

    if (currentTurn === 'X' && hasX) {
        playerXCard.classList.add('active-turn', 'x-active');
    } else if (currentTurn === 'O' && hasO) {
        playerOCard.classList.add('active-turn', 'o-active');
    }

    playersCount.textContent = `${players.length}/2`;
}

function showModal(icon, title, titleClass, message, sub) {
    modalIcon.textContent = icon;
    modalTitle.textContent = title;
    modalTitle.className = `modal-title ${titleClass}`;
    modalMessage.textContent = message;
    modalSub.textContent = sub || '';
    gameModal.classList.add('active');
}

function hideModal() {
    gameModal.classList.remove('active');
}

// Login
loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    hideLoginError();

    if (!username) {
        showLoginError('Username cannot be empty.');
        return;
    }

    if (username.length > 20) {
        showLoginError('Username must be 20 characters or less.');
        return;
    }

    loginBtn.disabled = true;
    myUsername = username;
    socket.emit('user-login', { username });
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginBtn.click();
    }
});

// Board clicks
cells.forEach(cell => {
    cell.addEventListener('click', () => {
        if (!gameActive || cell.classList.contains('taken') || cell.classList.contains('disabled')) {
            return;
        }

        const index = parseInt(cell.getAttribute('data-index'));
        socket.emit('make-move', { index });
    });
});

// Socket events
socket.on('connect', () => {
    updateConnectionStatus(true);
    if (myUsername) {
        socket.emit('user-login', { username: myUsername });
    }
});

socket.on('disconnect', () => {
    updateConnectionStatus(false);
});

socket.on('login-success', (data) => {
    myUsername = data.username;
    mySymbol = data.symbol;
    hideLoginError();
    showGameScreen();
    loadHistory();
    updatePlayerCards(data.players, null);
    turnText.textContent = 'Waiting for another player...';
    turnText.className = 'turn-text';
});

socket.on('login-error', (data) => {
    showLoginError(data.message);
    loginBtn.disabled = false;
});

socket.on('players-update', (data) => {
    updatePlayerCards(data.players, null);

    if (data.gameStarted) {
        gameActive = true;
    }
});

socket.on('game-start', (data) => {
    gameActive = true;
    updatePlayerCards(data.players, data.currentTurn);
    updateTurnIndicator(data.currentTurn);
    resetBoardUI();
});

socket.on('move-made', (data) => {
    const { board, moveIndex, symbol, currentTurn } = data;

    cells.forEach((cell, i) => {
        if (board[i] === 'X') {
            cell.textContent = 'X';
            cell.className = 'cell taken x-cell';
        } else if (board[i] === 'O') {
            cell.textContent = 'O';
            cell.className = 'cell taken o-cell';
        }
    });

    if (moveIndex !== undefined && moveIndex !== null) {
        const movedCell = cells[moveIndex];
        if (movedCell) {
            movedCell.classList.add('appear');
            setTimeout(() => movedCell.classList.remove('appear'), 300);
        }
    }

    if (currentTurn) {
        updateTurnIndicator(currentTurn);

        cells.forEach(cell => {
            if (!cell.classList.contains('taken')) {
                cell.classList.remove('disabled');
            }
        });
    } else {
        cells.forEach(cell => cell.classList.add('disabled'));
    }
});

socket.on('move-rejected', (data) => {
    console.warn('Move rejected:', data.message);
});

socket.on('game-over', (data) => {
    gameActive = false;
    cells.forEach(cell => cell.classList.add('disabled'));

    if (data.winningCells && data.winningCells.length > 0) {
        data.winningCells.forEach(index => {
            cells[index].classList.add('winning-cell');
        });
    }

    setTimeout(() => {
        if (data.draw) {
            showModal(
                '',
                'Game Draw!',
                'draw-title',
                'Nobody won this round.',
                'The game will reset shortly...'
            );
        } else if (data.disconnected) {
            showModal(
                '',
                'Player Disconnected!',
                'draw-title',
                `${data.disconnectedPlayer} left the game.`,
                `${data.winner} wins by default. Resetting shortly...`
            );
        } else {
            const symbolEmoji = data.winnerSymbol === 'X' ? 'X' : 'O';
            showModal(
                symbolEmoji,
                'Winner!',
                'winner-title',
                `${data.winner} wins the game!`,
                data.winnerSymbol
            );
        }
    }, 500);
});

socket.on('game-reset', () => {
    hideModal();
    setTimeout(() => {
        showLoginScreen();
    }, 500);
});

socket.on('player-disconnected', (data) => {
    console.log(data.message);
});

// Connect
updateConnectionStatus(socket.connected);
