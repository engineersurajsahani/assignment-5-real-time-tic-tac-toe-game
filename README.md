# Real-Time Tic Tac Toe

A real-time, two-player Tic Tac Toe game built with Express, Socket.IO, and Supabase.

## Live Game

Play online: [assignment-5-real-time-tic-tac-toe-game-smzj.onrender.com](https://assignment-5-real-time-tic-tac-toe-game-smzj.onrender.com/)

## Features

- Real-time multiplayer gameplay with Socket.IO
- Two-player X and O matchmaking
- Turn validation on the server
- Win and draw detection
- Game history saved to Supabase
- Reset and disconnect handling

## Run Locally

### Requirements

- Node.js 18 or newer
- A Supabase project with a `game_history` table

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project directory:

   ```env
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_KEY=your_supabase_anon_key
   ```

3. Start the server from the project directory:

   ```bash
   cd "Prince yadav 150096725032 Tic Tac Toe"
   node server.js
   ```

4. Open [http://localhost:3000](http://localhost:3000) in two browser windows and join with different usernames.

## Supabase Table

The server stores completed games in a table named `game_history` with these columns:

- `player_x`
- `player_o`
- `winner`
- `total_moves`

Keep `.env` private. It is excluded from version control by `.gitignore`.

## Project Structure

```text
.
└── Prince yadav 150096725032 Tic Tac Toe/
   ├── server.js          # Express and Socket.IO server
   ├── public/
   │   ├── index.html     # Game interface
   │   ├── script.js      # Client-side game logic
   │   └── style.css      # Game styling
   ├── package.json
   └── .env               # Local Supabase configuration
```
