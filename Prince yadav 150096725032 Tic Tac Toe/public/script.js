const socket = io();


const loginSection = document.getElementById("login-section");
const gameSection = document.getElementById("game-section");

const usernameInput = document.getElementById("username");
const loginBtn = document.getElementById("login-btn");
const loginMessage = document.getElementById("login-message");

const playerX = document.getElementById("player-x");
const playerO = document.getElementById("player-o");

const activePlayers = document.getElementById("active-players");

const mySymbolDisplay = document.getElementById("my-symbol");

const turnDisplay = document.getElementById("turn");

const gameMessage = document.getElementById("game-message");

const resetBtn = document.getElementById("reset-btn");

const connectionStatus =
    document.getElementById("connection-status");

const connectionDot =
    document.getElementById("connection-dot");

const cells = document.querySelectorAll(".cell");



let myUsername = "";
let mySymbol = "";

let gameActive = false;


loginBtn.addEventListener("click", () => {

    const username = usernameInput.value.trim();

    if (username === "") {

        loginMessage.textContent =
            "Please enter a username.";

        return;
    }

    socket.emit("user-login", username);

});



usernameInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {

        loginBtn.click();

    }

});



socket.on("login-success", (data) => {

    myUsername = data.username;

    mySymbol = data.symbol;

    console.log(
        `Logged in as ${myUsername} (${mySymbol})`
    );


    gameSection.style.display = "block";

    mySymbolDisplay.textContent = mySymbol;

    loginMessage.textContent =
        `Welcome ${myUsername}! You are ${mySymbol}.`;

});



socket.on("login-error", (message) => {

    loginMessage.textContent = message;

});



socket.on("players-update", (players) => {

    console.log("Players:", players);


    activePlayers.textContent =
        `Active Players: ${players.length}/2`;


    playerX.textContent = "Waiting...";
    playerO.textContent = "Waiting...";


    players.forEach((player) => {

        if (player.symbol === "X") {

            playerX.textContent =
                player.username;

        }

        if (player.symbol === "O") {

            playerO.textContent =
                player.username;

        }

    });

});



socket.on("game-start", (data) => {

    console.log("Game started!");

    gameActive = true;


    loginSection.style.display = "none";


    gameSection.style.display = "block";


    clearBoard();


    updateTurn(data.turn);


    gameMessage.textContent =
        "Game started! Make your move.";

});



cells.forEach((cell) => {

    cell.addEventListener("click", () => {

  
        if (!gameActive) {

            return;

        }


        const index =
            Number(cell.dataset.index);


        if (cell.textContent !== "") {

            return;

        }


        console.log(
            "Making move at:",
            index
        );


     
        socket.emit("make-move", index);

    });

});




socket.on("move-made", (data) => {

    console.log("Move received:", data);


   
    updateBoard(data.board);



    updateTurn(data.turn);

});




function updateTurn(turn) {

    turnDisplay.textContent =
        `Turn: Player ${turn}`;


    if (turn === mySymbol) {

        gameMessage.textContent =
            "🟢 Your turn!";

    } else {

        gameMessage.textContent =
            "⏳ Opponent's turn...";

    }

}




socket.on("game-over", (data) => {

    console.log("Game Over:", data);



    updateBoard(data.board);


  
    gameActive = false;


    if (data.winner === "Draw") {

        turnDisplay.textContent =
            "Game Draw!";

        gameMessage.textContent =
            "🤝 It's a draw!";

    } else {

        turnDisplay.textContent =
            `🏆 ${data.winnerName} Wins!`;


        if (data.winner === mySymbol) {

            gameMessage.textContent =
                "🎉 You won!";

        } else {

            gameMessage.textContent =
                "😔 You lost!";

        }

    }

});



resetBtn.addEventListener("click", () => {

    console.log("Reset requested");

    socket.emit("reset-game");

});



socket.on("game-reset", () => {

    console.log("Game reset");



    clearBoard();



    gameActive = false;



    myUsername = "";
    mySymbol = "";


    mySymbolDisplay.textContent = "-";



    loginSection.style.display = "block";



    gameSection.style.display = "none";



    usernameInput.value = "";



    loginMessage.textContent =
        "Game reset. Enter your username to join again.";

    gameMessage.textContent = "";

    turnDisplay.textContent =
        "Waiting for players...";



    playerX.textContent = "Waiting...";
    playerO.textContent = "Waiting...";

    activePlayers.textContent =
        "Active Players: 0/2";

});



function updateBoard(board) {

    cells.forEach((cell, index) => {

        cell.textContent =
            board[index];


        if (board[index] !== "") {

            cell.classList.add(
                board[index].toLowerCase()
            );

        } else {

            cell.classList.remove("x", "o");

        }

    });

}




function clearBoard() {

    cells.forEach((cell) => {

        cell.textContent = "";

        cell.classList.remove("x", "o");

    });

}



socket.on("connect", () => {

    console.log(
        "Connected to server:",
        socket.id
    );


    connectionStatus.textContent =
        "Connected";

    connectionDot.classList.add("connected");

});




socket.on("disconnect", () => {

    console.log(
        "Disconnected from server."
    );


    connectionStatus.textContent =
        "Disconnected";

    connectionDot.classList.remove(
        "connected"
    );


    gameActive = false;

    gameMessage.textContent =
        "Connection lost. Please refresh the page.";

});