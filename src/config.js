require('dotenv').config();

const required = [
  'BOT_TOKEN', 'MY_CHAT_ID', 'MONGODB_URI', 'NEWS_API_KEY',
  'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI',
  'ENCRYPTION_KEY',
];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`❌ Missing required env var: ${key}`);
    process.exit(1);
  }
}

module.exports = {
  botToken: process.env.BOT_TOKEN,
  myChatId: Number(process.env.MY_CHAT_ID),
  mongoUri: process.env.MONGODB_URI,
  newsApiKey: process.env.NEWS_API_KEY,
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
  },
  encryptionKey: process.env.ENCRYPTION_KEY,
  timezone: process.env.TZ || 'Asia/Kolkata',
  port: Number(process.env.PORT) || 3000,
};
