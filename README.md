# XO TO – Real-Time Multiplayer Tic Tac Toe

A real-time multiplayer Tic Tac Toe game built using Node.js, Express.js, Socket.io, HTML5, CSS3, JavaScript, and MongoDB.

The application allows two players to create and join private game rooms, play Tic Tac Toe in real time, and store completed match results in MongoDB.

## 🚀 Live Demo

Play the game here:

https://assignment-5-real-time-tic-tac-toe-game-jd44.onrender.com/

---

## ✨ Features

- Username-based player login
- Real-time multiplayer gameplay
- Player X joins first
- Player O joins second
- Private game rooms
- Unique 6-character room codes
- Invite link support
- Maximum 2 players per room
- Independent game state for every room
- Real-time move synchronization using Socket.io
- Server-side move validation
- Turn management
- Winner detection
- Draw detection
- Winner visual feedback
- Automatic game reset
- Player disconnect handling
- MongoDB game history
- Match history display
- Responsive user interface
- Connection status indicator
- Active player count
- Deployed using Render

---

## 🎮 How to Play

### 1. Create a Room

Enter your username in the Create a Room section and click:

Create Room

A unique 6-character room code will automatically be generated.

The first player becomes:

Player X

### 2. Share the Room

After creating a room, the generated room code can be shared with another player.

The second player can use the room code or invite link to join the game.

### 3. Join a Room

The second player enters:

- Room Code
- Username

Then clicks:

Join Room

The second player becomes:

Player O

### 4. Waiting for the Opponent

After Player X creates a room, the game does not start immediately.

The first player waits for Player O to join.

Once two players are connected, the game starts automatically.

### 5. Play Tic Tac Toe

Player X gets the first turn.

Players take turns selecting an empty cell on the 3 × 3 board.

The server validates each move before broadcasting the updated game state to both players.

### 6. Win the Game

A player wins when they get three matching symbols:

- Horizontally
- Vertically
- Diagonally

### 7. Draw

If all nine cells are filled and neither player has three matching symbols, the game ends in a draw.

### 8. Game Reset

After the game ends, the result is displayed and the room automatically resets.

Players can return to the landing screen and create or join another game.

---

## 🔐 Private Game Rooms

Each game uses a unique 6-character room code.

Example:

    4PU6T7

Each room maintains its own:

- Players
- Board
- Current turn
- Game status
- Total moves

This ensures that games in different rooms remain independent.

A maximum of two players can join a room.

---

## ⚡ Real-Time Multiplayer

Socket.io is used for real-time communication between the players and the server.

When a player makes a move:

    Player X
       ↓
    Socket.io
       ↓
    Node.js Server
       ↓
    Game State Updated
       ↓
    Socket.io
       ↓
    Player X + Player O

Both players receive the updated board immediately.

---

## 🔄 Socket Events

The application uses the required Socket.io events:

    user-login
    login-success
    login-error
    players-update
    game-start
    make-move
    move-made
    game-over
    reset-game
    game-reset
    disconnect

Additional room functionality is handled using:

    create-room

---

## 🛡️ Server-Side Validation

The server is responsible for validating gameplay actions.

The server checks:

- Whether the player belongs to the room
- Whether the player's symbol is correct
- Whether it is the player's turn
- Whether the selected cell is valid
- Whether the selected cell is empty
- Whether the game is still active

This prevents invalid moves from being accepted by the game.

---

## 🏆 Winner Detection

The server checks all possible winning combinations:

### Rows

    [0, 1, 2]
    [3, 4, 5]
    [6, 7, 8]

### Columns

    [0, 3, 6]
    [1, 4, 7]
    [2, 5, 8]

### Diagonals

    [0, 4, 8]
    [2, 4, 6]

When a winning combination is detected, the game ends and the winning player is displayed.

---

## 💾 MongoDB Game History

Completed games are stored in MongoDB using Mongoose.

Each completed match records:

- Player X
- Player O
- Winner
- Total Moves
- Date and Time

The Match History section displays the stored game results.

If no games have been completed yet, the application displays:

    No games played yet.
    Complete your first match to see it here.

