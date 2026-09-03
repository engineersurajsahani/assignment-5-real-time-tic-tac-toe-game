const socket = io();

const connectionStatus = document.getElementById("connection-status");
const loginSection = document.getElementById("login-section");
const gameSection = document.getElementById("game-section");
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const loginError = document.getElementById("login-error");

const playerCount = document.getElementById("player-count");
const playerX = document.getElementById("player-x");
const playerO = document.getElementById("player-o");
const turnDisplay = document.getElementById("turn-display");

const cells = document.querySelectorAll(".cell");
const resetButton = document.getElementById("reset-button");

const winnerModal = document.getElementById("winner-modal");
const winnerMessage = document.getElementById("winner-message");
const playAgainButton = document.getElementById("play-again-button");

const historyList = document.getElementById("history-list");

let currentPlayer = null;
let currentSymbol = null;
let board = Array(9).fill(null);
let currentTurn = "X";
let gameStarted = false;
let gameOver = false;

socket.on("connect", () => {
  connectionStatus.textContent = "Connected";
  connectionStatus.className = "status connected";
  loadGameHistory();
});

socket.on("disconnect", () => {
  connectionStatus.textContent = "Disconnected";
  connectionStatus.className = "status disconnected";
  gameStarted = false;
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();

  if (!username) {
    loginError.textContent = "Username is required";
    return;
  }

  loginError.textContent = "";

  socket.emit("user-login", username);
});

socket.on("login-success", (player) => {
  currentPlayer = player.username;
  currentSymbol = player.symbol;

  loginSection.classList.add("hidden");
  gameSection.classList.remove("hidden");

  updateTurnDisplay();
});

socket.on("login-error", (data) => {
  loginError.textContent = data.message;
});

socket.on("players-update", (players) => {
  playerCount.textContent = players.length;

  playerX.querySelector(".player-name").textContent = "Player X";
  playerO.querySelector(".player-name").textContent = "Player O";

  const xPlayer = players.find((player) => player.symbol === "X");
  const oPlayer = players.find((player) => player.symbol === "O");

  if (xPlayer) {
    playerX.querySelector(".player-name").textContent = xPlayer.username;
  }

  if (oPlayer) {
    playerO.querySelector(".player-name").textContent = oPlayer.username;
  }

  if (players.length === 0) {
    currentPlayer = null;
    currentSymbol = null;
    gameStarted = false;
    gameOver = false;
    board = Array(9).fill(null);
    currentTurn = "X";

    usernameInput.value = "";
    loginError.textContent = "";

    loginSection.classList.remove("hidden");
    gameSection.classList.add("hidden");

    winnerModal.classList.add("hidden");

    updateBoard();
  }
});

socket.on("game-start", (data) => {
  if (data.currentTurn) {
    currentTurn = data.currentTurn;
  }

  gameStarted = true;
  gameOver = false;

  updateTurnDisplay();
  updateBoard();
});

socket.on("move-made", (data) => {
  board[data.index] = data.symbol;

  updateBoard();
});

socket.on("game-over", async (data) => {
  gameOver = true;
  gameStarted = false;

  if (data.winner === "draw") {
    winnerMessage.textContent = "It's a Draw!";
  } else {
    const winnerPlayer = data.winner === "X"
      ? playerX.querySelector(".player-name").textContent
      : playerO.querySelector(".player-name").textContent;

    winnerMessage.textContent = `${winnerPlayer} wins!`;
  }

  winnerModal.classList.remove("hidden");
  turnDisplay.textContent = data.message;

  await loadGameHistory();
});

socket.on("game-reset", (data) => {
  board = data.board || Array(9).fill(null);
  currentTurn = data.currentTurn || "X";

  gameOver = false;

  winnerModal.classList.add("hidden");

  updateBoard();
  updateTurnDisplay();
});

cells.forEach((cell) => {
  cell.addEventListener("click", () => {
    if (!currentPlayer || !currentSymbol) {
      return;
    }

    if (!gameStarted || gameOver) {
      return;
    }

    const index = Number(cell.dataset.index);

    if (board[index] !== null) {
      return;
    }

    if (currentSymbol !== currentTurn) {
      return;
    }

    socket.emit("make-move", {
      index,
      symbol: currentSymbol
    });
  });
});

resetButton.addEventListener("click", () => {
  socket.emit("reset-game");
});

playAgainButton.addEventListener("click", () => {
  socket.emit("reset-game");
});

async function loadGameHistory() {
  try {
    const response = await fetch("/history");

    if (!response.ok) {
      throw new Error("Failed to load game history");
    }

    const games = await response.json();

    historyList.innerHTML = "";

    games.forEach((game) => {
      addHistoryItem(game);
    });
  } catch (error) {
    historyList.innerHTML = "<p>Unable to load game history.</p>";
  }
}

function updateBoard() {
  cells.forEach((cell, index) => {
    cell.textContent = board[index] || "";
    cell.disabled = board[index] !== null || gameOver;
  });
}

function updateTurnDisplay() {
  if (!gameStarted) {
    if (currentSymbol) {
      turnDisplay.textContent = "Waiting for another player...";
    } else {
      turnDisplay.textContent = "Waiting for players...";
    }

    return;
  }

  if (currentSymbol === currentTurn) {
    turnDisplay.textContent = `Your turn (${currentTurn})`;
  } else {
    turnDisplay.textContent = `Opponent's turn (${currentTurn})`;
  }
}

function addHistoryItem(game) {
  const item = document.createElement("div");

  item.className = "history-item";

  const playedAt = new Date(game.played_at).toLocaleString();

  item.innerHTML = `
    <strong>${game.player_x} (X) vs ${game.player_o} (O)</strong>
    <br>
    Winner: ${game.winner}
    <br>
    Moves: ${game.total_moves}
    <br>
    Date: ${playedAt}
  `;

  historyList.appendChild(item);
}