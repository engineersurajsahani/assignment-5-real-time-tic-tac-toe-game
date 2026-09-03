# Assignment 5 - Real-Time Tic Tac Toe
https://saiyashpoojari-assignment-5-real-time.onrender.com (Render URL)

## Overview

A real-time multiplayer Tic Tac Toe game built using Node.js, Express.js, Socket.io and Supabase.

## Features

- Username-based player login
- Automatic X and O player assignment
- Two-player limit
- Real-time gameplay using Socket.io
- Turn management
- Winner and draw detection
- Winner notification
- Automatic game reset
- Game history stored in Supabase
- Responsive web interface
- Connection status and active player display

## Technologies

- Node.js
- Express.js
- Socket.io
- Supabase
- HTML5
- CSS3
- JavaScript

## Project Structure

All Assignment 5 project files are organized inside the `Saiyash Poojari` folder.

## Database

Supabase is used to store completed game history including:

- Player X
- Player O
- Winner
- Date and time
- Total moves

## Running the Project

Install dependencies:

    npm install

Create a `.env` file with the required Supabase configuration.

Start the server:

    node server.js

The application runs on the configured local server port.

## Deployment

The application is deployed using Render.
