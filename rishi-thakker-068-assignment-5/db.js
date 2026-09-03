const mongoose = require("mongoose");
const GameHistory = require("./models/GameHistory");

const MONGODB_URI =
  "mongodb+srv://2025rishit_db_user:tALSGuFyTzUcrc4F@game.maygetq.mongodb.net/tic-tac-toe?retryWrites=true&w=majority&appName=game";

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("[mongoClient] Connected to MongoDB");
  } catch (err) {
    console.error("[mongoClient] Failed to connect to MongoDB:", err.message);
  }
}

async function saveGameHistory({ playerX, playerO, winner, totalMoves }) {
  if (mongoose.connection.readyState !== 1) {
    console.warn("[mongoClient] Not connected, skipping save.");
    return null;
  }

  try {
    const record = await GameHistory.create({
      playerX,
      playerO,
      winner,
      totalMoves,
    });
    return record;
  } catch (err) {
    console.error("[mongoClient] Failed to save game history:", err.message);
    return null;
  }
}

async function getGameHistory(limit = 20) {
  if (mongoose.connection.readyState !== 1) {
    return [];
  }

  try {
    const records = await GameHistory.find()
      .sort({ playedAt: -1 })
      .limit(limit)
      .lean();
    return records;
  } catch (err) {
    console.error("[mongoClient] Failed to fetch game history:", err.message);
    return [];
  }
}

module.exports = { connectDB, saveGameHistory, getGameHistory };
