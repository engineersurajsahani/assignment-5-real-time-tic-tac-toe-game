const path = require("path");
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const { connectDB, saveGameHistory, getGameHistory } = require("./mongoClient");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let players = {};
let board = Array(9).fill(null);
let currentTurn = "X";
let gameActive = false;
let moveCount = 0;

const WIN_COMBOS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(b) {
  for (const [a, c, d] of WIN_COMBOS) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return b[a];
    }
  }
  return null;
}

function isDraw(b) {
  return b.every((cell) => cell !== null);
}

function getPlayersList() {
  return Object.values(players).map((p) => ({
    username: p.username,
    symbol: p.symbol,
  }));
}

function getPlayerBySymbol(symbol) {
  return Object.values(players).find((p) => p.symbol === symbol);
}

function resetBoardState() {
  board = Array(9).fill(null);
  currentTurn = "X";
  moveCount = 0;
  gameActive = Object.keys(players).length === 2;
}

function fullReset() {
  players = {};
  board = Array(9).fill(null);
  currentTurn = "X";
  gameActive = false;
  moveCount = 0;
}

app.get("/api/history", async (req, res) => {
  const history = await getGameHistory(20);
  res.json({ history });
});

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);

  socket.on("user-login", ({ username }) => {
    username = (username || "").trim();

    if (!username) {
      socket.emit("login-error", { message: "Username cannot be empty." });
      return;
    }

    if (Object.keys(players).length >= 2) {
      socket.emit("login-error", { message: "Game is full. Only 2 players allowed." });
      return;
    }

    const nameTaken = Object.values(players).some(
      (p) => p.username.toLowerCase() === username.toLowerCase()
    );
    if (nameTaken) {
      socket.emit("login-error", { message: "That username is already in this game." });
      return;
    }

    const symbol = Object.keys(players).length === 0 ? "X" : "O";
    players[socket.id] = { username, symbol };

    socket.emit("login-success", { username, symbol });
    io.emit("players-update", { players: getPlayersList() });

    if (Object.keys(players).length === 2) {
      resetBoardState();
      gameActive = true;
      io.emit("game-start", {
        board,
        currentTurn,
        players: getPlayersList(),
      });
    }

    console.log(`[login] ${username} joined as ${symbol}`);
  });

  socket.on("make-move", ({ index }) => {
    const player = players[socket.id];

    if (!player || !gameActive) return;
    if (player.symbol !== currentTurn) return;
    if (index < 0 || index > 8 || board[index] !== null) return;

    board[index] = player.symbol;
    moveCount++;

    const winnerSymbol = checkWinner(board);
    const draw = !winnerSymbol && isDraw(board);
    const nextTurn = currentTurn === "X" ? "O" : "X";

    io.emit("move-made", {
      index,
      symbol: player.symbol,
      board,
      nextTurn: winnerSymbol || draw ? null : nextTurn,
    });

    if (winnerSymbol || draw) {
      gameActive = false;
      const playerX = getPlayerBySymbol("X");
      const playerO = getPlayerBySymbol("O");

      io.emit("game-over", {
        winner: winnerSymbol || "Draw",
        board,
        totalMoves: moveCount,
        winnerUsername: winnerSymbol ? getPlayerBySymbol(winnerSymbol)?.username : null,
      });

      saveGameHistory({
        playerX: playerX ? playerX.username : "Unknown",
        playerO: playerO ? playerO.username : "Unknown",
        winner: winnerSymbol || "Draw",
        totalMoves: moveCount,
      });

      setTimeout(() => {
        fullReset();
        io.emit("game-reset", { message: "Game over. Please log in again to start a new game." });
      }, 4000);
    } else {
      currentTurn = nextTurn;
    }
  });

  socket.on("reset-game", () => {
    fullReset();
    io.emit("game-reset", { message: "Game was reset. Please log in again." });
  });

  socket.on("disconnect", () => {
    const disconnected = players[socket.id];
    if (disconnected) {
      console.log(`[disconnect] ${disconnected.username} left`);
      delete players[socket.id];

      fullReset();
      io.emit("game-reset", {
        message: `${disconnected.username} disconnected. Please log in again.`,
      });
    } else {
      console.log(`[disconnect] ${socket.id}`);
    }
  });
});

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
