# Real-Time Tic Tac Toe (Node.js + Express + Socket.io + MongoDB)

A real-time multiplayer Tic Tac Toe game. Two players join with a username,
get assigned X / O, play live with moves synced instantly over WebSockets,
and every finished game is logged to a MongoDB collection.

## 1. Install dependencies

```bash
npm install
```

## 2. Set up MongoDB

You can use either a local MongoDB instance or MongoDB Atlas (free cloud tier).

**Option A — Local MongoDB**
1. Install and start MongoDB locally (`mongod`).
2. Your connection string will be: `mongodb://localhost:27017/tic-tac-toe`

**Option B — MongoDB Atlas (cloud)**
1. Create a free cluster at https://www.mongodb.com/cloud/atlas
2. Add a database user and allow your IP (or `0.0.0.0/0` for testing).
3. Copy the connection string from "Connect → Drivers", it looks like:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/tic-tac-toe?retryWrites=true&w=majority`

No manual schema/table creation needed — Mongoose creates the
`gamehistories` collection automatically on first insert.

## 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your connection string:

```bash
cp .env.example .env
```

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/tic-tac-toe
```

## 4. Run the server

```bash
npm start
```

Then open **http://localhost:3000** in two different browser tabs/windows
(or two devices) to play as Player 1 and Player 2.

For auto-restart during development:

```bash
npm run dev
```

## How it works

- **Login**: first user to submit a username gets `X`, second gets `O`. A
  third connection attempt is rejected with `login-error` ("Game is full").
- **Gameplay**: moves are validated server-side (correct turn, empty cell,
  game still active) and broadcast to both clients via `move-made`.
- **Win/draw detection**: checked after every move using all 8 winning
  combinations; result broadcast via `game-over`.
- **History**: every finished game (players, winner, total moves, timestamp)
  is saved to the `gamehistories` MongoDB collection, and the last 20 games
  are shown on the page (fetched from `GET /api/history`).
- **Auto-reset**: a few seconds after a game ends, the server clears the
  session and both players are sent back to the login screen (`game-reset`).
- **Disconnects**: if either player disconnects mid-game, the session is
  reset and the remaining player is returned to the login screen.

## Mongoose schema (models/GameHistory.js)

```js
{
  playerX: String,     // required
  playerO: String,     // required
  winner: String,      // 'X' | 'O' | 'Draw'
  totalMoves: Number,
  playedAt: Date        // defaults to now
}
```

## Socket events reference

| Event            | Direction       | Payload                                  |
|------------------|-----------------|-------------------------------------------|
| `user-login`     | client → server | `{ username }`                            |
| `login-success`  | server → client | `{ username, symbol }`                    |
| `login-error`    | server → client | `{ message }`                             |
| `players-update` | server → all    | `{ players: [{username, symbol}] }`       |
| `game-start`     | server → all    | `{ board, currentTurn, players }`         |
| `make-move`      | client → server | `{ index }`                               |
| `move-made`      | server → all    | `{ index, symbol, board, nextTurn }`      |
| `game-over`      | server → all    | `{ winner, board, totalMoves, winnerUsername }` |
| `reset-game`     | client → server | `{}`                                      |
| `game-reset`     | server → all    | `{ message }`                             |
| `disconnect`     | built-in        | —                                          |

## Folder structure

```
tic-tac-toe/
├── server.js                 # Express + Socket.io server, game logic
├── mongoClient.js             # MongoDB connection + save/fetch history helpers
├── models/
│   └── GameHistory.js         # Mongoose schema
├── package.json
├── .env.example
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```
