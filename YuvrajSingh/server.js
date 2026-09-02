const path = require('path');
const http = require('http');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'tic-tac-toe-development-secret';

const users = new Map();
const rooms = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function createToken(username) {
    return jwt.sign({ username }, JWT_SECRET, { expiresIn: '4h' });
}

function validUsername(username) {
    return typeof username === 'string' && /^[a-zA-Z0-9_]{3,18}$/.test(username);
}

app.post('/api/auth/register', async (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (!validUsername(username) || password.length < 6) {
        return res.status(400).json({ error: 'Use a 3-18 character username and a password of 6+ characters.' });
    }
    if (users.has(username.toLowerCase())) {
        return res.status(409).json({ error: 'That username is already taken.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    users.set(username.toLowerCase(), { username, passwordHash });
    res.status(201).json({ token: createToken(username), username });
});

app.post('/api/auth/login', async (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const user = users.get(username.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Username or password is incorrect.' });
    }
    res.json({ token: createToken(user.username), username: user.username });
});

function roomSummary() {
    return [...rooms.values()].map((room) => ({
        id: room.id,
        host: room.players[0]?.username || 'Waiting for host',
        count: room.players.length,
        status: room.players.length === 2 ? 'In progress' : 'Waiting',
    }));
}

function broadcastRooms() {
    io.emit('rooms:list', roomSummary());
}

function leaveRoom(socket) {
    const roomId = socket.data.roomId;
    if (!roomId || !rooms.has(roomId)) return;
    const room = rooms.get(roomId);
    room.players = room.players.filter((player) => player.id !== socket.id);
    socket.leave(roomId);
    socket.data.roomId = null;
    if (room.players.length === 0) rooms.delete(roomId);
    else {
        room.players[0].symbol = 'X';
        room.board = Array(9).fill(null);
        room.turn = 'X';
        room.winner = null;
        io.to(roomId).emit('game:state', room);
    }
    broadcastRooms();
}

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        const payload = jwt.verify(token, JWT_SECRET);
        socket.data.username = payload.username;
        next();
    } catch {
        next(new Error('Authentication required.'));
    }
});

io.on('connection', (socket) => {
    socket.emit('rooms:list', roomSummary());

    socket.on('room:create', () => {
        leaveRoom(socket);
        let id;
        do id = Math.random().toString(36).slice(2, 8).toUpperCase(); while (rooms.has(id));
        const room = { id, players: [{ id: socket.id, username: socket.data.username, symbol: 'X' }], board: Array(9).fill(null), turn: 'X', winner: null };
        rooms.set(id, room);
        socket.join(id);
        socket.data.roomId = id;
        socket.emit('room:joined', room);
        broadcastRooms();
    });

    socket.on('room:join', (roomId) => {
        const id = String(roomId || '').trim().toUpperCase();
        const room = rooms.get(id);
        if (!room) return socket.emit('app:error', 'Room not found.');
        if (room.players.length >= 2) return socket.emit('app:error', 'That room is already full.');
        leaveRoom(socket);
        room.players.push({ id: socket.id, username: socket.data.username, symbol: 'O' });
        socket.join(id);
        socket.data.roomId = id;
        io.to(id).emit('room:joined', room);
        io.to(id).emit('game:state', room);
        broadcastRooms();
    });

    socket.on('room:leave', () => leaveRoom(socket));

    socket.on('game:move', (index) => {
        const room = rooms.get(socket.data.roomId);
        if (!room || room.players.length < 2 || room.winner || room.board[index] || room.players.find((p) => p.id === socket.id)?.symbol !== room.turn) return;
        room.board[index] = room.turn;
        const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        const winningLine = lines.find(([a, b, c]) => room.board[a] && room.board[a] === room.board[b] && room.board[a] === room.board[c]);
        if (winningLine) room.winner = room.turn;
        else if (room.board.every(Boolean)) room.winner = 'draw';
        else room.turn = room.turn === 'X' ? 'O' : 'X';
        io.to(room.id).emit('game:state', room);
    });

    socket.on('game:reset', () => {
        const room = rooms.get(socket.data.roomId);
        if (!room || room.players.length < 2) return;
        room.board = Array(9).fill(null);
        room.turn = 'X';
        room.winner = null;
        io.to(room.id).emit('game:state', room);
    });

    socket.on('disconnect', () => leaveRoom(socket));
});

server.listen(PORT, () => console.log(`Tic Tac Toe server running at http://localhost:${PORT}`));
