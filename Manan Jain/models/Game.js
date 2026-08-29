const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  roomId: { type: String, required: true },
  players: [{ name: String, symbol: { type: String, enum: ['X', 'O'] } }],
  board: [{ type: String, enum: ['X', 'O', null] }],
  winner: { type: String, enum: ['X', 'O', 'draw'], required: true }
}, { timestamps: true });

module.exports = mongoose.model('Game', gameSchema);