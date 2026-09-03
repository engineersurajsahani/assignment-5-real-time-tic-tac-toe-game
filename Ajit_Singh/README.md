# Gridlock Tic Tac Toe

A real-time multiplayer Tic Tac Toe game built with Node.js, Express, Socket.IO, and JWT authentication. Players can create an account, join a lobby, create or join a room, and play against another user in real time.

## Project Overview

This project is a browser-based two-player game where:
- users register or log in securely using JWT
- players create live game rooms for other users to join
- the game board is synchronized in real time using Socket.IO
- turns, win detection, reset, and room state are managed server-side
- the frontend is served from the public folder and updates automatically when the server emits game state

## Deployment

- GitHub Repository: https://github.com/ajit-builds/assignment-5-real-time-tic-tac-toe-game.git

## Features

- User registration and login using bcrypt password hashing
- JWT-based authentication for API requests and socket connections
- Real-time lobby with active room listing
- Create and join room functionality
- Live game board updates between players
- Turn validation and win/draw detection
- Option to reset the game after a round ends
- User-friendly UI with a modern game-themed design

## Tech Stack

- Node.js
- Express.js
- Socket.IO
- JWT (jsonwebtoken)
- bcryptjs
- Vanilla JavaScript frontend

## Project Structure

```text
Assignment 5/
└── Ajit Singh/
    ├── public/
    │   ├── app.js
    │   ├── index.html
    │   └── styles.css
    ├── package.json
    ├── README.md
    └── server.js
```

## Installation

From the project folder:

```bash
npm install
```

## Run the Application

```bash
npm start
```

The server starts on:

```text
http://localhost:3000
```

## How to Play

1. Open the app in your browser at http://localhost:3000
2. Create an account or sign in
3. On the lobby screen, click Create room
4. Open a second browser window or use another device/browser
5. Register/login with a second username
6. Join the available room from the second user
7. Take turns placing X and O marks on the board
8. The winner is determined automatically, or a draw is declared if the board fills up

## API Endpoints

### Authentication

#### Register user
```http
POST /api/auth/register
```
Request body:
```json
{
  "username": "player_one",
  "password": "secret123"
}
```

#### Login user
```http
POST /api/auth/login
```
Request body:
```json
{
  "username": "player_one",
  "password": "secret123"
}
```

## Socket Events

The app uses Socket.IO for real-time interactivity.

### Client to server
- `room:create`
- `room:join`
- `room:leave`
- `game:move`
- `game:reset`

### Server to client
- `rooms:list`
- `room:joined`
- `game:state`
- `app:error`

## Important Notes

- User data and room data are stored in memory using JavaScript Maps.
- Data resets when the server restarts.
- The application uses a default JWT secret for development: `tic-tac-toe-development-secret`
- For production use, set a secure environment variable:

```bash
JWT_SECRET=your_secure_secret
```

## License

This project is created for academic/assignment purposes.

## Summary

This assignment demonstrates a complete real-time web application flow using Express, JWT authentication, and Socket.IO for multiplayer interaction. It covers user authentication, live room management, and synchronized game logic in a single full-stack mini project.
