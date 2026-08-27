const supabase = require('../config/supabase');
const gameState = require('../game/gameState');

function handleSocketConnection(io) {
  io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Send current players to the new connection
    socket.emit('players-update', gameState.players);

    socket.on('user-login', (username) => {
      const result = gameState.addPlayer(socket.id, username);
      
      if (result.error) {
        return socket.emit('login-error', result.error);
      }

      socket.emit('login-success', { username, symbol: result.symbol });
      io.emit('players-update', gameState.players);

      if (gameState.startGame()) {
        io.emit('game-start', { message: 'Game started!' });
      }
    });

    socket.on('make-move', async ({ index, symbol }) => {
      if (gameState.makeMove(index, symbol)) {
        io.emit('move-made', { index, symbol, board: gameState.board, currentTurn: gameState.currentTurn });

        const winnerResult = gameState.checkWinner();
        
        if (winnerResult) {
          io.emit('game-over', winnerResult);
          await saveGameHistory(winnerResult.draw ? 'draw' : winnerResult.winner);
        } else {
          gameState.switchTurn();
          io.emit('turn-update', gameState.currentTurn);
        }
      }
    });

    socket.on('reset-game', () => {
      if (gameState.players.length === 2) {
        gameState.resetGame();
        io.emit('game-reset');
        io.emit('game-start', { message: 'Game restarted!' });
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
      if (gameState.removePlayer(socket.id)) {
        io.emit('players-update', gameState.players);
        io.emit('player-disconnected');
      }
    });

    async function saveGameHistory(result) {
      if (!supabase) return;
      if (gameState.players.length !== 2) return;
      
      try {
        const playerX = gameState.players.find(p => p.symbol === 'X');
        const playerO = gameState.players.find(p => p.symbol === 'O');
        const totalMoves = gameState.board.filter(cell => cell !== null).length;

        const { error } = await supabase
          .from('game_history')
          .insert([
            {
              player_x: playerX.username,
              player_o: playerO.username,
              winner: result,
              total_moves: totalMoves
            }
          ]);

        if (error) {
          console.error('Error saving game history to Supabase:', error);
        } else {
          console.log('Game history saved successfully.');
        }
      } catch (err) {
        console.error('Failed to save history:', err);
      }
    }
  });
}

module.exports = handleSocketConnection;
