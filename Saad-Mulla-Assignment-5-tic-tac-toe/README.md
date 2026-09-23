# Real-Time Tic Tac Toe

A multiplayer Tic Tac Toe game built with Node.js, Express, Socket.io, and MongoDB.

## Database used
MongoDB (via Mongoose) — stores game history (playerX, playerO, winner, total moves, date/time).

## Setup instructions

1. Install dependencies:
```
npm install
```

2. Create a `.env` file with:
```
MONGO_URI=your_mongodb_connection_string
PORT=3000
```

3. Run the server:
```
node server.js
```

4. Open `http://localhost:3000` in two different browser tabs to play as two players.

## Features
- Username-based login, first player gets X, second gets O
- Max 2 players per game
- Real-time move syncing across both players using Socket.io
- Winner detection and draw detection
- Game history saved to MongoDB after every game
- Auto-reset after game over, both players must log in again
- Responsive UI

## Socket events used
user-login, login-success, login-error, players-update, game-start, make-move, move-made, game-over, reset-game, game-reset, disconnect
