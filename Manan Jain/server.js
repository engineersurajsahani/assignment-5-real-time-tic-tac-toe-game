require('dotenv').config();

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const gameRouter = require('./router/gameRouter');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 4000;
const rooms = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/games', gameRouter);

app.get('/api/health', (req, res) => res.json({ status: 'ok', activeRooms: rooms.size }));

function createGame(roomId) {
	return { roomId, board: Array(9).fill(null), players: [], currentTurn: 'X', winner: null, winningLine: [], status: 'waiting' };
}

function getResult(board) {
	const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
	for (const line of lines) {
		const [first, second, third] = line;
		if (board[first] && board[first] === board[second] && board[first] === board[third]) return { winner: board[first], winningLine: line };
	}
	return board.every(Boolean) ? { winner: 'draw', winningLine: [] } : null;
}

function publicGame(game) {
	return { ...game, players: game.players.map(({ id, name, symbol }) => ({ id, name, symbol })) };
}

function emitGame(roomId) {
	const game = rooms.get(roomId);
	if (game) io.to(roomId).emit('game_updated', publicGame(game));
}

io.on('connection', (socket) => {
	socket.on('create_room', ({ name, roomId } = {}, callback = () => { }) => {
		const id = String(roomId || Math.random().toString(36).slice(2, 8)).toUpperCase();
		if (rooms.has(id)) return callback({ error: 'That room already exists.' });
		const game = createGame(id);
		game.players.push({ id: socket.id, name: String(name || 'Player 1').trim().slice(0, 24), symbol: 'X' });
		rooms.set(id, game);
		socket.join(id);
		callback({ game: publicGame(game), player: 'X' });
		emitGame(id);
	});

	socket.on('join_room', ({ name, roomId } = {}, callback = () => { }) => {
		const id = String(roomId || '').trim().toUpperCase();
		const game = rooms.get(id);
		if (!game) return callback({ error: 'Room not found. Check the room code.' });
		if (game.players.length >= 2) return callback({ error: 'That room is already full.' });
		game.players.push({ id: socket.id, name: String(name || 'Player 2').trim().slice(0, 24), symbol: 'O' });
		game.status = 'playing';
		socket.join(id);
		callback({ game: publicGame(game), player: 'O' });
		emitGame(id);
	});

	socket.on('make_move', ({ roomId, index } = {}, callback = () => { }) => {
		const game = rooms.get(String(roomId || '').toUpperCase());
		const player = game?.players.find(({ id }) => id === socket.id);
		if (!game || !player) return callback({ error: 'Join a room before playing.' });
		if (game.status !== 'playing') return callback({ error: 'The game is not currently active.' });
		if (player.symbol !== game.currentTurn) return callback({ error: "It is the other player's turn." });
		if (!Number.isInteger(index) || index < 0 || index > 8 || game.board[index]) return callback({ error: 'That square is unavailable.' });
		game.board[index] = player.symbol;
		const result = getResult(game.board);
		if (result) {
			game.winner = result.winner;
			game.winningLine = result.winningLine;
			game.status = 'finished';
			require('./models/Game').create({ roomId: game.roomId, players: game.players.map(({ name, symbol }) => ({ name, symbol })), board: game.board, winner: game.winner }).catch((error) => console.error('Could not save game:', error.message));
		} else game.currentTurn = game.currentTurn === 'X' ? 'O' : 'X';
		callback({ ok: true });
		emitGame(game.roomId);
	});

	socket.on('restart_game', ({ roomId } = {}, callback = () => { }) => {
		const game = rooms.get(String(roomId || '').toUpperCase());
		if (!game || !game.players.some(({ id }) => id === socket.id)) return callback({ error: 'Room not found.' });
		game.board = Array(9).fill(null);
		game.currentTurn = 'X';
		game.winner = null;
		game.winningLine = [];
		game.status = game.players.length === 2 ? 'playing' : 'waiting';
		callback({ ok: true });
		emitGame(game.roomId);
	});

	socket.on('disconnect', () => {
		for (const [roomId, game] of rooms) {
			const playerIndex = game.players.findIndex(({ id }) => id === socket.id);
			if (playerIndex === -1) continue;
			game.players.splice(playerIndex, 1);
			if (game.players.length === 0) rooms.delete(roomId);
			else { game.status = 'waiting'; emitGame(roomId); }
		}
	});
});

connectDB();
server.listen(PORT, () => console.log(`Tic tac toe server running at http://localhost:${PORT}`));
