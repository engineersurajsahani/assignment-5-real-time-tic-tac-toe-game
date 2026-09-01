const mongoose = require("mongoose");

const gameHistorySchema = new mongoose.Schema({
  playerX: { type: String, required: true },
  playerO: { type: String, required: true },
  winner: { type: String, required: true },
  totalMoves: { type: Number, required: true },
  playedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("GameHistory", gameHistorySchema);
