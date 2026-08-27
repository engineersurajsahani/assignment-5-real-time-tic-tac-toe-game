require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const server = http.createServer(app);


const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);



app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});


const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});



let players = [];
let board = ["", "", "", "", "", "", "", "", ""];
let currentTurn = "X";
let gameStarted = false;
let gameOver = false;
let totalMoves = 0;

const winningPatterns = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
];


function resetGame() {
    board = ["", "", "", "", "", "", "", "", ""];
    currentTurn = "X";
    gameStarted = false;
    gameOver = false;
    totalMoves = 0;
}

function checkWinner() {
    for (let pattern of winningPatterns) {
        const [a,b,c] = pattern;

        if (
            board[a] &&
            board[a] === board[b] &&
            board[b] === board[c]
        ) {
            return board[a];
        }
    }

    return null;
}

function isDraw() {
    return board.every(cell => cell !== "");
}



async function saveGameHistory(winner) {

    const playerX = players.find(p => p.symbol === "X");
    const playerO = players.find(p => p.symbol === "O");

    if (!playerX || !playerO) return;

    const { error } = await supabase
        .from("game_history")
        .insert([
            {
                player_x: playerX.username,
                player_o: playerO.username,
                winner: winner,
                total_moves: totalMoves
            }
        ]);

    if (error) {
        console.log("Supabase Error:", error.message);
    } else {
        console.log("Game saved successfully");
    }
}



io.on("connection", (socket) => {

    console.log("Connected:", socket.id);



    socket.on("user-login", (username) => {

        username = username.trim();

        if (!username) {
            socket.emit("login-error", "Enter a username");
            return;
        }

        if (players.length >= 2) {
            socket.emit("login-error", "Game is full");
            return;
        }

        const exists = players.find(
            p => p.username.toLowerCase() === username.toLowerCase()
        );

        if (exists) {
            socket.emit("login-error", "Username already exists");
            return;
        }

        const symbol = players.length === 0 ? "X" : "O";

        players.push({
            id: socket.id,
            username,
            symbol
        });

        socket.username = username;
        socket.symbol = symbol;

        socket.emit("login-success", {
            username,
            symbol
        });

        io.emit("players-update", players);

        if (players.length === 2) {

            gameStarted = true;

            io.emit("game-start", {
                players,
                turn: currentTurn
            });
        }
    });


    socket.on("make-move", async (index) => {

        if (!gameStarted || gameOver) return;

        if (socket.symbol !== currentTurn) return;

        if (board[index] !== "") return;

        board[index] = socket.symbol;
        totalMoves++;

        const winner = checkWinner();

        if (winner) {

            gameOver = true;

            const winnerPlayer = players.find(
                p => p.symbol === winner
            );

            await saveGameHistory(winnerPlayer.username);

            io.emit("game-over", {
                winner: winner,
                winnerName: winnerPlayer.username,
                board
            });

            return;
        }

        if (isDraw()) {

            gameOver = true;

            await saveGameHistory("Draw");

            io.emit("game-over", {
                winner: "Draw",
                winnerName: "Draw",
                board
            });

            return;
        }

        currentTurn = currentTurn === "X" ? "O" : "X";

        io.emit("move-made", {
            board,
            turn: currentTurn
        });
    });



    socket.on("reset-game", () => {

        resetGame();
        players = [];

        io.emit("game-reset");
        io.emit("players-update", players);
    });



    socket.on("disconnect", () => {

        console.log("Disconnected:", socket.id);

        players = players.filter(
            player => player.id !== socket.id
        );

        resetGame();

        io.emit("players-update", players);
        io.emit("game-reset");
    });
});



const PORT = 3000;

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});