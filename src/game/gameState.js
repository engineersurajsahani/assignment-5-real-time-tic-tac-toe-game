class GameState {
  constructor() {
    this.players = []; // { id: socketId, username: string, symbol: 'X' | 'O' }
    this.board = Array(9).fill(null);
    this.currentTurn = 'X'; // X always starts
    this.gameActive = false;
  }

  addPlayer(socketId, username) {
    if (this.players.length >= 2) return { error: 'Game is full (Max 2 players).' };
    if (this.players.find((p) => p.username === username)) return { error: 'Username already taken.' };

    const symbol = this.players.length === 0 ? 'X' : 'O';
    this.players.push({ id: socketId, username, symbol });
    
    return { success: true, symbol };
  }

  removePlayer(socketId) {
    const playerIndex = this.players.findIndex((p) => p.id === socketId);
    if (playerIndex !== -1) {
      this.players.splice(playerIndex, 1);
      this.resetGame(false); // keep players if one left, but reset board
      return true;
    }
    return false;
  }

  startGame() {
    if (this.players.length === 2) {
      this.gameActive = true;
      this.board = Array(9).fill(null);
      this.currentTurn = 'X';
      return true;
    }
    return false;
  }

  makeMove(index, symbol) {
    if (!this.gameActive) return false;
    if (this.currentTurn !== symbol) return false;
    if (this.board[index] !== null) return false;

    this.board[index] = symbol;
    return true;
  }

  switchTurn() {
    this.currentTurn = this.currentTurn === 'X' ? 'O' : 'X';
  }

  checkWinner() {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6]             // Diagonals
    ];

    let winner = null;
    for (const combo of winningCombinations) {
      const [a, b, c] = combo;
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
        winner = this.board[a];
        break;
      }
    }

    if (winner) {
      this.gameActive = false;
      const winnerPlayer = this.players.find(p => p.symbol === winner);
      return { winner: winnerPlayer.username, draw: false };
    } else if (!this.board.includes(null)) {
      this.gameActive = false;
      return { winner: null, draw: true };
    }
    return null; // game continues
  }

  resetGame(startImmediately = true) {
    this.board = Array(9).fill(null);
    this.currentTurn = 'X';
    if (startImmediately && this.players.length === 2) {
      this.gameActive = true;
    } else {
      this.gameActive = false;
    }
  }
}

module.exports = new GameState();
