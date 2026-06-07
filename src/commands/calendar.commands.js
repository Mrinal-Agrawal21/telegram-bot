const { getAuthUrl, listTodayEvents } = require('../services/calendar.service');
const { decrypt } = require('../services/crypto.service');
const User = require('../models/User');

function registerCalendarCommands(bot) {
  bot.command('connectcalendar', (ctx) =>
    ctx.reply(`Authorize your calendar here:\n${getAuthUrl()}`)
  );

  bot.command('today', async (ctx) => {
    try {
      const user = await User.findOne({ chatId: ctx.chat.id });
      if (!user?.googleTokens) return ctx.reply('Run /connectcalendar first.');

      const tokens = JSON.parse(decrypt(user.googleTokens));
      const events = await listTodayEvents(tokens);
      if (!events.length) return ctx.reply('No events today. 🌴');

      const text = events.map((e) => {
        const when = e.start.dateTime || e.start.date;
        const time = e.start.dateTime
          ? new Date(when).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : 'All day';
        return `📅 ${time} — ${e.summary || '(no title)'}`;
      }).join('\n');

      await ctx.reply(text);
    } catch (err) {
      console.error('Failed to retrieve calendar events:', err.message);
      await ctx.reply('Failed to fetch your calendar. If you just setup credentials, ensure they are correct.');
    }
  });
}

module.exports = { registerCalendarCommands };
