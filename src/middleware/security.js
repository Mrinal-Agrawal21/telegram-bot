const config = require('../config');

// Allowed list check - restrict bot strictly to MY_CHAT_ID (personal bot configuration)
function restrictToAllowedUsers(ctx, next) {
  const chatId = ctx.chat?.id;
  if (!chatId) return next();

  if (chatId !== config.myChatId) {
    console.warn(`⚠️ Access denied for unauthorized user ID: ${chatId}`);
    return ctx.reply('Sorry, this is a private personal bot. Access denied.');
  }

  return next();
}

// Rate limiter per user (max 20 messages per minute)
const hits = new Map();
function rateLimiter(ctx, next) {
  const id = ctx.chat?.id;
  if (!id) return next();

  const now = Date.now();
  // Filter timestamps to only keep hits within the last 60 seconds
  const timestamps = (hits.get(id) || []).filter((t) => now - t < 60000);
  
  if (timestamps.length >= 20) {
    return ctx.reply('Slow down a moment! ⏳ You are sending messages too quickly.');
  }
  
  timestamps.push(now);
  hits.set(id, timestamps);
  
  return next();
}

module.exports = {
  restrictToAllowedUsers,
  rateLimiter
};
