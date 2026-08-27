const mongoose = require('mongoose');

const gameHistorySchema = new mongoose.Schema({
  playerX: {
    type: String,
    required: true,
    trim: true
  },
  playerO: {
    type: String,
    required: true,
    trim: true
  },
  winner: {
    type: String,
    required: true,
    trim: true
  },
  result: {
    type: String,
    required: true,
    enum: ['X', 'O', 'Draw']
  },
  totalMoves: {
    type: Number,
    required: true,
    min: 0
  },
  playedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('GameHistory', gameHistorySchema);
