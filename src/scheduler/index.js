const cron = require('node-cron');
const config = require('../config');
const { sendDueReminders } = require('../services/reminder.service');
const { buildDigest } = require('../services/news.service');

function startScheduler(bot) {
  // Every minute: check for due reminders
  cron.schedule('* * * * *', () => sendDueReminders(bot), {
    timezone: config.timezone,
  });

  // Daily 8 AM: Send Morning Digest
  cron.schedule('0 8 * * *', async () => {
    try {
      const digest = await buildDigest();
      
      // Attempt to include calendar events
      let calendarText = '';
      try {
        const User = require('../models/User');
        const { decrypt } = require('../services/crypto.service');
        const { listTodayEvents } = require('../services/calendar.service');
        
        const user = await User.findOne({ chatId: config.myChatId });
        if (user && user.googleTokens) {
          const tokens = JSON.parse(decrypt(user.googleTokens));
          const events = await listTodayEvents(tokens);
          if (events.length) {
            const list = events.map((e) => {
              const when = e.start.dateTime || e.start.date;
              const time = e.start.dateTime
                ? new Date(when).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                : 'All day';
              return `• ${time} — ${e.summary || '(no title)'}`;
            }).join('\n');
            calendarText = `\n\n📅 *Today's Schedule*\n${list}`;
          } else {
            calendarText = `\n\n📅 *Today's Schedule*\nNo events scheduled. 🌴`;
          }
        }
      } catch (calErr) {
        console.error('Failed to include calendar in digest:', calErr.message);
      }

      await bot.telegram.sendMessage(config.myChatId, digest + calendarText, { parse_mode: 'Markdown' });
      console.log('📰 Morning digest sent to user');
    } catch (err) {
      console.error('Digest failed:', err.message);
    }
  }, {
    timezone: config.timezone,
  });

  console.log('⏰ Scheduler started');
}

module.exports = { startScheduler };
