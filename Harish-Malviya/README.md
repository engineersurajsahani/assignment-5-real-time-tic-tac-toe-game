
=======
# 🎮 Real-Time Multiplayer Tic-Tac-Toe — Assignment 5

A real-time, two-player multiplayer Tic-Tac-Toe web application built with **Node.js**, **Express.js**, **Socket.IO**, **MongoDB (Mongoose)**, and a modern responsive frontend.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Key Features](#-key-features)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [Socket.IO Real-Time Protocol](#-socketio-real-time-protocol)
- [REST API Endpoints](#-rest-api-endpoints)
- [Environment Configuration](#-environment-configuration)
- [Getting Started](#-getting-started)
- [Gameplay & Architecture Workflow](#-gameplay--architecture-workflow)

---

## 📖 Overview

This application delivers a complete multiplayer gaming experience where two players can create private rooms, join via room codes, and play in real time with synchronized game boards, instant turn validation, winning line detection, and persistent match history saved to MongoDB.

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| **Node.js** | Backend JavaScript runtime |
| **Express.js (v5)** | Web framework & static asset server |
| **Socket.IO (v4)** | Bi-directional, low-latency WebSocket communication |
| **MongoDB & Mongoose (v9)** | Cloud database & schema modeling for game history |
| **Vanilla HTML5 / CSS3 / JavaScript** | Responsive frontend UI with glassmorphism design |
| **dotenv** | Environment variable management |

---

## ✨ Key Features

- ⚡ **Real-Time Synchronous Play**: Sub-millisecond latency for move broadcasting using Socket.IO.
- 🏠 **Custom / Random Room Codes**: Create rooms with custom codes or 6-character auto-generated codes.
- 🛡 **Server-Side Validation**: Turn order, available cell verification, and win/draw condition calculation are enforced on the server to prevent cheating.
- 💾 **Persistent Match History**: Finished matches (players, winner, final board state) are automatically saved to MongoDB.
- 🔄 **In-Room Rematch System**: Players can restart matches seamlessly without re-entering room codes.
- 🔌 **Graceful Disconnection Handling**: Automatic room state cleanup and opponent notification on disconnect.
- 📱 **Fully Responsive UI**: Modern glassmorphism aesthetic optimized for desktop and mobile screens.

---

## 📁 Project Structure

```text
tic tac toe/
├── config/
│   └── db.js              # MongoDB connection setup with graceful fallback
├── models/
│   └── Game.js            # Mongoose schema for match history
├── public/
│   ├── app.js             # Client Socket.IO handlers, UI state & interactions
│   ├── index.html         # Responsive frontend markup
│   └── style.css          # Glassmorphism theme, animations & responsive grid
├── router/
│   └── gameRouter.js      # REST API route handlers for game history
├── .env.example           # Example environment variables template
├── package.json           # Project manifest & npm scripts
├── package-lock.json      # Dependency lock file
├── README.md              # Project documentation
└── server.js              # Express app + Socket.IO server & room state manager
```

---

## 🗄 Database Schema

Finished matches are stored in MongoDB using the `Game` schema:

### `games` Collection

| Field | Type | Required | Description |
|---|---|---|---|
| `roomId` | `String` | Yes | Room identifier code (e.g. `ABC123`) |
| `players` | `Array of Objects` | Yes | List of players: `[{ name: String, symbol: "X" | "O" }]` |
| `board` | `Array of Strings` | Yes | Final 9-cell board state: `["X", "O", null, ...]` |
| `winner` | `String` | Yes | Match outcome: `"X"`, `"O"`, or `"draw"` |
| `createdAt` | `Date` | Auto | Match completion timestamp |
| `updatedAt` | `Date` | Auto | Record update timestamp |

---

## ⚡ Socket.IO Real-Time Protocol

### 📤 Client-to-Server Events

| Event | Payload | Description |
|---|---|---|
| `create_room` | `{ name: string, roomId?: string }` | Creates a new game room and assigns player as `X` |
| `join_room` | `{ name: string, roomId: string }` | Joins an existing waiting room as player `O` |
| `make_move` | `{ roomId: string, index: number }` | Plays a move on board cell index `0` to `8` |
| `restart_game` | `{ roomId: string }` | Resets board and state for an in-room rematch |

### 📥 Server-to-Client Events

| Event | Payload | Description |
|---|---|---|
| `game_updated` | `Game Object` | Broadcasts the updated synchronized game state to all players in the room |

#### `Game Object` Structure:
```json
{
  "roomId": "ROOM42",
  "board": ["X", null, "O", null, "X", null, null, null, null],
  "players": [
    { "id": "socket_id_1", "name": "Player 1", "symbol": "X" },
    { "id": "socket_id_2", "name": "Player 2", "symbol": "O" }
  ],
  "currentTurn": "O",
  "winner": null,
  "winningLine": [],
  "status": "playing"
}
```

---

## 📡 REST API Endpoints

### 1. Health Check
- **Endpoint**: `GET /api/health`
- **Description**: Returns server health and active room count.
- **Response** (`200 OK`):
```json
{
  "status": "ok",
  "activeRooms": 2
}
```

---

### 2. Match History
- **Endpoint**: `GET /api/games/history`
- **Description**: Retrieves the latest 20 completed games sorted by most recent.
- **Response** (`200 OK`):
```json
[
  {
    "_id": "65dd4fa0b431e5001234abcd",
    "roomId": "ROOM42",
    "players": [
      { "name": "Pratik", "symbol": "X" },
      { "name": "Rahul", "symbol": "O" }
    ],
    "board": ["X", "X", "X", "O", "O", null, null, null, null],
    "winner": "X",
    "createdAt": "2026-08-27T06:15:00.000Z",
    "updatedAt": "2026-08-27T06:15:00.000Z"
  }
]
```

---

## ⚙️ Environment Configuration

Create a `.env` file in the `tic tac toe` directory (or use `.env.example` as a template):

```env
PORT=4000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/tictactoe?retryWrites=true&w=majority
```

> **Note:** If `MONGO_URI` is not provided, the real-time gameplay will continue functioning in memory, and MongoDB history saving will gracefully skip.

---

## 🚀 Getting Started

### 1. Navigate to Project Directory
```bash
cd "Pratik Swain Assignment 5/tic tac toe"
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Application
```bash
# Standard start
npm start

# Or with live reload
npm run dev
```

### 4. Open in Browser
Visit **`http://localhost:4000`** in your browser. Open a second tab or window to test 2-player multiplayer locally!

---

## 🕹 Gameplay & Architecture Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Player1 as Player 1 (Host - X)
    actor Player2 as Player 2 (Guest - O)
    participant Client1 as Browser Tab 1
    participant Client2 as Browser Tab 2
    participant Server as Node.js / Socket.IO
    participant DB as MongoDB

    Player1->>Client1: Enters Name & Creates Room
    Client1->>Server: emit("create_room", { name, roomId })
    Server-->>Client1: callback({ game, player: "X" })

    Player2->>Client2: Enters Name & Joins Room Code
    Client2->>Server: emit("join_room", { name, roomId })
    Server->>Server: Updates room status to "playing"
    Server-->>Client1: emit("game_updated", gameState)
    Server-->>Client2: emit("game_updated", gameState)

    Player1->>Client1: Clicks Cell (Move 0)
    Client1->>Server: emit("make_move", { roomId, index: 0 })
    Server->>Server: Validates turn, updates board & turn to "O"
    Server-->>Client1: emit("game_updated", gameState)
    Server-->>Client2: emit("game_updated", gameState)

    Player2->>Client2: Plays moves until game concludes
    Server->>Server: Detects winning line / draw
    Server->>DB: Game.create({ roomId, players, board, winner })
    Server-->>Client1: emit("game_updated", { winner: "X", status: "finished" })
    Server-->>Client2: emit("game_updated", { winner: "X", status: "finished" })
```



Deploy Link:-https://assignment-5-real-time-tic-tac-toe-game-v9en.onrender.com/