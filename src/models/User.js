const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  chatId:       { type: Number, unique: true, index: true },
  googleTokens: { type: String, default: null },  // ENCRYPTED string
  createdAt:    { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
