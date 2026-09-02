const socket = io();

const statusEl = document.getElementById('status');
const loginBox = document.getElementById('loginBox');
const gameBox = document.getElementById('gameBox');
const usernameInput = document.getElementById('usernameInput');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');
const turnText = document.getElementById('turnText');
const playersText = document.getElementById('playersText');
const board = document.getElementById('board');
const cells = document.querySelectorAll('.cell');
const resetBtn = document.getElementById('resetBtn');
const winnerModal = document.getElementById('winnerModal');
const winnerText = document.getElementById('winnerText');
const closeModalBtn = document.getElementById('closeModalBtn');
const historyList = document.getElementById('historyList');

let mySymbol = null;
let myTurn = false;

socket.on('connect', () => {
    statusEl.textContent = 'Connected';
});

socket.on('disconnect', () => {
    statusEl.textContent = 'Disconnected';
});

loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (!username) {
        loginError.textContent = 'Please enter a username';
        return;
    }
    socket.emit('user-login', { username });
});

socket.on('login-success', (data) => {
    mySymbol = data.symbol;
    loginBox.classList.add('hidden');
    gameBox.classList.remove('hidden');
    loadHistory();
});

socket.on('login-error', (data) => {
    loginError.textContent = data.message;
});

socket.on('players-update', (players) => {
    playersText.textContent = `Players: ${players.length}/2`;
});

socket.on('game-start', () => {
    turnText.textContent = mySymbol === 'X' ? 'Your turn' : "Opponent's turn";
    myTurn = mySymbol === 'X';
});

cells.forEach((cell) => {
    cell.addEventListener('click', () => {
        const index = cell.getAttribute('data-index');
        if (!myTurn || cell.textContent !== '') {
            return;
        }
        socket.emit('make-move', { index: Number(index), symbol: mySymbol });
    });
});

socket.on('move-made', (data) => {
    const cell = document.querySelector(`.cell[data-index="${data.index}"]`);
    cell.textContent = data.symbol;

    myTurn = data.symbol !== mySymbol;
    turnText.textContent = myTurn ? 'Your turn' : "Opponent's turn";
});

socket.on('game-over', (data) => {
    winnerText.textContent = data.winner === 'Draw' ? "It's a draw!" : `${data.winner} wins!`;
    winnerModal.classList.remove('hidden');
});

closeModalBtn.addEventListener('click', () => {
    winnerModal.classList.add('hidden');
});

socket.on('game-reset', () => {
    cells.forEach((cell) => {
        cell.textContent = '';
    });
    loginBox.classList.remove('hidden');
    gameBox.classList.add('hidden');
    winnerModal.classList.add('hidden');
    usernameInput.value = '';
    loginError.textContent = '';
    mySymbol = null;
    myTurn = false;
    loadHistory();
});

resetBtn.addEventListener('click', () => {
    socket.emit('reset-game');
});

const loadHistory = () => {
    fetch('/api/history')
        .then((res) => res.json())
        .then((games) => {
            historyList.innerHTML = '';
            games.forEach((game) => {
                const li = document.createElement('li');
                li.textContent = `${game.playerX} (X) vs ${game.playerO} (O) - Winner: ${game.winner}`;
                historyList.appendChild(li);
            });
        });
};
