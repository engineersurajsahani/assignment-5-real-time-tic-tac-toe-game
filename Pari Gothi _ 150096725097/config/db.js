const mongoose = require('mongoose');
//mongoose connection
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('your-username')) {
    console.log('MongoDB skipped: set MONGO_URI in .env to enable game history.');
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
  }
}

module.exports = connectDB;