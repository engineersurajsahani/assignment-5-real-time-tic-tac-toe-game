const socket = io();

const landing = document.getElementById("landing");
const appShell = document.getElementById("appShell");
const enterGridBtn = document.getElementById("enterGridBtn");

const loginScreen = document.getElementById("loginScreen");
const gameView = document.getElementById("gameView");

const usernameInput = document.getElementById("usernameInput");
const loginBtn = document.getElementById("loginBtn");
const loginMessage = document.getElementById("loginMessage");

const playerXName = document.getElementById("playerXName");
const playerOName = document.getElementById("playerOName");

const status = document.getElementById("status");

const resetBtn = document.getElementById("resetBtn");
const cells = document.querySelectorAll(".cell");
const board = document.getElementById("board");

let mySymbol = null;
let turn = null;
let gameStarted = false;
let gameOver = false;
let players = [];

enterGridBtn.addEventListener("click", () => {
    landing.classList.add("hidden");
    appShell.classList.remove("hidden");
    usernameInput.focus();
});

loginBtn.addEventListener("click", login);

usernameInput.addEventListener("keydown", e => {
    if (e.key === "Enter") login();
});

function login() {
    const username = usernameInput.value.trim();

    if (!username) {
        loginMessage.textContent = "Please enter a username";
        return;
    }

    socket.emit("user-login", username);
}

socket.on("login-success", data => {
    mySymbol = data.symbol;

    loginScreen.classList.add("hidden");
    gameView.classList.remove("hidden");

    loginMessage.textContent = "";

    updateYouBadge();
});

socket.on("login-error", data => {
    loginMessage.textContent = data.message;
});

socket.on("players-update", data => {

    players = data.players;

    playerXName.textContent = "Waiting";
    playerOName.textContent = "Waiting";

    players.forEach(player => {

        if (player.symbol === "X")
            playerXName.textContent = player.username;

        if (player.symbol === "O")
            playerOName.textContent = player.username;
    });

    updateYouBadge();

    if (players.length < 2) {
        status.textContent = "Waiting for another player...";
        status.classList.remove("status-win");
    }
});

socket.on("game-start", data => {

    gameStarted = true;
    gameOver = false;
    turn = data.turn;
    players = data.players;

    clearWinCells();
    status.classList.remove("status-win");

    playerXName.textContent =
        players.find(p => p.symbol === "X")?.username || "Waiting";

    playerOName.textContent =
        players.find(p => p.symbol === "O")?.username || "Waiting";

    updateYouBadge();
    renderBoard(data.board);
    updateStatus();
});

socket.on("move-made", data => {

    turn = data.turn;

    renderBoard(data.board);

    if (!gameOver)
        updateStatus();
});

socket.on("game-over", data => {

    gameOver = true;

    renderBoard(data.board);

    if (data.winner === "Draw") {

        status.textContent = "It's a draw";

    } else {

        status.textContent = `${data.winnerName} wins!`;
        status.classList.add("status-win");

        popWinningCells(data.winningPattern);
    }
});

cells.forEach(cell => {

    cell.addEventListener("click", () => {

        if (!gameStarted || gameOver || !mySymbol)
            return;

        if (turn !== mySymbol) {

            status.textContent =
                "It's not your turn!";

            return;
        }

        socket.emit("make-move", {
            index: Number(cell.dataset.index),
            symbol: mySymbol
        });
    });
});

resetBtn.addEventListener("click", () => {
    socket.emit("reset-game");
});

socket.on("game-reset", () => {

    mySymbol = null;
    turn = null;
    gameStarted = false;
    gameOver = false;

    gameView.classList.add("hidden");
    loginScreen.classList.remove("hidden");

    usernameInput.value = "";

    loginMessage.textContent =
        "Game reset. Please login again.";

    playerXName.textContent = "Waiting";
    playerOName.textContent = "Waiting";

    playerXName.classList.remove("you");
    playerOName.classList.remove("you");

    status.textContent =
        "Waiting for another player...";
    status.classList.remove("status-win");

    clearWinCells();

    renderBoard(Array(9).fill(""));
});

function renderBoard(board) {

    cells.forEach((cell, index) => {

        cell.textContent = board[index] || "";

        cell.classList.remove("x", "o");

        if (board[index] === "X")
            cell.classList.add("x");

        if (board[index] === "O")
            cell.classList.add("o");

        cell.disabled =
            !gameStarted ||
            gameOver ||
            board[index] !== "";
    });
}

function updateStatus() {

    if (!gameStarted) {

        status.textContent =
            "Waiting for another player...";

        return;
    }

    if (gameOver)
        return;

    const name = getPlayerName(turn);

    status.textContent =
        `${name}'s turn`;
}

function getPlayerName(symbol) {

    const player = players.find(
        player => player.symbol === symbol
    );

    return player ? player.username : symbol;
}

function updateYouBadge() {

    playerXName.classList.remove("you");
    playerOName.classList.remove("you");

    if (mySymbol === "X")
        playerXName.classList.add("you");

    if (mySymbol === "O")
        playerOName.classList.add("you");
}

function popWinningCells(pattern) {

    if (!pattern)
        return;

    board.classList.add("win-flash");

    pattern.forEach(index => {
        cells[index].classList.add("win-cell");
    });
}

function clearWinCells() {

    board.classList.remove("win-flash");

    cells.forEach(cell => {
        cell.classList.remove("win-cell");
    });
}

renderBoard(Array(9).fill(""));