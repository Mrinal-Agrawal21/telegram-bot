const Task = require('../models/Task');

async function sendDueReminders(bot) {
  const now = new Date();
  const due = await Task.find({
    remindAt: { $lte: now },   // due now or earlier
    reminded: false,
    done: false,
  }).limit(100);

  for (const task of due) {
    try {
      await bot.telegram.sendMessage(task.chatId, `🔔 Reminder: ${task.text}`);
      task.reminded = true;
      await task.save();        // mark so it never fires twice
    } catch (err) {
      console.error(`Failed to remind task ${task._id}:`, err.message);
      // leave reminded=false so it retries next minute
    }
  }
}

module.exports = { sendDueReminders };
