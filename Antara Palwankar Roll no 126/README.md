LIVE DEPLOYED LINK: https://antara-assignment-5-real-time-tic-tac-90at.onrender.com

# ⚡ Real-Time Multiplayer Tic Tac Toe Pro

A real-time multiplayer Tic Tac Toe web application built with **Node.js**, **Express.js**, **Socket.io**, and **MongoDB (Mongoose)** with a Cyber-Glassmorphic UI.

---

## 🌟 Features

- 🎮 **Real-Time Multiplayer**: Instant WebSocket-based move synchronization between 2 players via Socket.io.
- 👤 **User Login & Validation**:
  - Validation for handles (2-20 chars, alphanumeric).
  - First player automatically assigned **X** (First Turn).
  - Second player automatically assigned **O** (Second Turn).
  - Enforced **2-player maximum room limit** (rejects third user with room full alert).
- 🧠 **Server-Side Game Logic**: Authoritative validation for turn order, empty cells, win combinations (8 directions), and draw detection.
- 💾 **Database Integration**:
  - Persistent game records saved with **Mongoose Schema** (`playerX`, `playerO`, `winner`, `winningLine`, `totalMoves`, `playedAt`).
  - Automatic fallback local store ensuring zero crash risk if MongoDB service is offline.
  - Interactive **Match History** modal with live refresh.
- 🎨 **Modern Cyber-Glassmorphic UI**:
  - Glowing animated 3x3 grid with active turn card glows.
  - Celebratory victory confetti particles (HTML5 Canvas).
  - Winner announcement popup with detailed match statistics.
  - Built-in sound effects synthesized via **Web Audio API** (zero external asset dependencies).
  - Fully responsive across desktop, tablet, and mobile browsers.

---

## 📁 Project Structure

```
tic-tac-toe/
├── server.js          # Express server & Socket.io game logic + Mongoose models
├── package.json       # Node.js dependencies and scripts
├── .env               # Environment configuration
├── .env.example       # Example environment configuration
├── public/
│   ├── index.html     # Semantic HTML5 frontend interface
│   ├── style.css      # Cyber-Glassmorphic CSS stylesheet
│   └── script.js      # Socket.io client, game rendering, audio synth & confetti
└── README.md          # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- *(Optional)* **MongoDB** installed locally or a free MongoDB Atlas connection string.

### 2. Installation
Install the project dependencies:
```bash
npm install
```

### 3. Environment Variables
Configure your `.env` file (or copy from `.env.example`):
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/tictactoe
NODE_ENV=development
```

### 4. Run the Server
Start the server:
```bash
npm start
```
Or in development mode with auto-reload:
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

## 🔌 Socket Events Specification

| Event | Direction | Description |
|---|---|---|
| `user-login` | Client ➔ Server | Sends player username for validation and room assignment |
| `login-success` | Server ➔ Client | Confirms login with assigned symbol (`X` or `O`) and player index |
| `login-error` | Server ➔ Client | Returns error if username is invalid or room is full (2 player limit) |
| `players-update` | Server ➔ All Clients | Broadcasts updated list of connected players and count |
| `game-start` | Server ➔ All Clients | Starts match when 2 players join, initializes 3x3 board |
| `make-move` | Client ➔ Server | Sends player's move `{ index: 0-8, symbol: 'X'|'O' }` |
| `move-made` | Server ➔ All Clients | Broadcasts verified move, updated board, and next turn |
| `game-over` | Server ➔ All Clients | Announces winner/draw, winning line combo, and saves to database |
| `reset-game` | Client ➔ Server | Requests round reset |
| `game-reset` | Server ➔ All Clients | Broadcasts clean board state and resets turn to `X` |
| `disconnect` | Server / Client | Handles cleanup and notifies remaining player if opponent leaves |

---

## 📊 Database Schema (MongoDB / Mongoose)

```javascript
const gameHistorySchema = new mongoose.Schema({
  playerX: { type: String, required: true },
  playerO: { type: String, required: true },
  winner: { type: String, required: true }, // 'X', 'O', or 'Draw'
  winnerUsername: { type: String, default: '' },
  totalMoves: { type: Number, required: true },
  boardState: { type: [String], default: [] },
  winningLine: { type: [Number], default: [] },
  playedAt: { type: Date, default: Date.now }
}, { timestamps: true });
```

---

## 🧑‍💻 Author
**Antara Palwankar** (Roll No: 126)
