# 🎮 Real-Time Multiplayer Tic Tac Toe

A two-player Tic Tac Toe web application with real-time synchronisation, built with **Node.js**, **Express.js**, **Socket.io**, and **MongoDB** (local, via Mongoose).

---

## Features

- **Username-based login** — no password required; first player gets **X**, second gets **O**.
- **2-player limit** — a third user sees a "game is full" error.
- **Server-authoritative game logic** — the server validates every move, enforces turn order, and detects win/draw conditions. The client never decides game outcomes.
- **Real-time sync via Socket.io** — moves, logins, player-list changes, and game-over events are broadcast instantly to all connected clients.
- **Winner / Draw modal** — an animated popup announces the result with winning-cell highlights.
- **Game history (MongoDB)** — completed games are saved to a local MongoDB database and displayed in a history panel, fetched via a REST endpoint.
- **Auto-reset after game over** — the board resets and both players must re-login to start a new game.
- **Disconnect handling** — if a player leaves mid-game, the remaining player is notified and the game resets.
- **Responsive UI** — works on mobile and desktop; dark theme with subtle animations.

---

## Tech Stack

| Layer      | Technology                    |
| ---------- | ----------------------------- |
| Backend    | Node.js + Express.js          |
| Real-time  | Socket.io (WebSockets)        |
| Database   | MongoDB (local) via Mongoose  |
| Frontend   | Vanilla HTML5, CSS3, JS       |

---

## Folder Structure

```
tic-tac-toe/
├── server.js          # Express + Socket.io server, game logic, DB
├── package.json       # npm metadata & dependencies
├── .env               # Environment variables (MONGO_URI, PORT)
├── public/
│   ├── index.html     # Login form, board, history, modal
│   ├── style.css      # Responsive dark-themed styles
│   └── script.js      # Socket.io client & UI rendering
└── README.md          # This file
```

---

## Setup & Run

### Prerequisites

- **Node.js** (v16+ recommended)
- **MongoDB** running locally on the default port (`27017`)

### Steps

```bash
# 1. Navigate to the project folder
cd tic-tac-toe

# 2. Install dependencies
npm install

# 3. Make sure MongoDB is running locally
#    (start it in a separate terminal if it's not running as a service)
mongod

# 4. Start the server
npm start
```

The app will be available at **http://localhost:3000**.

### Testing with Two Players

1. Open **http://localhost:3000** in **two separate browser tabs** (or two different browsers).
2. Enter a username in each tab and click **Play**.
3. The first player to join gets **X** and the second gets **O**.
4. Play the game! Moves sync in real time across both tabs.
5. After a game ends, both players are logged out and can join again.

---

## Environment Variables (`.env`)

| Variable    | Default                                       | Description              |
| ----------- | --------------------------------------------- | ------------------------ |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/tic-tac-toe`       | MongoDB connection URI   |
| `PORT`      | `3000`                                        | Server listening port    |

---

## Socket.io Events

| Event            | Direction         | Payload                                    | Description                                      |
| ---------------- | ----------------- | ------------------------------------------ | ------------------------------------------------ |
| `user-login`     | Client → Server   | `{ username }`                             | Request to join the game                         |
| `login-success`  | Server → Client   | `{ username, symbol }`                     | Login accepted; symbol assigned                  |
| `login-error`    | Server → Client   | `{ message }`                              | Login rejected (full, duplicate, empty)           |
| `players-update` | Server → All      | `{ players: [...], count }`               | Broadcast updated player list & count            |
| `game-start`     | Server → All      | `{ players, board, turn }`                 | Both players present; game begins                |
| `make-move`      | Client → Server   | `{ index, symbol }`                        | Player requests a move on cell `index`           |
| `move-made`      | Server → All      | `{ index, symbol, board, nextTurn }`       | Valid move applied; updated board broadcast      |
| `game-over`      | Server → All      | `{ winner, board, totalMoves }`            | Game ended (winner = "X", "O", or "Draw")        |
| `reset-game`     | Client → Server   | `{}`                                       | Manual reset request                             |
| `game-reset`     | Server → All      | `{ board }`                                | Board cleared; players must re-login             |
| `disconnect`     | (built-in)        | —                                          | Player left; server cleans up & resets if needed |

---

## REST API

| Method | Endpoint         | Description                                        |
| ------ | ---------------- | -------------------------------------------------- |
| GET    | `/api/history`   | Returns recent game records (newest first, max 50) |

### GameHistory document shape

```json
{
  "playerX": "Alice",
  "playerO": "Bob",
  "winner": "X",
  "totalMoves": 7,
  "playedAt": "2026-08-30T07:30:00.000Z"
}
```

---

## Database

This project uses a **local MongoDB** instance (no cloud Atlas). The connection string is loaded from the `.env` file:

```
MONGO_URI=mongodb://127.0.0.1:27017/tic-tac-toe
```

Only completed-game records are stored in MongoDB. Live game state (board, turns, players) is kept entirely in server memory for speed and simplicity.

---

## License

ISC
Deployment Link: https://tic-tac-toe-game-a30m.onrender.com/
