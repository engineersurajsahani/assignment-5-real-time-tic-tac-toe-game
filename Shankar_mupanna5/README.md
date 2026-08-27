# Real-Time Multiplayer Tic Tac Toe 🎮

A sleek, modern, real-time multiplayer Tic Tac Toe web application built for Socket Programming. Two players can join from separate browser windows or devices, get assigned symbols (**X** or **O**), play against each other with real-time state synchronization, and have match results stored in MongoDB.

![Tic Tac Toe Banner](https://img.shields.io/badge/Stack-Node.js%20%7C%20Express%20%7C%20Socket.io%20%7C%20MongoDB-06b6d4?style=for-the-badge)

---

## 🌟 Key Features

- **Real-Time Multiplayer**: Dual-player gameplay powered by Socket.io web sockets.
- **Server-Side Validation**: Move validation, turn validation, and winner checking logic strictly enforced on the server.
- **User Login & Matchmaking**: Custom username login with validation (no empty usernames, duplicates, length constraints, max 2 active players).
- **Automated Game History**: Completed matches automatically saved to MongoDB using Mongoose schema (`GET /api/history`).
- **Graceful Fallback**: Server continues operating with in-memory match history even if MongoDB is offline or loading.
- **Disconnection Handling**: Graceful disconnection recovery when an opponent leaves mid-game.
- **Auto-Reset Mechanism**: 8-second animated winner modal and automatic room cleanup for sequential matches.
- **Cyberpunk Dark Theme**: Responsive glassmorphism interface with custom CSS animations, neon symbol indicators, and crisp typography.

---

## 🛠️ Technology Stack

- **Backend**: Node.js, Express.js
- **Real-Time Engine**: Socket.io
- **Database & ODM**: MongoDB, Mongoose
- **Frontend**: HTML5, Vanilla CSS3 (Custom Glassmorphism Design), Vanilla JavaScript
- **Utilities**: dotenv, cors

---

## 📁 Project Folder Structure

```text
tic-tac-toe/
│
├── server.js               # Express server, Socket.io handlers & Game State engine
├── package.json            # Dependencies and npm scripts
├── .env                    # Local environment config (PORT, MONGODB_URI)
├── .env.example            # Environment variables template
├── .gitignore              # Ignored files (node_modules, .env)
├── README.md               # Documentation and execution guide
│
├── models/
│   └── GameHistory.js      # Mongoose Schema for finished game history
│
└── public/
    ├── index.html          # HTML structure for Login, Waiting, Game, Modal, History
    ├── style.css           # Modern dark neon theme & CSS animations
    └── script.js           # Client-side Socket.io event logic & UI renderer
```

---

## ⚙️ Environment Configuration

Create a `.env` file in the root directory (or rename `.env.example` to `.env`):

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/tictactoe
```

*Note: Ensure your MongoDB server is running locally or provide a MongoDB Atlas connection URI.*

---

## 🚀 Installation & Running

### 1. Install Dependencies

```bash
npm install
```

### 2. Run in Development Mode (with hot reloading)

```bash
npm run dev
```

### 3. Run in Production Mode

```bash
npm start
```

Open your browser and navigate to:
```text
http://localhost:3000
```

*To test multiplayer mode, open `http://localhost:3000` in two separate browser tabs/windows.*

---

## 🔌 Socket.io Events Documentation

### Client ➔ Server Events

| Event Name | Payload Format | Description |
| :--- | :--- | :--- |
| `user-login` | `{ username: "Shankar" }` | Sent when user attempts to join game. |
| `make-move` | `{ index: 4, symbol: "X" }` | Sent when a player clicks a cell on their turn. |
| `reset-game` | `{}` | Manual request to reset room after game ends. |

### Server ➔ Client Events

| Event Name | Payload Format | Description |
| :--- | :--- | :--- |
| `login-success` | `{ username: "Shankar", symbol: "X" }` | Emitted to player after successful login. |
| `login-error` | `"Username is already taken..."` | Emitted when login validation fails or room is full. |
| `players-update` | `{ players: [...], count: 2 }` | Broadcast active players array and count. |
| `game-start` | `{ players: [...], board: [...], currentTurn: "X" }` | Broadcast when 2 active players join. |
| `move-made` | `{ board: [...], currentTurn: "O", lastMove: {...} }` | Broadcast every valid move to all clients. |
| `game-over` | `{ winner: "Shankar", result: "X", board: [...], winningLine: [0,4,8], totalMoves: 7 }` | Broadcast when a win or draw is achieved. |
| `game-reset` | `{ message: "Game was reset..." }` | Broadcast when game room resets. |

---

## 🌐 REST API Endpoint Documentation

### `GET /api/history`
Returns up to 20 most recent game history records, sorted newest first.

**Sample Response (`200 OK`):**

```json
[
  {
    "_id": "66ce78a1b2c3d4e5f6a7b8c9",
    "playerX": "Shankar",
    "playerO": "Jui",
    "winner": "Shankar",
    "result": "X",
    "totalMoves": 7,
    "playedAt": "2026-08-27T10:22:00.000Z"
  }
]
```

---

## 💾 Database Schema (`models/GameHistory.js`)

```javascript
{
  playerX: { type: String, required: true },
  playerO: { type: String, required: true },
  winner: { type: String, required: true },
  result: { type: String, enum: ['X', 'O', 'Draw'], required: true },
  totalMoves: { type: Number, required: true },
  playedAt: { type: Date, default: Date.now }
}
```

---

## 🖼️ Screenshots Placeholder

- **Login Screen**: Minimalist glass card with username input & validation.
- **Waiting Room**: Animated pulse loader showing assigned symbol.
- **Game Screen**: Real-time 3x3 interactive neon grid board.
- **Winner Modal**: Animated modal overlay with countdown bar.

---

## 🚀 Deployment Instructions Placeholder

To deploy on platforms like Render, Railway, or Heroku:
1. Set Environment Variables (`PORT`, `MONGODB_URI`).
2. Build command: `npm install`
3. Start command: `node server.js`
