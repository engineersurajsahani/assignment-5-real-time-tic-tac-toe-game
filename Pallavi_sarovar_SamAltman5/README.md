# 🎮 Real-Time Multiplayer Tic Tac Toe Game (Rooms Edition)

A complete, student-friendly Real-Time Multiplayer Tic Tac Toe application built according to official assignment specifications using **Node.js**, **Express.js**, **Socket.io**, and **MongoDB + Mongoose**.

---

## 🛠️ Tech Stack

* **Backend**: Node.js, Express.js, Socket.io, Mongoose, Dotenv
* **Frontend**: HTML5, Vanilla CSS3 (Dark Charcoal & Warm Cream Palette), Vanilla JavaScript
* **Database**: MongoDB (via Mongoose ODM)

---

## ✨ Features

* **Separated Architecture**: Clean division between `backend/` and `frontend/` directories.
* **Private Game Rooms**: Users can **Create a Room** (generates unique 6-character code e.g. `A7K9P2`) or **Join a Room** via code or invite link.
* **Invite Link Sharing**: Direct invite link support (`http://localhost:3000/?room=A7K9P2`) with one-click clipboard copy buttons.
* **Dedicated Waiting Room**: Displays room code and invite buttons while waiting for an opponent. Tic Tac Toe board is hidden until 2 players join.
* **Isolated Multi-Room State**: Server handles independent game rooms in a `rooms` Map. Moves in Room A never affect Room B.
* **2-Player Capacity Cap**: First user becomes Player X, second user becomes Player O, 3rd user is rejected.
* **Server-Authoritative Game Engine**: Turn enforcement, cell availability, and socket symbol authentication are calculated strictly on the backend.
* **Real-Time Sync**: Scoped Socket.io broadcasts (`io.to(roomCode).emit(...)`).
* **MongoDB Match History**: Completed games automatically saved to MongoDB with `playerX`, `playerO`, `winner`, `totalMoves`, and `timestamp`.
* **Clean History UI**: Zero hardcoded fake records. Displays clean empty state when no games exist.
* **Auto-Reset Flow**: Match completion shows outcome modal, saves to MongoDB, auto-resets room state, and returns users to landing screen.
* **Scoped Disconnect Cleanup**: Disconnects in Room A clean Room A and notify remaining players without affecting Room B.
* **Modern Non-Blue Design**: Deep Charcoal (`#18191d`), Warm Cream (`#f5f0eb`), Terracotta Coral (`#ff6b4b`), and Mint Green (`#2ec4b6`).

---

## 📁 Directory & File Structure

```text
tic-tac-toe/
│
├── backend/
│   ├── server.js          // Express server, multi-room Socket.io engine & REST API
│   ├── config/
│   │   └── db.js          // MongoDB connection configuration via Mongoose
│   ├── models/
│   │   └── GameHistory.js // Mongoose schema for persistent match records
│   └── .env               // Environment variables (PORT, MONGODB_URI)
│
├── frontend/
│   ├── index.html         // Semantic HTML layout (Create/Join Landing, Waiting Room, Board, Modal, History)
│   ├── css/
│   │   └── style.css      // Modern dark charcoal / warm cream styling & animations
│   └── js/
│       └── script.js      // Socket.io client logic, room controller, DOM updates
│
├── package.json           // Project dependencies and start scripts
├── .gitignore             // Excludes node_modules, .env, and OS system files
└── README.md              // Assignment documentation & setup guide
```

---

## ⚙️ Environment Setup (`backend/.env`)

Create a `backend/.env` file:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/tictactoe
```

---

## 🚀 Installation & Running Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Ensure MongoDB is Running
Start your local MongoDB daemon:
```bash
brew services start mongodb-community
```

### 3. Start the Server
```bash
npm start
```
The server will start at: `http://localhost:3000`

---

## 🧪 How to Test Private Rooms with Two Players

1. Open **Browser Window 1** at `http://localhost:3000`.
2. Under **Create a Room**, enter username **"Pallavi"** and click **Create Room**.
3. A unique room code will be generated (e.g. `A7K9P2`). The screen will show the **Waiting Room**.
4. Click **Copy Invite Link** or copy the Room Code.
5. Open **Browser Window 2** (or an Incognito window) at `http://localhost:3000`.
6. Under **Join a Room**, enter Room Code `A7K9P2` and username **"Rahul"**, then click **Join Room**.
7. Both windows will transition to the active game board via `game-start`.
8. Play turn-based moves. Board moves update instantly across both windows.
9. Upon match completion, the winner modal displays total moves, the result is saved to MongoDB, and the room auto-resets back to the landing screen.

---

## 🔌 Socket.io Events Reference (11 Mandatory Events + Room Events)

| Event Name | Emitter | Receiver | Data Payload | Description |
| :--- | :--- | :--- | :--- | :--- |
| `create-room` | Client | Server | `{ username }` | Generates 6-char room code, assigns player as 'X' |
| `user-login` | Client | Server | `{ username, roomCode }` | Joins existing room code, assigns player as 'O' |
| `login-success` | Server | Client | `{ username, symbol, roomCode, playerNum }` | Confirms room creation/joining |
| `login-error` | Server | Client | `{ message }` | Sent on invalid room code, room full, or missing name |
| `players-update` | Server | Room | `{ players, activeCount, roomCode }` | Broadcasts active player list to specific room |
| `game-start` | Server | Room | `{ roomCode, board, currentTurn, players }` | Starts match when 2 players join room |
| `make-move` | Client | Server | `{ roomCode, index, symbol }` | Sends move request for validation |
| `move-made` | Server | Room | `{ roomCode, board, currentTurn, lastMove }` | Broadcasts move to room sockets |
| `game-over` | Server | Room | `{ winner, winningLine, isDraw, board }` | Broadcasts match outcome & saves to DB |
| `reset-game` | Client | Server | `{}` | Requests room reset |
| `game-reset` | Server | Room | `{ message }` | Resets room state & returns users to landing |
| `disconnect` | Server | Server | N/A | Cleans up room state on player disconnect |

---

## 🗄️ Database & REST API Reference

* **Database Engine**: MongoDB + Mongoose (`GameHistory` model)
* **REST API Endpoint**: `GET /api/history`
* **Sample JSON Output**:
  ```json
  [
    {
      "_id": "6a97e8b41e3854a60a65fb2d",
      "playerX": "Pallavi",
      "playerO": "Rahul",
      "winner": "Pallavi",
      "totalMoves": 7,
      "timestamp": "2026-09-02T14:42:00.000Z"
    }
  ]
  ```

---

## 📝 Submission Information

* **Assignment**: Real-Time Multiplayer Tic Tac Toe Game (Rooms Edition)
* **Status**: Complete & Verified
