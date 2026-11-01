# 🎮 Real-Time Tic Tac Toe

A real-time, 2-player multiplayer Tic Tac Toe game built with **Node.js**,
**Express**, and **Socket.io**, with match history persisted to **Supabase**.
The UI is styled as a retro handheld game console.

## Database option used

**Supabase** (PostgreSQL + `@supabase/supabase-js`).

## Tech stack

- Node.js + Express — server & static file hosting
- Socket.io — real-time WebSocket communication
- Supabase — stores completed game history
- HTML5 / CSS3 / vanilla JavaScript — frontend, no framework

## Folder structure

```
tic-tac-toe/
├── server.js         # Main server file (Express + Socket.io + Supabase)
├── package.json       # Dependencies
├── .env.example        # Environment variable template
├── public/
│   ├── index.html      # Main HTML file
│   ├── style.css       # Styles (retro console theme)
│   └── script.js       # Client-side Socket.io logic
└── README.md
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project & table

In your Supabase project's SQL editor, run:

```sql
create table game_history (
  id uuid primary key default gen_random_uuid(),
  player_x text not null,
  player_o text not null,
  winner text,               -- 'X' | 'O' | 'Draw'
  total_moves int not null,
  played_at timestamptz default now()
);
```

Grab your **Project URL** and **API key** from Supabase → Settings → API.

### 3. Configure environment variables

Copy the example file and fill in your credentials:

```bash
cp .env.example .env
```

```env
PORT=3000
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-supabase-anon-or-service-role-key
```

> If Supabase credentials are omitted, the app still runs — moves and
> real-time gameplay work normally, but match history won't be saved or
> displayed (the History screen will say the database isn't configured).

### 4. Run the server

```bash
npm start
```

Then open **http://localhost:3000** in two separate browser tabs/windows
(or two devices) to play as Player X and Player O.

## How it works

### Login & player assignment
- The first user to submit a username is assigned **X**; the second is
  assigned **O**.
- A third connection attempt is rejected with a `login-error` ("Game is
  full").
- Usernames must be non-empty, ≤ 20 characters, and unique among current
  players.

### Gameplay
- All moves are validated server-side (correct turn, correct symbol, empty
  cell) before being broadcast, so the server is the single source of
  truth for game state.
- Every move, turn change, and game-over event is broadcast to **all**
  connected clients via Socket.io, keeping both players' boards in sync
  instantly.
- Winner detection checks all 8 winning lines (3 rows, 3 columns, 2
  diagonals) plus a draw when the board fills with no winner.

### Game history
- When a game ends, the server writes a row to the `game_history` table:
  Player X's name, Player O's name, the winner (`X` / `O` / `Draw`), and
  the total number of moves played.
- The frontend's **History** screen (press the **A** button) fetches the
  last 20 matches from `GET /api/history` and displays them.

### Reset & disconnects
- Pressing **Play Again** (after a game ends) or the **B** button sends a
  `reset-game` event. The server clears the board *and* the player list,
  so — per the assignment spec — both users must log in again to start a
  new match.
- If a player disconnects mid-game, the server notifies the remaining
  player, clears the board, and frees up a player slot.

## Socket events reference

| Event | Direction | Payload | Purpose |
|---|---|---|---|
| `user-login` | client → server | `username` | Request to join as a player |
| `login-success` | server → client | `{ username, symbol }` | Confirms login & symbol |
| `login-error` | server → client | `message` | Login rejected (full, duplicate, invalid) |
| `players-update` | server → all | `[{ username, symbol }]` | Current player roster |
| `game-start` | server → all | `{ board, currentTurn, players }` | Fired once 2 players have joined |
| `make-move` | client → server | `{ index, symbol }` | Player attempts a move |
| `move-made` | server → all | `{ index, symbol, board }` | Broadcasts an applied move |
| `move-error` | server → client | `message` | Move rejected (wrong turn, occupied cell, etc.) |
| `turn-update` | server → all | `{ currentTurn }` | Whose turn it is now |
| `game-over` | server → all | `{ result, board, totalMoves }` | Winner or draw declared |
| `reset-game` | client → server | — | Request to reset the game |
| `game-reset` | server → all | — | Confirms reset; clients must log in again |
| `opponent-disconnected` | server → remaining client | `{ message }` | Notifies of the other player leaving |

## Notes on hosting

The app can be deployed as-is to Railway, Render, Fly.io, or similar
Node-friendly hosts — just set `PORT`, `SUPABASE_URL`, and `SUPABASE_KEY`
as environment variables on the platform. (Static hosts like Netlify
alone won't work here since a persistent Node/Socket.io process is
required.)
