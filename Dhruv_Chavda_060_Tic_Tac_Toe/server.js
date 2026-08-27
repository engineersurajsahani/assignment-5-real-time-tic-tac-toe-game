const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

app.use(express.static("public"));

let players = [];
let board = Array(9).fill("");
let turn = "X";
let moves = 0;
let gameOver = false;

const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

function checkWinner() {
    for (const pattern of wins) {
        const [a, b, c] = pattern;

        if (
            board[a] &&
            board[a] === board[b] &&
            board[a] === board[c]
        ) {
            return {
                symbol: board[a],
                pattern
            };
        }
    }

    return null;
}

function reset() {
    players = [];
    board = Array(9).fill("");
    turn = "X";
    moves = 0;
    gameOver = false;
}

async function saveGame(winnerName) {
    const x = players.find(p => p.symbol === "X");
    const o = players.find(p => p.symbol === "O");

    const { error } = await supabase
        .from("games")
        .insert({
            player_x: x?.username,
            player_o: o?.username,
            winner: winnerName,
            moves,
            board
        });

    if (error) console.log(error);
}

io.on("connection", socket => {

    socket.on("user-login", username => {

        username = username.trim();

        if (!username)
            return socket.emit("login-error", {
                message: "Please enter a username"
            });

        if (players.length >= 2)
            return socket.emit("login-error", {
                message: "Game is full"
            });

        if (
            players.some(
                p => p.username.toLowerCase() === username.toLowerCase()
            )
        )
            return socket.emit("login-error", {
                message: "Username already exists"
            });

        const symbol = players.length === 0 ? "X" : "O";

        players.push({
            id: socket.id,
            username,
            symbol
        });

        socket.emit("login-success", {
            username,
            symbol
        });

        io.emit("players-update", {
            players: players.map(p => ({
                username: p.username,
                symbol: p.symbol
            }))
        });

        if (players.length === 2) {

            board = Array(9).fill("");
            turn = "X";
            moves = 0;
            gameOver = false;

            io.emit("game-start", {
                board,
                turn,
                moves,
                players: players.map(p => ({
                    username: p.username,
                    symbol: p.symbol
                }))
            });
        }
    });

    socket.on("make-move", async ({ index, symbol }) => {

        const player = players.find(p => p.id === socket.id);

        if (!player || gameOver)
            return;

        if (player.symbol !== symbol)
            return;

        if (turn !== symbol)
            return;

        if (index < 0 || index > 8 || board[index])
            return;

        board[index] = symbol;
        moves++;

        const win = checkWinner();

        if (win) {

            gameOver = true;

            const winPlayer = players.find(
                p => p.symbol === win.symbol
            );

            io.emit("move-made", {
                board,
                turn: null,
                moves
            });

            io.emit("game-over", {
                winner: win.symbol,
                winnerName: winPlayer.username,
                winningPattern: win.pattern,
                board,
                moves
            });

            await saveGame(winPlayer.username);

            return;
        }

        if (moves === 9) {

            gameOver = true;

            io.emit("move-made", {
                board,
                turn: null,
                moves
            });

            io.emit("game-over", {
                winner: "Draw",
                winnerName: null,
                winningPattern: null,
                board,
                moves
            });

            await saveGame("Draw");

            return;
        }

        turn = turn === "X" ? "O" : "X";

        io.emit("move-made", {
            board,
            turn,
            moves
        });
    });

    socket.on("reset-game", () => {
        reset();
        io.emit("game-reset");
    });

    socket.on("disconnect", () => {

        if (players.some(p => p.id === socket.id)) {
            reset();
            io.emit("game-reset");
        }
    });
});

server.listen(process.env.PORT || 3000, () => {
    console.log("Server running on http://localhost:3000");
});