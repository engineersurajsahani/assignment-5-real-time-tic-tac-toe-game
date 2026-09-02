const socket = io();

const activePlayersEl = document.getElementById("activePlayers");

const loginScreen = document.getElementById("loginScreen");
const waitingScreen = document.getElementById("waitingScreen");
const gameScreen = document.getElementById("gameScreen");

const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("usernameInput");
const loginError = document.getElementById("loginError");

const waitingUsername = document.getElementById("waitingUsername");
const waitingSymbol = document.getElementById("waitingSymbol");

const playerXName = document.getElementById("playerXName");
const playerOName = document.getElementById("playerOName");
const playerXTag = document.getElementById("playerXTag");
const playerOTag = document.getElementById("playerOTag");
const turnIndicator = document.getElementById("turnIndicator");
const youAreSymbol = document.getElementById("youAreSymbol");
const boardEl = document.getElementById("board");
const cells = Array.from(document.querySelectorAll(".cell"));

const winnerModal = document.getElementById("winnerModal");
const modalTitle = document.getElementById("modalTitle");
const modalMessage = document.getElementById("modalMessage");

const historyList = document.getElementById("historyList");

let mySymbol = null;
let myUsername = null;

function symbolEmoji(symbol) {
  if (symbol === "X") return "❌";
  if (symbol === "O") return "⭕";
  return symbol;
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;
  loginError.textContent = "";
  socket.emit("user-login", { username });
});

socket.on("login-success", ({ username, symbol }) => {
  mySymbol = symbol;
  myUsername = username;
  loginError.textContent = "";

  waitingUsername.textContent = username;
  waitingSymbol.textContent = symbolEmoji(symbol);
  youAreSymbol.textContent = symbolEmoji(symbol);

  showScreen("waiting");
});

socket.on("login-error", ({ message }) => {
  loginError.textContent = message;
});

socket.on("players-update", ({ players }) => {
  activePlayersEl.textContent = `Active players: ${players.length}/2`;

  const px = players.find((p) => p.symbol === "X");
  const po = players.find((p) => p.symbol === "O");
  playerXName.textContent = px ? px.username : "—";
  playerOName.textContent = po ? po.username : "—";
});

socket.on("game-start", ({ board, currentTurn, players }) => {
  renderBoard(board);
  updateTurnUI(currentTurn);

  const px = players.find((p) => p.symbol === "X");
  const po = players.find((p) => p.symbol === "O");
  playerXName.textContent = px ? px.username : "—";
  playerOName.textContent = po ? po.username : "—";

  showScreen("game");
});

socket.on("move-made", ({ board, nextTurn }) => {
  renderBoard(board);
  if (nextTurn) updateTurnUI(nextTurn);
});

socket.on("game-over", ({ winner, winnerUsername }) => {
  showWinnerModal(winner, winnerUsername);
  loadHistory();
});

socket.on("game-reset", ({ message }) => {
  mySymbol = null;
  myUsername = null;
  resetBoardUI();
  hideWinnerModal();
  loginError.textContent = message || "";
  usernameInput.value = "";
  showScreen("login");
});

cells.forEach((cell) => {
  cell.addEventListener("click", () => {
    const index = Number(cell.dataset.index);
    if (cell.classList.contains("taken")) return;
    socket.emit("make-move", { index });
  });
});

function renderBoard(board) {
  board.forEach((value, i) => {
    const cell = cells[i];
    cell.textContent = value ? symbolEmoji(value) : "";
    cell.classList.remove("x", "o", "taken");
    if (value) {
      cell.classList.add(value.toLowerCase(), "taken");
    }
  });
}

function resetBoardUI() {
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.classList.remove("x", "o", "taken");
  });
  playerXName.textContent = "—";
  playerOName.textContent = "—";
  activePlayersEl.textContent = "Active players: 0/2";
}

function updateTurnUI(currentTurn) {
  playerXTag.classList.toggle("active-turn", currentTurn === "X");
  playerOTag.classList.toggle("active-turn", currentTurn === "O");

  if (mySymbol) {
    turnIndicator.textContent = currentTurn === mySymbol ? "Your turn" : "Opponent's turn";
  } else {
    turnIndicator.textContent = `${symbolEmoji(currentTurn)}'s turn`;
  }
}

function showScreen(name) {
  loginScreen.classList.add("hidden");
  waitingScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");

  if (name === "login") loginScreen.classList.remove("hidden");
  if (name === "waiting") waitingScreen.classList.remove("hidden");
  if (name === "game") gameScreen.classList.remove("hidden");
}

function showWinnerModal(winner, winnerUsername) {
  if (winner === "Draw") {
    modalTitle.textContent = "It's a Draw!";
    modalMessage.textContent = "Nobody wins this time.";
  } else {
    modalTitle.textContent = "We have a winner!";
    modalMessage.textContent = `${winnerUsername || winner} wins as ${symbolEmoji(winner)}!`;
  }
  winnerModal.classList.remove("hidden");
}

function hideWinnerModal() {
  winnerModal.classList.add("hidden");
}

async function loadHistory() {
  try {
    const res = await fetch("/api/history");
    const data = await res.json();
    renderHistory(data.history || []);
  } catch (err) {
    console.error("Failed to load history:", err);
  }
}

function renderHistory(history) {
  if (!history.length) {
    historyList.innerHTML = `<p class="muted">No games played yet.</p>`;
    return;
  }

  historyList.innerHTML = history
    .map((game) => {
      const winnerLabel =
        game.winner === "Draw" ? "Draw" : `${symbolEmoji(game.winner)} won`;
      return `
        <div class="history-item">
          <span>${game.playerX} (${symbolEmoji("X")}) vs ${game.playerO} (${symbolEmoji("O")})</span>
          <span class="winner-tag">${winnerLabel}</span>
        </div>
      `;
    })
    .join("");
}

loadHistory();
