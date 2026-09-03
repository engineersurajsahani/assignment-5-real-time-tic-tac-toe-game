# Real-Time Tic Tac Toe

## Project Overview

A real-time two-player Tic Tac Toe game built using Node.js, Express.js, Socket.io, HTML5, CSS3, JavaScript, and Supabase.

The application allows two users to join a game using usernames. The first player is assigned X and the second player is assigned O. Game moves are synchronized between both players in real time.

## Technologies Used

- Node.js
- Express.js
- Socket.io
- Supabase
- HTML5
- CSS3
- JavaScript
- CORS
- dotenv

## Features

- Username-based login
- Automatic X and O player assignment
- Maximum two players per game
- Real-time game synchronization
- Turn management
- Winner detection
- Draw detection
- Winner notification
- Automatic game reset
- Login required again after reset
- Game history storage
- Game history display
- Total move tracking
- Connection status
- Active player count
- Responsive user interface

## Database

Supabase is used to store game history.

The `game_history` table contains:

- Player X username
- Player O username
- Winner
- Played date and time
- Total moves

## Socket Events

The application uses Socket.io events for real-time communication:

- `user-login`
- `login-success`
- `login-error`
- `players-update`
- `game-start`
- `make-move`
- `move-made`
- `game-over`
- `reset-game`
- `game-reset`
- `disconnect`

## Project Structure

```text
Saiyash Poojari/
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md