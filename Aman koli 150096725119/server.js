const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const handleSocketConnection = require('./src/sockets/socketHandler');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Initialize socket handling
handleSocketConnection(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
