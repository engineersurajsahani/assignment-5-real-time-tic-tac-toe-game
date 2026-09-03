Name: Rishi Thakker
Roll No.: 150096725068
Cohort: Sam Altman

Deployed Link : https://assignment-5-real-time-tic-tac-toe-game-pn25.onrender.com/

# Real-Time Tic Tac Toe

A simple 2-player tic tac toe game that runs in the browser and updates in real time using sockets. No login/signup, you just type a username and join. First person to join is X, second is O. Once the game ends the result gets saved to MongoDB and shown in a "Recent Games" list on the page.

## Tech used
- Node.js + Express
- Socket.io (for real-time moves)
- MongoDB with Mongoose (to store game history)

## How to run
```
npm install
node server.js
```
Then open `http://localhost:3000` in two browser tabs to play as both players.

## Features
- Two players join with just a username
- Live board updates with sockets
- Turn validation and win/draw detection
- Game history saved to MongoDB and shown on the page
- Auto reset after a game ends so new players can join
