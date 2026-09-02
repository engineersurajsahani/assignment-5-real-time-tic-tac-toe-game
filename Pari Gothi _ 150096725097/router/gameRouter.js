const express = require('express');
const Game = require('../models/Game');

const router = express.Router();

router.get('/history', async (req, res) => {
  try {
    const games = await Game.find().sort({ createdAt: -1 }).limit(20).lean();
    res.json(games);
  } catch (error) {
    res.status(503).json({ error: 'Game history is unavailable until MongoDB is connected.' });
  }
});

module.exports = router;