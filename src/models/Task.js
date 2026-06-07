const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  chatId:    { type: Number, required: true, index: true }, // who owns it
  text:      { type: String, required: true },
  remindAt:  { type: Date, default: null },                 // when to ping
  reminded:  { type: Boolean, default: false },             // prevent double-fire
  done:      { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Index that makes the reminder query fast
taskSchema.index({ remindAt: 1, reminded: 1, done: 1 });

module.exports = mongoose.model('Task', taskSchema);
