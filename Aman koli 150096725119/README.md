<div align="center">
  <h1>🎮 Real-Time Tic-Tac-Toe</h1>
  <p>A multiplayer Tic-Tac-Toe game built with Node.js, Express, Socket.io, and Supabase.</p>

  [![Live Demo](https://img.shields.io/badge/Live_Demo-Play_Now-00b8ff?style=for-the-badge&logo=render)](https://assignment-5-real-time-tic-tac-toe-game-owud.onrender.com)
</div>

<br />

## 🌟 Features
- **Real-Time Gameplay**: Play against your friends in real-time with zero lag using WebSockets (`socket.io`).
- **Database Integration**: Powered by Supabase for managing game states securely.
- **Responsive UI**: A beautiful and dynamic user interface.

## 🚀 Tech Stack
- **Backend**: Node.js, Express.js
- **Real-Time Communication**: Socket.io
- **Database / BaaS**: Supabase
- **Environment**: dotenv

## 📂 Project Structure
```text
Aman koli 150096725119/
├── public/         # Frontend static assets (HTML, CSS, JS)
├── src/            # Backend source files
│   ├── config/     # Supabase client configuration
│   ├── game/       # Game state management
│   └── sockets/    # Socket.io connection handlers
├── server.js       # Express server entry point
├── package.json    # Project metadata and dependencies
└── .env            # Environment variables (ignored in Git)
```

## 🛠️ Local Development

### 1. Clone the repository
```bash
git clone https://github.com/amankoli09/assignment-5-real-time-tic-tac-toe-game.git
cd "assignment-5-real-time-tic-tac-toe-game/Aman koli 150096725119"
```

### 2. Install dependencies
```bash
npm install
```

### 3. Setup Environment Variables
Make sure you have a `.env` file in your directory containing your Supabase connection strings:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Start the server
```bash
npm start
```
The server will be running locally (usually on port 3000). You can test it by opening `http://localhost:3000` in multiple browser tabs to simulate different players.

---
**Assignment**: Assignment 5 - Real-Time Tic Tac Toe  
**Author**: Aman Koli (150096725119)
