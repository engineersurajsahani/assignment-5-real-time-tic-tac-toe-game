require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const Game = require('./models/Game');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

let gameState = {
  board: ['', '', '', '', '', '', '', '', ''],
  currentTurn: 'X',
  players: [],
  gameStarted: false,
  gameOver: false,
  winner: null,
  winningCells: []
};

function resetGameState() {
  gameState = {
    board: ['', '', '', '', '', '', '', '', ''],
    currentTurn: 'X',
    players: [],
    gameStarted: false,
    gameOver: false,
    winner: null,
    winningCells: []
  };
}

function checkWinner(board) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winningCells: combo };
    }
  }
  return null;
}

function checkDraw(board) {
  return board.every(cell => cell !== '');
}

function getActivePlayerCount() {
  return gameState.players.length;
}

async function saveGameResult(playerX, playerO, winner, winnerSymbol, result, totalMoves) {
  try {
    const game = new Game({
      playerX,
      playerO,
      winner,
      winnerSymbol,
      result,
      totalMoves
    });
    await game.save();
    console.log('Game result saved to database');
  } catch (error) {
    console.error('Error saving game result:', error.message);
  }
}

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on('user-login', (data) => {
    const { username } = data;

    if (!username || typeof username !== 'string' || username.trim().length === 0) {
      socket.emit('login-error', { message: 'Username cannot be empty.' });
      return;
    }

    const trimmedUsername = username.trim();

    if (trimmedUsername.length > 20) {
      socket.emit('login-error', { message: 'Username must be 20 characters or less.' });
      return;
    }

    if (gameState.players.length >= 2) {
      socket.emit('login-error', { message: 'Game is full. Only two players are allowed. Please wait for the current game to finish.' });
      return;
    }

    const existingPlayer = gameState.players.find(p => p.username === trimmedUsername);
    if (existingPlayer) {
      socket.emit('login-error', { message: 'This username is already taken.' });
      return;
    }

    const symbol = gameState.players.length === 0 ? 'X' : 'O';
    const player = {
      id: socket.id,
      username: trimmedUsername,
      symbol: symbol
    };

    gameState.players.push(player);

    socket.emit('login-success', {
      username: trimmedUsername,
      symbol: symbol,
      players: gameState.players.map(p => ({ username: p.username, symbol: p.symbol }))
    });

    io.emit('players-update', {
      players: gameState.players.map(p => ({ username: p.username, symbol: p.symbol })),
      activeCount: gameState.players.length,
      gameStarted: gameState.gameStarted
    });

    if (gameState.players.length === 2 && !gameState.gameStarted) {
      gameState.gameStarted = true;
      io.emit('game-start', {
        players: gameState.players.map(p => ({ username: p.username, symbol: p.symbol })),
        currentTurn: gameState.currentTurn,
        board: gameState.board
      });
      console.log('Game started!');
    }
  });

  socket.on('make-move', (data) => {
    const { index } = data;

    const player = gameState.players.find(p => p.id === socket.id);
    if (!player) {
      socket.emit('login-error', { message: 'You are not a participant in this game.' });
      return;
    }

    if (!gameState.gameStarted) {
      socket.emit('move-rejected', { message: 'Game has not started yet. Wait for another player.' });
      return;
    }

    if (gameState.gameOver) {
      socket.emit('move-rejected', { message: 'Game is already over.' });
      return;
    }

    if (typeof index !== 'number' || index < 0 || index > 8 || !Number.isInteger(index)) {
      socket.emit('move-rejected', { message: 'Invalid move index.' });
      return;
    }

    if (player.symbol !== gameState.currentTurn) {
      socket.emit('move-rejected', { message: 'It is not your turn.' });
      return;
    }

    if (gameState.board[index] !== '') {
      socket.emit('move-rejected', { message: 'This cell is already occupied.' });
      return;
    }

    gameState.board[index] = player.symbol;

    const totalMoves = gameState.board.filter(cell => cell !== '').length;

    const result = checkWinner(gameState.board);
    if (result) {
      gameState.gameOver = true;
      gameState.winner = player;
      gameState.winningCells = result.winningCells;

      const winnerData = {
        winner: player.username,
        winnerSymbol: player.symbol,
        winningCells: result.winningCells,
        draw: false,
        board: gameState.board
      };

      io.emit('move-made', {
        board: gameState.board,
        moveIndex: index,
        symbol: player.symbol,
        currentTurn: null
      });

      io.emit('game-over', winnerData);

      const playerX = gameState.players.find(p => p.symbol === 'X');
      const playerO = gameState.players.find(p => p.symbol === 'O');
      const resultStr = player.symbol === 'X' ? 'X_WON' : 'O_WON';

      saveGameResult(
        playerX ? playerX.username : 'Unknown',
        playerO ? playerO.username : 'Unknown',
        player.username,
        player.symbol,
        resultStr,
        totalMoves
      ).then(() => {
        setTimeout(() => {
          resetGameState();
          io.emit('game-reset', { message: 'Game has been reset. Please login again.' });
        }, 3000);
      });

      return;
    }

    if (checkDraw(gameState.board)) {
      gameState.gameOver = true;

      io.emit('move-made', {
        board: gameState.board,
        moveIndex: index,
        symbol: player.symbol,
        currentTurn: null
      });

      io.emit('game-over', {
        winner: null,
        winnerSymbol: null,
        winningCells: [],
        draw: true,
        board: gameState.board
      });

      const playerX = gameState.players.find(p => p.symbol === 'X');
      const playerO = gameState.players.find(p => p.symbol === 'O');

      saveGameResult(
        playerX ? playerX.username : 'Unknown',
        playerO ? playerO.username : 'Unknown',
        null,
        null,
        'DRAW',
        totalMoves
      ).then(() => {
        setTimeout(() => {
          resetGameState();
          io.emit('game-reset', { message: 'Game has been reset. Please login again.' });
        }, 3000);
      });

      return;
    }

    gameState.currentTurn = gameState.currentTurn === 'X' ? 'O' : 'X';

    io.emit('move-made', {
      board: gameState.board,
      moveIndex: index,
      symbol: player.symbol,
      currentTurn: gameState.currentTurn
    });
  });

  socket.on('reset-game', () => {
    resetGameState();
    io.emit('game-reset', { message: 'Game has been reset. Please login again.' });
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);

    const playerIndex = gameState.players.findIndex(p => p.id === socket.id);

    if (playerIndex !== -1) {
      const disconnectedPlayer = gameState.players[playerIndex];

      gameState.players.splice(playerIndex, 1);

      if (gameState.gameStarted && !gameState.gameOver) {
        gameState.gameOver = true;
        const remainingPlayer = gameState.players[0];

        if (remainingPlayer) {
          io.emit('game-over', {
            winner: remainingPlayer.username,
            winnerSymbol: remainingPlayer.symbol,
            winningCells: [],
            draw: false,
            board: gameState.board,
            disconnected: true,
            disconnectedPlayer: disconnectedPlayer.username
          });

          const playerX = gameState.players.find(p => p.symbol === 'X') || { username: disconnectedPlayer.username };
          const playerO = gameState.players.find(p => p.symbol === 'O') || { username: disconnectedPlayer.username };

          saveGameResult(
            disconnectedPlayer.symbol === 'X' ? disconnectedPlayer.username : playerX.username,
            disconnectedPlayer.symbol === 'O' ? disconnectedPlayer.username : playerO.username,
            remainingPlayer.username,
            remainingPlayer.symbol,
            remainingPlayer.symbol === 'X' ? 'X_WON' : 'O_WON',
            gameState.board.filter(cell => cell !== '').length
          );
        }
      }

      io.emit('players-update', {
        players: gameState.players.map(p => ({ username: p.username, symbol: p.symbol })),
        activeCount: gameState.players.length,
        gameStarted: gameState.gameStarted
      });

      io.emit('player-disconnected', {
        message: `${disconnectedPlayer.username} has disconnected.`,
        username: disconnectedPlayer.username
      });

      setTimeout(() => {
        resetGameState();
        io.emit('game-reset', { message: 'Game has been reset due to disconnection. Please login again.' });
      }, 3000);
    }

    console.log(`Active players: ${gameState.players.length}`);
  });
});

app.get('/api/history', async (req, res) => {
  try {
    const history = await Game.find().sort({ playedAt: -1 }).limit(50);
    res.json(history);
  } catch (error) {
    console.error('Error fetching game history:', error.message);
    res.status(500).json({ error: 'Failed to fetch game history.' });
  }
});

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Frontend available at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  });
