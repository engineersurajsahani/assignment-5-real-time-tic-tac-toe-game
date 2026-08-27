const socket = io();

// DOM Elements
const loginModal = document.getElementById('login-modal');
const gameArea = document.getElementById('game-area');
const usernameInput = document.getElementById('username-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const connectionStatus = document.getElementById('connection-status');
const playersCountBadge = document.getElementById('players-count');

const playerXName = document.getElementById('player-x-name');
const playerOName = document.getElementById('player-o-name');
const playerXCard = document.getElementById('player-x-card');
const playerOCard = document.getElementById('player-o-card');

const turnIndicator = document.getElementById('turn-indicator');
const currentTurnSymbolSpan = document.getElementById('current-turn-symbol');

const boardElement = document.getElementById('board');
const cells = document.querySelectorAll('.cell');
const boardOverlay = document.getElementById('board-overlay');
const overlayText = document.getElementById('overlay-text');

const gameOverModal = document.getElementById('game-over-modal');
const winnerAnnouncement = document.getElementById('winner-announcement');
const resetBtn = document.getElementById('reset-btn');

// State
let myUsername = '';
let mySymbol = '';
let isGameActive = false;

// --- Event Listeners ---
loginBtn.addEventListener('click', attemptLogin);
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') attemptLogin();
});

cells.forEach(cell => {
    cell.addEventListener('click', (e) => {
        const index = e.target.getAttribute('data-index');
        if (isGameActive && mySymbol === currentTurnSymbolSpan.textContent) {
            socket.emit('make-move', { index, symbol: mySymbol });
        }
    });
});

resetBtn.addEventListener('click', () => {
    socket.emit('reset-game');
});

// --- Functions ---
function attemptLogin() {
    const username = usernameInput.value.trim();
    if (!username) {
        loginError.textContent = 'Please enter a username.';
        return;
    }
    socket.emit('user-login', username);
}

function updateBoard(boardArray) {
    cells.forEach((cell, index) => {
        cell.textContent = boardArray[index] || '';
        cell.className = 'cell'; // reset classes
        if (boardArray[index]) {
            cell.classList.add(boardArray[index].toLowerCase()); // adds 'x' or 'o' class for coloring
        }
    });
}

function updateTurnUI(currentTurn) {
    currentTurnSymbolSpan.textContent = currentTurn;
    currentTurnSymbolSpan.className = 'highlight';
    if (currentTurn === 'X') {
        currentTurnSymbolSpan.classList.add('x-turn');
        playerXCard.classList.add('active-turn');
        playerOCard.classList.remove('active-turn');
    } else {
        currentTurnSymbolSpan.classList.add('o-turn');
        playerOCard.classList.add('active-turn');
        playerXCard.classList.remove('active-turn');
    }
}

// --- Socket Events ---
socket.on('connect', () => {
    connectionStatus.textContent = 'Connected';
    connectionStatus.className = 'status-badge connected';
});

socket.on('disconnect', () => {
    connectionStatus.textContent = 'Disconnected';
    connectionStatus.className = 'status-badge connecting';
});

socket.on('login-success', (data) => {
    myUsername = data.username;
    mySymbol = data.symbol;
    loginModal.classList.remove('active');
    gameArea.classList.remove('hidden');
});

socket.on('login-error', (msg) => {
    loginError.textContent = msg;
});

socket.on('players-update', (players) => {
    playersCountBadge.textContent = `Players: ${players.length}/2`;
    
    // Reset names
    playerXName.textContent = 'Waiting...';
    playerOName.textContent = 'Waiting...';

    players.forEach(p => {
        if (p.symbol === 'X') playerXName.textContent = p.username + (p.username === myUsername ? ' (You)' : '');
        if (p.symbol === 'O') playerOName.textContent = p.username + (p.username === myUsername ? ' (You)' : '');
    });

    if (players.length < 2) {
        boardOverlay.classList.remove('hidden');
        overlayText.textContent = 'Waiting for Player 2...';
        boardElement.classList.add('disabled');
        turnIndicator.classList.add('hidden');
    }
});

socket.on('game-start', (data) => {
    isGameActive = true;
    boardOverlay.classList.add('hidden');
    boardElement.classList.remove('disabled');
    turnIndicator.classList.remove('hidden');
    updateTurnUI('X');
    updateBoard(Array(9).fill(null));
    gameOverModal.classList.remove('active');
});

socket.on('move-made', (data) => {
    updateBoard(data.board);
});

socket.on('turn-update', (currentTurn) => {
    updateTurnUI(currentTurn);
});

socket.on('game-over', (data) => {
    isGameActive = false;
    boardElement.classList.add('disabled');
    
    if (data.draw) {
        winnerAnnouncement.textContent = "🤝 It's a Draw!";
    } else {
        winnerAnnouncement.textContent = `🎉 ${data.winner} Wins!`;
    }
    
    setTimeout(() => {
        gameOverModal.classList.add('active');
    }, 1000);
});

socket.on('game-reset', () => {
    gameOverModal.classList.remove('active');
    updateBoard(Array(9).fill(null));
});

socket.on('player-disconnected', () => {
    isGameActive = false;
    gameOverModal.classList.remove('active');
    boardOverlay.classList.remove('hidden');
    overlayText.textContent = 'Player disconnected. Waiting...';
    boardElement.classList.add('disabled');
});