---

## 🔌 Player Disconnection

The server handles player disconnections.

If a player disconnects while inside a room:

- The opponent is informed
- The current room is reset
- The room state is removed
- Players can start a new game

---

## 📱 Responsive Design

The frontend is designed to work across different screen sizes, including:

- Desktop
- Laptop
- Tablet
- Mobile devices

The interface includes responsive game controls, player information, room controls, and the Tic Tac Toe board.

---

## 🛠️ Technologies Used

### Frontend

- HTML5
- CSS3
- JavaScript
- Socket.io Client

### Backend

- Node.js
- Express.js
- Socket.io

### Database

- MongoDB
- Mongoose

### Deployment

- Render

---

## 📁 Project Structure

    Pallavi_sarovar_SamAltman5/
    │
    ├── backend/
    │   ├── config/
    │   │   └── db.js
    │   │
    │   ├── models/
    │   │   └── GameHistory.js
    │   │
    │   └── server.js
    │
    ├── frontend/
    │   ├── css/
    │   │   └── style.css
    │   │
    │   ├── js/
    │   │   └── script.js
    │   │
    │   └── index.html
    │
    ├── package.json
    ├── .gitignore
    └── README.md

---

## ⚙️ Installation

### 1. Clone the Repository

    git clone <YOUR_GITHUB_REPOSITORY_URL>

### 2. Open the Project Directory

    cd Pallavi_sarovar_SamAltman5

### 3. Install Dependencies

    npm install

### 4. Configure MongoDB

Create a `.env` file inside the `backend` folder.

Add your MongoDB connection string:

    MONGODB_URI=your_mongodb_connection_string

Do not commit your `.env` file to GitHub.

### 5. Start the Application

    npm start

The application will run locally at:

    http://localhost:3000

---

## 🌐 Deployment

The application is deployed as a Node.js web service using Render.

### Live Application

https://assignment-5-real-time-tic-tac-toe-game-jd44.onrender.com/

The deployed application uses:

- Node.js
- Express.js
- Socket.io
- MongoDB

The Express server serves the frontend and handles the backend API and real-time Socket.io communication.

---

## 🧪 Testing

The application was tested for the following scenarios:

### Room Management

- Creating a new room
- Generating unique room codes
- Joining an existing room
- Invalid room code
- Room capacity limit
- Maximum two players per room
- Independent room states

### Gameplay

- Player X starts first
- Player O joins second
- Valid moves
- Invalid moves
- Occupied cells
- Turn validation
- Winner detection
- Draw detection
- Real-time move synchronization

### Game Completion

- Winner display
- Draw display
- Total move count
- Automatic room reset
- Returning to the landing screen

### Database

- Saving completed games
- Saving winner information
- Saving total moves
- Saving date and time
- Displaying match history
- Empty history state

### Connection Handling

- Socket connection status
- Player disconnection
- Opponent notification
- Room cleanup

---

## 📊 Game Flow

    Player 1
       │
       ▼
    Create Room
       │
       ▼
    Room Code Generated
       │
       ▼
    Waiting for Player 2
       │
       ▼
    Player 2 Joins
       │
       ▼
    Game Starts
       │
       ▼
    Player X Makes Move
       │
       ▼
    Server Validates Move
       │
       ▼
    Move Broadcast to Players
       │
       ▼
    Player O Makes Move
       │
       ▼
    Continue Until Win/Draw
       │
       ▼
    Save Result to MongoDB
       │
       ▼
    Game Over
       │
       ▼
    Automatic Room Reset

---

## 🔗 API

### Get Match History

    GET /api/history

Returns completed game records stored in MongoDB.

---

## 📌 Project Highlights

This project demonstrates:

- Client-server architecture
- Real-time WebSocket communication
- Socket.io event handling
- Multiplayer game state management
- Private room management
- Server-side validation
- REST API implementation
- MongoDB database integration
- Mongoose models
- Error handling
- Responsive frontend development
- Deployment of a Node.js application

---

## 👩‍💻 Author

**Pallavi**

Real-Time Multiplayer Tic Tac Toe

Assignment 5
