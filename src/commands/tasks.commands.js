const chrono = require('chrono-node');
const { Markup } = require('telegraf');
const Task = require('../models/Task');

function registerTaskCommands(bot) {
  // /add <text> — optionally with a natural-language time
  bot.command('add', async (ctx) => {
    const input = ctx.message.text.replace(/^\/add/, '').trim();
    if (!input) return ctx.reply('Usage: /add Call mom tomorrow at 6pm');

    const parsed = chrono.parse(input, new Date(), { forwardDate: true });
    const remindAt = parsed.length ? parsed[0].start.date() : null;

    let taskText = input;
    if (parsed.length) {
      const dateText = parsed[0].text;
      taskText = input.replace(dateText, '').replace(/\s+/g, ' ').trim();
      if (!taskText) taskText = input;
    }

    await Task.create({ chatId: ctx.chat.id, text: taskText, remindAt });

    await ctx.reply(
      remindAt
        ? `✅ Saved: "${taskText}"\n⏰ Reminder set for ${remindAt.toLocaleString('en-IN')}`
        : `✅ Saved to your brain: "${taskText}"`
    );
  });

  // /tasks — list open tasks with inline buttons
  bot.command('tasks', async (ctx) => {
    const tasks = await Task.find({ chatId: ctx.chat.id, done: false })
      .sort('remindAt')
      .limit(10);
    if (!tasks.length) return ctx.reply('Nothing pending. 🎉');

    const list = tasks.map((t, i) =>
      `${i + 1}. ${t.text}${t.remindAt ? ` ⏰ ${t.remindAt.toLocaleString('en-IN')}` : ''}`
    ).join('\n');

    const buttons = tasks.map((t, i) => Markup.button.callback(`Done ${i + 1}`, `done_${t._id}`));
    const keyboard = [];
    for (let i = 0; i < buttons.length; i += 3) {
      keyboard.push(buttons.slice(i, i + 3));
    }

    await ctx.reply(
      `📋 *Pending Tasks:*\n\n${list}`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(keyboard)
      }
    );
  });

  // /done <number> — fallback CLI completion
  bot.command('done', async (ctx) => {
    const n = parseInt(ctx.message.text.replace('/done', '').trim(), 10);
    if (isNaN(n)) return ctx.reply('Usage: /done <number>');
    const tasks = await Task.find({ chatId: ctx.chat.id, done: false }).sort('remindAt');
    const task = tasks[n - 1];
    if (!task) return ctx.reply('No task with that number.');
    task.done = true;
    await task.save();
    await ctx.reply(`✅ Done: ${task.text}`);
  });

  // Inline action handler to mark task complete
  bot.action(/done_(.+)/, async (ctx) => {
    try {
      const taskId = ctx.match[1];
      const task = await Task.findById(taskId);
      if (!task) return ctx.answerCbQuery('Task not found.');
      if (task.done) return ctx.answerCbQuery('Already completed.');

      task.done = true;
      await task.save();

      await ctx.answerCbQuery(`Completed: ${task.text}`);

      const tasks = await Task.find({ chatId: ctx.chat.id, done: false })
        .sort('remindAt')
        .limit(10);

      if (!tasks.length) {
        await ctx.editMessageText('Nothing pending. 🎉');
        return;
      }

      const list = tasks.map((t, i) =>
        `${i + 1}. ${t.text}${t.remindAt ? ` ⏰ ${t.remindAt.toLocaleString('en-IN')}` : ''}`
      ).join('\n');

      const buttons = tasks.map((t, i) => Markup.button.callback(`Done ${i + 1}`, `done_${t._id}`));
      const keyboard = [];
      for (let i = 0; i < buttons.length; i += 3) {
        keyboard.push(buttons.slice(i, i + 3));
      }

      await ctx.editMessageText(
        `📋 *Pending Tasks:*\n\n${list}`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard(keyboard)
        }
      );
    } catch (err) {
      console.error('Callback error:', err.message);
      await ctx.answerCbQuery('Error updating task.');
    }
  });

  // Handle free-form text messages (no slash command required)
  bot.on('text', async (ctx, next) => {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return next(); // Ignore command messages here

    const parsed = chrono.parse(text, new Date(), { forwardDate: true });
    const remindAt = parsed.length ? parsed[0].start.date() : null;

    let taskText = text;
    if (parsed.length) {
      const dateText = parsed[0].text;
      taskText = text.replace(dateText, '').replace(/\s+/g, ' ').trim();
      if (!taskText) taskText = text;
    }

    await Task.create({ chatId: ctx.chat.id, text: taskText, remindAt });

    await ctx.reply(
      remindAt
        ? `✅ Saved: "${taskText}"\n⏰ Reminder set for ${remindAt.toLocaleString('en-IN')}`
        : `✅ Saved to your brain: "${taskText}"`
    );
  });
}

module.exports = { registerTaskCommands };
