const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 4000;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

app.get("/history", async (req, res) => {
  const { data, error } = await supabase
    .from("game_history")
    .select("*")
    .order("played_at", { ascending: false });

  if (error) {
    console.error("Error fetching game history:", error);
    return res.status(500).json({
      message: "Failed to fetch game history"
    });
  }

  res.json(data);
});

let players = [];
let board = Array(9).fill(null);
let currentTurn = "X";
let gameStarted = false;
let gameOver = false;
let totalMoves = 0;

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("user-login", (username) => {
    if (!username || !username.trim()) {
      socket.emit("login-error", {
        message: "Username is required"
      });
      return;
    }

    if (players.some((player) => player.id === socket.id)) {
      socket.emit("login-error", {
        message: "You are already logged in."
      });
      return;
    }

    if (players.length >= 2) {
      socket.emit("login-error", {
        message: "Game is full. Only 2 players are allowed."
      });
      return;
    }

    const symbol = players.length === 0 ? "X" : "O";

    const player = {
      id: socket.id,
      username: username.trim(),
      symbol
    };

    players.push(player);

    socket.emit("login-success", {
      username: player.username,
      symbol: player.symbol
    });

    io.emit("players-update", players);

    if (players.length === 2) {
      board = Array(9).fill(null);
      currentTurn = "X";
      gameStarted = true;
      gameOver = false;
      totalMoves = 0;

      io.emit("game-start", {
        message: "Game started",
        currentTurn
      });
    }
  });

  socket.on("make-move", async ({ index, symbol }) => {
    if (!gameStarted || gameOver) {
      return;
    }

    const player = players.find((item) => item.id === socket.id);

    if (!player || player.symbol !== symbol) {
      return;
    }

    if (symbol !== currentTurn) {
      return;
    }

    if (index < 0 || index > 8 || board[index] !== null) {
      return;
    }

    board[index] = symbol;
    totalMoves++;

    io.emit("move-made", {
      index,
      symbol
    });

    const winner = checkWinner();

    if (winner) {
      gameOver = true;
      gameStarted = false;

      const playerX = players.find((item) => item.symbol === "X");
      const playerO = players.find((item) => item.symbol === "O");

      const winnerPlayer = players.find((item) => item.symbol === winner);

      await saveGameHistory(
        playerX.username,
        playerO.username,
        winnerPlayer.username,
        totalMoves
      );

      io.emit("game-over", {
        winner,
        winnerUsername: winnerPlayer.username,
        message: `${winner} wins!`,
        totalMoves
      });

      return;
    }

    if (board.every((cell) => cell !== null)) {
      gameOver = true;
      gameStarted = false;

      const playerX = players.find((item) => item.symbol === "X");
      const playerO = players.find((item) => item.symbol === "O");

      await saveGameHistory(
        playerX.username,
        playerO.username,
        "Draw",
        totalMoves
      );

      io.emit("game-over", {
        winner: "draw",
        winnerUsername: "Draw",
        message: "It's a draw!",
        totalMoves
      });

      return;
    }

    currentTurn = currentTurn === "X" ? "O" : "X";

    io.emit("game-start", {
      currentTurn
    });
  });

  socket.on("reset-game", () => {
    board = Array(9).fill(null);
    currentTurn = "X";
    gameStarted = false;
    gameOver = false;
    totalMoves = 0;
    players = [];

    io.emit("game-reset", {
      board,
      currentTurn
    });

    io.emit("players-update", players);
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);

    players = players.filter((player) => player.id !== socket.id);

    board = Array(9).fill(null);
    currentTurn = "X";
    gameStarted = false;
    gameOver = false;
    totalMoves = 0;

    io.emit("players-update", players);

    io.emit("game-reset", {
      board,
      currentTurn
    });
  });
});

async function saveGameHistory(playerX, playerO, winner, totalMoves) {
  const { error } = await supabase
    .from("game_history")
    .insert({
      player_x: playerX,
      player_o: playerO,
      winner,
      total_moves: totalMoves
    });

  if (error) {
    console.error("Error saving game history:", error);
  } else {
    console.log("Game history saved successfully");
  }
}

function checkWinner() {
  const winningCombinations = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  for (const combination of winningCombinations) {
    const [a, b, c] = combination;

    if (
      board[a] &&
      board[a] === board[b] &&
      board[a] === board[c]
    ) {
      return board[a];
    }
  }

  return null;
}

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});