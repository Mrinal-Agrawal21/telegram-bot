const express = require('express');
const config = require('./config');
const { exchangeCode } = require('./services/calendar.service');
const { encrypt } = require('./services/crypto.service');
const User = require('./models/User');

function startAuthServer() {
  const app = express();

  app.get('/oauth2callback', async (req, res) => {
    try {
      const { code } = req.query;
      if (!code) return res.status(400).send('Missing code');

      const tokens = await exchangeCode(code);

      // For a single-user bot, tie tokens directly to MY_CHAT_ID.
      await User.findOneAndUpdate(
        { chatId: config.myChatId },
        { googleTokens: encrypt(JSON.stringify(tokens)) },
        { upsert: true }
      );

      res.send('✅ Calendar connected! You can close this tab.');
    } catch (err) {
      console.error('OAuth error:', err.message);
      res.status(500).send('Something went wrong.');
    }
  });

  app.get('/health', (_req, res) => res.send('ok')); // health check endpoint

  app.listen(config.port, () => console.log(`🌐 Auth server running on port ${config.port}`));
}

module.exports = { startAuthServer };
