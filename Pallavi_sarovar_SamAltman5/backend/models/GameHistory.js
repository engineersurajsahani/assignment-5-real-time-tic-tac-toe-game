const mongoose = require('mongoose');

const gameHistorySchema = new mongoose.Schema({
  playerX: {
    type: String,
    required: [true, 'Player X username is required'],
    trim: true
  },
  playerO: {
    type: String,
    required: [true, 'Player O username is required'],
    trim: true
  },
  winner: {
    type: String,
    required: [true, 'Winner status is required'],
    trim: true // Stores username of winner or 'Draw'
  },
  totalMoves: {
    type: Number,
    required: [true, 'Total moves count is required'],
    min: [0, 'Total moves cannot be negative']
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('GameHistory', gameHistorySchema);
