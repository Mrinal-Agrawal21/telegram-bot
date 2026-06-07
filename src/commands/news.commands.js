const { buildDigest } = require('../services/news.service');

function registerNewsCommands(bot) {
  bot.command('news', async (ctx) => {
    try {
      await ctx.reply('Fetching the latest digest... ⏳');
      const digest = await buildDigest();
      await ctx.reply(digest, { parse_mode: 'Markdown' });
    } catch (err) {
      console.error('Failed to send on-demand news:', err.message);
      await ctx.reply('Could not fetch the news digest at this time.');
    }
  });
}

module.exports = { registerNewsCommands };
