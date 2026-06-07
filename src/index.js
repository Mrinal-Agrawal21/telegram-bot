const config = require('./config');
const { connectDB } = require('./db');
const bot = require('./bot');
const { registerTaskCommands } = require('./commands/tasks.commands');
const { registerNewsCommands } = require('./commands/news.commands');
const { registerCalendarCommands } = require('./commands/calendar.commands');
const { startScheduler } = require('./scheduler');
const { startAuthServer } = require('./server');
const { restrictToAllowedUsers, rateLimiter } = require('./middleware/security');

async function main() {
  await connectDB();

  // Apply security middlewares
  bot.use(rateLimiter);
  bot.use(restrictToAllowedUsers);

  // Centralized error handling
  bot.catch((err, ctx) => {
    console.error(`❌ Bot encountered an error for update ${ctx.update.update_id}:`, err);
    ctx.reply('Something went wrong. Please try again later.').catch(() => {});
  });

  bot.start((ctx) => ctx.reply(
    "👋 I'm your second brain.\n\n" +
    "/add <task>  — save a task (add a time to get a reminder)\n" +
    "/tasks       — list tasks\n" +
    "/done <n>    — complete a task\n" +
    "/news        — trigger news digest on-demand\n" +
    "/connectcalendar — link your Google Calendar\n" +
    "/today       — show today's calendar events"
  ));

  registerTaskCommands(bot);
  registerNewsCommands(bot);
  registerCalendarCommands(bot);
  startScheduler(bot);
  startAuthServer();

  // Set the Telegram command menu
  await bot.telegram.setMyCommands([
    { command: 'add', description: 'Save a task' },
    { command: 'tasks', description: 'List tasks' },
    { command: 'today', description: "Today's calendar" },
    { command: 'news', description: 'News digest now' },
    { command: 'connectcalendar', description: 'Link Google Calendar' },
  ]);

  await bot.launch();
  console.log('🤖 Bot running');

  // Graceful shutdown
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
