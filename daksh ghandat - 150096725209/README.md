# Real-Time Multiplayer Tic Tac Toe

A real-time multiplayer Tic Tac Toe game built with Socket.io for a college Socket Programming assignment. Two players can connect from different browsers and play against each other in real-time.

## Description

This application implements a classic Tic Tac Toe game with real-time multiplayer support using WebSockets (Socket.io). Players connect through a username-based login, get assigned X or O, and take turns placing their marks on a 3x3 board. The server is authoritative — all game logic, validation, and state management happen server-side. Game results are persisted in MongoDB.

## Technologies

- **Node.js** — Runtime environment
- **Express.js** — HTTP server and static file serving
- **Socket.io** — Real-time bidirectional WebSocket communication
- **MongoDB** — Database for game history persistence
- **Mongoose** — MongoDB ODM/schema management
- **HTML5** — Markup
- **CSS3** — Styling (responsive, animations)
- **Vanilla JavaScript** — Frontend logic
- **dotenv** — Environment variable management
- **cors** — Cross-origin resource sharing

## Features

- Username-based login system with validation
- Real-time two-player multiplayer via Socket.io
- Server-authoritative game logic (no client-side cheating)
- Complete Tic Tac Toe win/draw detection
- Winning cells highlighting with animation
- Winner/Draw modal popup
- Game history stored in MongoDB and displayed in a table
- Third-player rejection with clear error message
- Connection status indicator (connected/disconnected)
- Wrong turn, occupied cell, and invalid move rejection
- Auto-reset after game over — returns players to login
- Disconnect handling with automatic game reset
- Responsive design (desktop, laptop, tablet, mobile)
- Clean, modern dark-themed UI

## Folder Structure

```
tic-tac-toe/
├── server.js              # Express + Socket.io + MongoDB server
├── package.json           # Dependencies and scripts
├── .env                   # Environment variables (PORT, MONGODB_URI)
├── .gitignore             # Git ignore rules
├── README.md              # This file
├── public/
│   ├── index.html         # Frontend HTML
│   ├── style.css          # Frontend CSS
│   └── script.js          # Frontend JavaScript (Socket.io client)
└── models/
    └── Game.js            # Mongoose schema for game history
```

## Installation

1. Clone or download this project.

2. Install dependencies:

```bash
npm install
```

## MongoDB Setup

### Local MongoDB

Make sure MongoDB is running locally on the default port (27017):

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
net start MongoDB
```

### MongoDB Atlas (Cloud)

If you prefer MongoDB Atlas, update the `MONGODB_URI` in `.env`:

```
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/tic_tac_toe?retryWrites=true&w=majority
```

## Environment Variables

Create a `.env` file in the project root:

```
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/tic_tac_toe
```

**Note:** Port 5000 is used by macOS Control Center on some systems. Port 3000 is set as default.

## Run Project

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start at `http://localhost:3000`.

## How to Test Multiplayer

1. Open `http://localhost:3000` in **Browser 1** (Player X).
2. Open `http://localhost:3000` in **Browser 2** (Player O).
3. Enter a username in each browser and click **Join Game**.
4. Play the game by clicking cells on the board.
5. Player X always goes first.

### What to Test

| Test | Expected Result |
|------|----------------|
| One user logs in | Shows "Waiting for Player O" |
| Second user logs in | Game starts, both players see the board |
| Third user tries to login | "Game is full" error message |
| Player clicks wrong cell | Move rejected with appropriate message |
| Player wins | Winner modal with highlighted winning cells |
| Game ends in draw | Draw modal shown |
| Game history | Previous games appear in the history table |
| Player disconnects | Other player notified, game resets |
| After game over | Both players returned to login screen |

## Socket Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `user-login` | `{ username: "name" }` | Player attempts to join |
| `make-move` | `{ index: 0-8 }` | Player places mark on board |
| `reset-game` | — | Request game reset |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `login-success` | `{ username, symbol, players }` | Login accepted |
| `login-error` | `{ message }` | Login rejected |
| `players-update` | `{ players, activeCount, gameStarted }` | Player list update |
| `game-start` | `{ players, currentTurn, board }` | Game begins |
| `move-made` | `{ board, moveIndex, symbol, currentTurn }` | Move broadcast |
| `game-over` | `{ winner, winnerSymbol, winningCells, draw, board }` | Game ended |
| `game-reset` | `{ message }` | Game reset, return to login |
| `move-rejected` | `{ message }` | Invalid move rejected |
| `player-disconnected` | `{ message, username }` | Player left |

## API Endpoint

```
GET /api/history
```

Returns the last 50 games in JSON, sorted by most recent first.

## Database

### Collection: `games`

| Field | Type | Description |
|-------|------|-------------|
| `playerX` | String | Username of player X |
| `playerO` | String | Username of player O |
| `winner` | String | Winner's username (null for draw) |
| `winnerSymbol` | String | "X" or "O" (null for draw) |
| `result` | String | "X_WON", "O_WON", or "DRAW" |
| `totalMoves` | Number | Total moves played |
| `playedAt` | Date | Timestamp of the game |

## Screenshots

<!-- Add screenshots here -->

## License

ISC
