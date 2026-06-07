# The Complete Guide to Building a Telegram "Second Brain" Bot
### From Zero to an Advanced, Scalable & Secure Production System

> **Who this is for:** Anyone — even a total beginner — who wants to build a personal Telegram assistant that stores tasks, sends reminders, reads your Google Calendar, and pushes a daily news digest at 8 AM. By the end you'll have a real, deployed, secure application.
>
> **What you need to know going in:** Basic JavaScript helps, but every concept is explained. If you've never touched Node.js, just follow along carefully — nothing here is skipped.

---

## Table of Contents

1. [What You're Building](#1-what-youre-building)
2. [Core Concepts (Beginner Primer)](#2-core-concepts-beginner-primer)
3. [How the System Fits Together (Architecture)](#3-how-the-system-fits-together-architecture)
4. [Getting Your Tools & Accounts Ready](#4-getting-your-tools--accounts-ready)
5. [Getting All Your Keys & Credentials](#5-getting-all-your-keys--credentials)
6. [Project Setup From Scratch](#6-project-setup-from-scratch)
7. [Phase 1 — Storing Tasks](#7-phase-1--storing-tasks)
8. [Phase 2 — Reminders & The Scheduler](#8-phase-2--reminders--the-scheduler)
9. [Phase 3 — The Daily 8 AM News Digest](#9-phase-3--the-daily-8-am-news-digest)
10. [Phase 4 — Reading Your Google Calendar](#10-phase-4--reading-your-google-calendar)
11. [Phase 5 — Making It Feel Smart (UX Polish)](#11-phase-5--making-it-feel-smart-ux-polish)
12. [Making It Secure (Production Hardening)](#12-making-it-secure-production-hardening)
13. [Making It Scalable](#13-making-it-scalable)
14. [Testing Your Bot](#14-testing-your-bot)
15. [Deploying to the Real World](#15-deploying-to-the-real-world)
16. [Monitoring, Logging & Staying Alive](#16-monitoring-logging--staying-alive)
17. [Troubleshooting & Common Pitfalls](#17-troubleshooting--common-pitfalls)
18. [Roadmap to Advanced Features](#18-roadmap-to-advanced-features)
19. [Glossary](#19-glossary)

---

## 1. What You're Building

A Telegram bot that acts as your "second brain." You talk to it in a normal Telegram chat, and it:

- **Stores your tasks** — "Remember to call the dentist."
- **Reminds you** — at the time you specify, it pings you.
- **Reads your Google Calendar** — "What's on today?"
- **Sends a daily briefing at 8 AM** — top news from India and the world, plus your day's schedule.

You'll build it in **five phases**, each one working and useful on its own, then harden it for security and scale.

**The golden rule to remember throughout:** your bot must run as a **long-lived process that is alive 24/7**. The scheduler that fires reminders and the 8 AM digest needs to be awake at those moments. This single fact shapes how you host it (covered in Section 15).

---

## 2. Core Concepts (Beginner Primer)

If these terms are new, read this once. If you're experienced, skip to Section 3.

- **Node.js** — lets you run JavaScript outside a browser, e.g. on a server. This is the language our whole bot is written in.
- **npm** — Node's package manager. It downloads code libraries other people wrote (like the Telegram library) so you don't reinvent the wheel.
- **API (Application Programming Interface)** — a way for one program to ask another program for data or actions over the internet. We use the Telegram API, Google Calendar API, and a News API.
- **API key / token** — a secret password that proves *you* are the one making API requests. Treat these like real passwords.
- **Environment variable** — a setting (often a secret) stored *outside* your code, so you never accidentally publish a password to GitHub. We keep these in a `.env` file.
- **Database** — where data lives permanently. We use **MongoDB** (stores data as flexible JSON-like documents). If you reboot your server, the database keeps your tasks safe.
- **Cron job** — a task that runs automatically on a schedule (e.g. "every day at 8 AM").
- **Webhook vs Polling** — two ways the bot hears from Telegram. *Polling* means the bot constantly asks "any new messages?" (simplest, no public URL needed). *Webhook* means Telegram pushes messages to your public URL instantly (more efficient at scale).
- **OAuth** — the secure "Sign in with Google" handshake. It lets your bot read your calendar **without ever seeing your Google password.**

---

## 3. How the System Fits Together (Architecture)

Think of four cooperating pieces:

```
        ┌─────────────────────────────────────────────────┐
        │                  YOU (Telegram)                  │
        │   "/add Call mom 6pm"   ·   "/today"   ·   🔔     │
        └───────────────────────┬─────────────────────────┘
                                │  messages in / replies out
                                ▼
        ┌─────────────────────────────────────────────────┐
        │             NODE.JS BACKEND (the brain)          │
        │  • Telegraf  → talks to Telegram                 │
        │  • Command handlers → decide what to do          │
        │  • node-cron → the heartbeat (reminders, 8 AM)   │
        └───┬──────────────┬───────────────┬───────────────┘
            │              │               │
            ▼              ▼               ▼
   ┌────────────────┐ ┌──────────┐ ┌─────────────────┐
   │  MongoDB       │ │ News API │ │ Google Calendar │
   │ (tasks, users, │ │ (India + │ │ API (read your  │
   │  tokens)       │ │  world)  │ │  events)        │
   └────────────────┘ └──────────┘ └─────────────────┘
```

- **Telegram** is the face (input + output).
- **Node.js** is the brain (logic + scheduling).
- **MongoDB** is the memory (survives restarts).
- The **News API** and **Google Calendar API** are external services the brain consults.

---

## 4. Getting Your Tools & Accounts Ready

Install these on your computer first:

1. **Node.js (LTS version)** — download from [nodejs.org](https://nodejs.org). To verify, open a terminal and run:
   ```bash
   node --version    # should print v20.x or higher
   npm --version
   ```
2. **A code editor** — [VS Code](https://code.visualstudio.com) is the standard.
3. **Git** — for version control and deployment ([git-scm.com](https://git-scm.com)).
4. **A MongoDB database** — easiest is a **free MongoDB Atlas** cluster (cloud-hosted, no install). Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas), create a free "M0" cluster, and grab the connection string. (Alternatively install MongoDB locally.)

Accounts you'll need (all have free tiers):
- A **Telegram** account.
- A **Google** account (for Calendar).
- A **News API** account (we'll use NewsAPI.org; the free tier is plenty for a personal bot).

---

## 5. Getting All Your Keys & Credentials

You need four secrets. Collect them all before coding.

### 5.1 Telegram Bot Token
1. Open Telegram and search for **@BotFather**.
2. Send `/newbot`, pick a name and a username ending in `bot`.
3. BotFather replies with a token like `123456789:ABCdefGhIJKlmNoPQRsTUVwxyz`. **Save it.**

### 5.2 Your Telegram Chat ID
The bot needs to know *where* to push the 8 AM digest (since you didn't ask for it in that moment).
1. Search for **@userinfobot** in Telegram and send any message.
2. It replies with your numeric **Id** (e.g. `987654321`). **Save it.**

### 5.3 News API Key
1. Go to [newsapi.org](https://newsapi.org), register, and copy your API key from the dashboard.
2. The free tier allows ~100 requests/day and is intended for development/personal use — perfect here, since a personal bot makes only a couple of calls per day.
3. *(Optional backups for richer coverage: GNews, or the Guardian Open Platform API — both have free tiers. You can swap them in later.)*

### 5.4 Google Calendar OAuth Credentials
This is the fiddliest step. Take it slow.
1. Go to [Google Cloud Console](https://console.cloud.google.com) → create a new **project**.
2. In the search bar, find **"Google Calendar API"** → click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**. Choose **External**, fill the required app name/email. Under **Scopes**, add `.../auth/calendar.readonly`. Under **Test users**, **add your own Google email** (important — keeps it working while in "testing" mode).
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
5. Application type: **Web application**. Add an **Authorized redirect URI** of `http://localhost:3000/oauth2callback` (you'll add your production URL later).
6. Copy the **Client ID** and **Client Secret**. **Save them.**

> ⚠️ **Note on the 7-day token expiry:** while your OAuth app is in "Testing" mode, Google may expire the refresh token after 7 days. For personal use this is fine — just reconnect when it lapses. To make it permanent, publish the app (a short verification process). Section 12 covers this.

---

## 6. Project Setup From Scratch

Open your terminal and run:

```bash
mkdir second-brain-bot
cd second-brain-bot
npm init -y
npm install telegraf mongoose node-cron chrono-node googleapis axios dotenv
npm install --save-dev nodemon
```

What each library does:
| Library | Purpose |
|---|---|
| `telegraf` | Talks to Telegram (cleaner than the older `node-telegram-bot-api`) |
| `mongoose` | Models and queries MongoDB |
| `node-cron` | Runs jobs on a schedule (reminders, 8 AM digest) |
| `chrono-node` | Turns "tomorrow at 5pm" into a real date |
| `googleapis` | Official Google client for reading Calendar |
| `axios` | Makes HTTP requests to the News API |
| `dotenv` | Loads secrets from `.env` |
| `nodemon` (dev) | Auto-restarts the bot while you code |

### Recommended folder structure
A clean structure now saves pain later (this is what makes the project "scalable" at the code level):

```
second-brain-bot/
├── .env                  ← your secrets (NEVER commit this)
├── .gitignore
├── package.json
├── src/
│   ├── index.js          ← entry point: starts everything
│   ├── bot.js            ← Telegraf instance + command wiring
│   ├── config.js         ← reads & validates env vars
│   ├── db.js             ← MongoDB connection
│   ├── models/
│   │   ├── Task.js
│   │   └── User.js
│   ├── services/
│   │   ├── news.service.js
│   │   ├── calendar.service.js
│   │   └── reminder.service.js
│   ├── commands/
│   │   ├── tasks.commands.js
│   │   └── calendar.commands.js
│   ├── scheduler/
│   │   └── index.js      ← all cron jobs
│   └── server.js         ← tiny Express server for OAuth callback
└── README.md
```

> **Why split files like this?** A beginner can put everything in one `bot.js` and it works. But separating **models** (data), **services** (logic), **commands** (Telegram handlers), and the **scheduler** means you can grow each part independently — the foundation of a scalable codebase.

### Create `.gitignore` first (critical for security)
```
node_modules/
.env
*.log
```
This stops you from ever publishing your secrets or huge dependency folders to GitHub.

### Create `.env`
```
BOT_TOKEN=your_telegram_token
MY_CHAT_ID=your_numeric_chat_id
MONGODB_URI=your_mongodb_atlas_connection_string
NEWS_API_KEY=your_newsapi_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
ENCRYPTION_KEY=generate_a_32_byte_hex_key_here
TZ=Asia/Kolkata
PORT=3000
```

> Generate the `ENCRYPTION_KEY` (used later to encrypt Google tokens) by running:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### Create `src/config.js` (validate secrets at startup)
A scalable app **fails fast** if a secret is missing, instead of crashing mysteriously later.
```js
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
```

### Create `src/db.js`
```js
const mongoose = require('mongoose');
const config = require('./config');

async function connectDB() {
  await mongoose.connect(config.mongoUri);
  console.log('✅ MongoDB connected');
}

module.exports = { connectDB };
```

### Add convenient scripts to `package.json`
```json
"scripts": {
  "start": "node src/index.js",
  "dev": "nodemon src/index.js"
}
```
Run the bot in development with `npm run dev`.

---

## 7. Phase 1 — Storing Tasks

**Goal:** add and list tasks. By the end of this phase you have a working bot.

### The data models

`src/models/Task.js`
```js
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  chatId:    { type: Number, required: true, index: true }, // who owns it
  text:      { type: String, required: true },
  remindAt:  { type: Date, default: null },                 // when to ping
  reminded:  { type: Boolean, default: false },             // prevent double-fire
  done:      { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Index that makes the reminder query fast (explained in Phase 2)
taskSchema.index({ remindAt: 1, reminded: 1, done: 1 });

module.exports = mongoose.model('Task', taskSchema);
```

`src/models/User.js`
```js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  chatId:       { type: Number, unique: true, index: true },
  googleTokens: { type: String, default: null },  // ENCRYPTED string (see Phase 4)
  createdAt:    { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
```

> **Why `index: true`?** An index is like a book's index — it lets MongoDB find rows instantly instead of scanning every document. This is the difference between a bot that stays fast with 10 tasks and one that stays fast with 10 million. Adding indexes early is a free scalability win.

### The bot instance — `src/bot.js`
```js
const { Telegraf } = require('telegraf');
const config = require('./config');

const bot = new Telegraf(config.botToken);

module.exports = bot;
```

### Task commands — `src/commands/tasks.commands.js`
```js
const chrono = require('chrono-node');
const Task = require('../models/Task');

function registerTaskCommands(bot) {
  // /add <text>  — optionally with a natural-language time
  bot.command('add', async (ctx) => {
    const input = ctx.message.text.replace(/^\/add/, '').trim();
    if (!input) return ctx.reply('Usage: /add Call mom tomorrow at 6pm');

    // chrono finds a date inside the sentence, if there is one
    const parsed = chrono.parse(input, new Date(), { forwardDate: true });
    const remindAt = parsed.length ? parsed[0].start.date() : null;

    await Task.create({ chatId: ctx.chat.id, text: input, remindAt });

    await ctx.reply(
      remindAt
        ? `✅ Saved. I'll remind you at ${remindAt.toLocaleString('en-IN')}`
        : '✅ Saved to your brain.'
    );
  });

  // /tasks — list open tasks
  bot.command('tasks', async (ctx) => {
    const tasks = await Task.find({ chatId: ctx.chat.id, done: false })
      .sort('remindAt')
      .limit(50);
    if (!tasks.length) return ctx.reply('Nothing pending. 🎉');

    const list = tasks.map((t, i) =>
      `${i + 1}. ${t.text}${t.remindAt ? ` ⏰ ${t.remindAt.toLocaleString('en-IN')}` : ''}`
    ).join('\n');
    await ctx.reply(list);
  });

  // /done <number> — mark the Nth task complete
  bot.command('done', async (ctx) => {
    const n = parseInt(ctx.message.text.replace('/done', '').trim(), 10);
    const tasks = await Task.find({ chatId: ctx.chat.id, done: false }).sort('remindAt');
    const task = tasks[n - 1];
    if (!task) return ctx.reply('No task with that number.');
    task.done = true;
    await task.save();
    await ctx.reply(`✅ Done: ${task.text}`);
  });
}

module.exports = { registerTaskCommands };
```

### Wire it up — `src/index.js`
```js
const config = require('./config');
const { connectDB } = require('./db');
const bot = require('./bot');
const { registerTaskCommands } = require('./commands/tasks.commands');

async function main() {
  await connectDB();

  bot.start((ctx) => ctx.reply(
    "👋 I'm your second brain.\n\n" +
    "/add <task>  — save a task (add a time to get a reminder)\n" +
    "/tasks       — list tasks\n" +
    "/done <n>    — complete a task"
  ));

  registerTaskCommands(bot);

  await bot.launch();   // polling mode — simplest, no public URL needed
  console.log('🤖 Bot running');

  // Graceful shutdown
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
```

Run `npm run dev`, open your bot in Telegram, send `/start`, then `/add Buy milk tomorrow at 9am`. **You now have a working second brain.** 🎉

---

## 8. Phase 2 — Reminders & The Scheduler

**Goal:** the bot proactively pings you when a task is due.

### The key idea (read this — it's the heart of the design)
Don't create a separate timer for each task. Instead, run **one cron job every minute** that asks the database: *"Is anything due now that I haven't reminded about yet?"*

**Why this design wins:** it survives restarts. If your server reboots, every pending reminder is safe in MongoDB and the loop simply picks it up. A `setTimeout`-per-task approach would silently lose all reminders on restart.

### `src/services/reminder.service.js`
```js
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
```

### `src/scheduler/index.js`
```js
const cron = require('node-cron');
const config = require('../config');
const { sendDueReminders } = require('../services/reminder.service');

function startScheduler(bot) {
  // Every minute: check for due reminders
  cron.schedule('* * * * *', () => sendDueReminders(bot), {
    timezone: config.timezone,
  });

  console.log('⏰ Scheduler started');
}

module.exports = { startScheduler };
```

Add to `src/index.js` (inside `main`, after registering commands):
```js
const { startScheduler } = require('./scheduler');
// ...
startScheduler(bot);
```

> ⚠️ **TIME ZONE — THE #1 SILENT BUG.** Cloud servers default to UTC. If you don't pass `{ timezone: 'Asia/Kolkata' }`, your "8 AM" fires at 8 AM UTC = 1:30 PM IST, and reminders land hours off. **Always** set the timezone on every cron job *and* set `TZ=Asia/Kolkata` in your environment. Store all dates in the DB in UTC (Mongo does this automatically) and only convert to local time when *displaying* to the user.

### Understanding the cron syntax
```
 ┌──────── minute (0-59)
 │ ┌────── hour (0-23)
 │ │ ┌──── day of month (1-31)
 │ │ │ ┌── month (1-12)
 │ │ │ │ ┌ day of week (0-6, Sun=0)
 │ │ │ │ │
 * * * * *   → every minute
 0 8 * * *   → every day at 08:00
```

---

## 9. Phase 3 — The Daily 8 AM News Digest

**Goal:** every morning at 8 AM, the bot pushes top headlines (India + world) to you, unprompted.

### `src/services/news.service.js`
```js
const axios = require('axios');
const config = require('../config');

// Simple in-memory cache so we don't waste API calls (helps the free tier)
let cache = { at: 0, data: null };
const CACHE_MS = 30 * 60 * 1000; // 30 minutes

async function fetchHeadlines(country) {
  const res = await axios.get('https://newsapi.org/v2/top-headlines', {
    params: { country, pageSize: 5, apiKey: config.newsApiKey },
    timeout: 10000,
  });
  return res.data.articles
    .filter((a) => a.title && a.url)
    .map((a) => `• ${a.title}\n  ${a.url}`)
    .join('\n\n');
}

async function buildDigest() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;

  // Fetch India and a broad international feed in parallel
  const [india, world] = await Promise.all([
    fetchHeadlines('in'),
    fetchHeadlines('us'), // broad global wires; swap for Guardian API for true world
  ]);

  const digest =
    "🗞️ *Good morning! Your briefing*\n\n" +
    `🇮🇳 *India*\n${india || 'No headlines.'}\n\n` +
    `🌍 *World*\n${world || 'No headlines.'}`;

  cache = { at: Date.now(), data: digest };
  return digest;
}

module.exports = { buildDigest };
```

### Add the 8 AM job to `src/scheduler/index.js`
```js
const { buildDigest } = require('../services/news.service');
// ... inside startScheduler():

cron.schedule('0 8 * * *', async () => {
  try {
    const digest = await buildDigest();
    await bot.telegram.sendMessage(config.myChatId, digest, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('Digest failed:', err.message);
  }
}, { timezone: config.timezone });
```

> **Note on NewsAPI:** there's no single "whole world" country code, so pairing `country=in` (India) with `country=us` (broad international wires) is the common pragmatic choice. For genuinely global coverage with full article text, swap the `world` fetch for the Guardian Open Platform API later. Add a `/news` command too, so you can pull the digest on demand for testing.

---

## 10. Phase 4 — Reading Your Google Calendar

**Goal:** `/today` shows your calendar; and the 8 AM digest can include your schedule.

This is the most involved feature because of OAuth. The flow:
1. You run `/connectcalendar` → bot sends a Google consent link.
2. You approve → Google redirects to your tiny server with a one-time code.
3. The server swaps that code for tokens and **encrypts + stores** them.
4. Forever after, the bot uses the stored **refresh token** to read events.

### Encryption helper — `src/services/crypto.service.js`
**Never store OAuth tokens in plain text.** If your DB ever leaks, plain tokens = full access to someone's calendar. We encrypt them at rest.
```js
const crypto = require('crypto');
const config = require('../config');

const KEY = Buffer.from(config.encryptionKey, 'hex'); // 32 bytes
const ALGO = 'aes-256-gcm';

function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  const enc = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

function decrypt(payload) {
  const buf = Buffer.from(payload, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
```

### Calendar service — `src/services/calendar.service.js`
```js
const { google } = require('googleapis');
const config = require('../config');

function makeOAuthClient() {
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

function getAuthUrl() {
  return makeOAuthClient().generateAuthUrl({
    access_type: 'offline',   // ensures we get a refresh_token
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/calendar.readonly'],
  });
}

async function exchangeCode(code) {
  const oauth2 = makeOAuthClient();
  const { tokens } = await oauth2.getToken(code);
  return tokens; // { access_token, refresh_token, expiry_date, ... }
}

async function listTodayEvents(tokens) {
  const oauth2 = makeOAuthClient();
  oauth2.setCredentials(tokens); // googleapis auto-refreshes using refresh_token
  const calendar = google.calendar({ version: 'v3', auth: oauth2 });

  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date();   end.setHours(23, 59, 59, 999);

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
  });
  return res.data.items || [];
}

module.exports = { getAuthUrl, exchangeCode, listTodayEvents };
```

### The OAuth callback server — `src/server.js`
```js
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

      // For a single-user bot, tie tokens to MY_CHAT_ID.
      // For multi-user, pass chatId via OAuth "state" param (see note below).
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

  app.get('/health', (_req, res) => res.send('ok')); // for uptime monitors

  app.listen(config.port, () => console.log(`🌐 Auth server on :${config.port}`));
}

module.exports = { startAuthServer };
```

> **Multi-user note:** to support many users, generate the auth URL with a `state` parameter set to that user's `chatId`, then read `req.query.state` in the callback to know whose tokens these are. This is the one change that turns a single-user calendar feature into a multi-user one.

### Calendar commands — `src/commands/calendar.commands.js`
```js
const { getAuthUrl, listTodayEvents } = require('../services/calendar.service');
const { decrypt } = require('../services/crypto.service');
const User = require('../models/User');

function registerCalendarCommands(bot) {
  bot.command('connectcalendar', (ctx) =>
    ctx.reply(`Authorize your calendar here:\n${getAuthUrl()}`));

  bot.command('today', async (ctx) => {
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
  });
}

module.exports = { registerCalendarCommands };
```

### Wire calendar into `src/index.js`
```js
const { startAuthServer } = require('./server');
const { registerCalendarCommands } = require('./commands/calendar.commands');
// ... inside main():
registerCalendarCommands(bot);
startAuthServer();
```

Now you can `/connectcalendar`, approve once, and `/today` works. You can also call `listTodayEvents` inside `buildDigest` so your 8 AM briefing includes your schedule — the full "second brain" moment.

---

## 11. Phase 5 — Making It Feel Smart (UX Polish)

These touches make it feel like an assistant, not a command line.

**Inline buttons** — let you tap "✅ Done" instead of typing `/done 3`:
```js
const { Markup } = require('telegraf');

bot.command('tasks', async (ctx) => {
  const tasks = await Task.find({ chatId: ctx.chat.id, done: false }).sort('remindAt');
  for (const t of tasks) {
    await ctx.reply(
      `${t.text}${t.remindAt ? ` ⏰ ${t.remindAt.toLocaleString('en-IN')}` : ''}`,
      Markup.inlineKeyboard([Markup.button.callback('✅ Done', `done_${t._id}`)])
    );
  }
});

bot.action(/done_(.+)/, async (ctx) => {
  await Task.findByIdAndUpdate(ctx.match[1], { done: true });
  await ctx.editMessageText('✅ Completed!');
});
```

**Free-form messages** — accept plain text (no `/` needed) by routing it through chrono:
```js
bot.on('text', async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith('/')) return; // ignore commands here
  const parsed = require('chrono-node').parse(text, new Date(), { forwardDate: true });
  await Task.create({
    chatId: ctx.chat.id,
    text,
    remindAt: parsed.length ? parsed[0].start.date() : null,
  });
  await ctx.reply('✅ Got it.');
});
```

**Set the command menu** so users see options in Telegram's UI:
```js
bot.telegram.setMyCommands([
  { command: 'add', description: 'Save a task' },
  { command: 'tasks', description: 'List tasks' },
  { command: 'today', description: "Today's calendar" },
  { command: 'news', description: 'News digest now' },
  { command: 'connectcalendar', description: 'Link Google Calendar' },
]);
```

---

## 12. Making It Secure (Production Hardening)

Security isn't a feature you add at the end — but here's the consolidated checklist that takes you to "protected level."

**1. Secrets management.**
- Never hardcode secrets; always use env vars. Your `.env` is in `.gitignore`.
- In production, set env vars through your host's dashboard (Railway/Render) or a secrets manager — never commit them.
- Rotate keys if they ever leak. If a token appears in a git commit, consider it compromised even after deletion.

**2. Encrypt sensitive data at rest.** We already encrypt Google tokens (Section 10). Treat any OAuth/refresh token this way.

**3. Restrict who can use the bot.** A public bot token means anyone who finds it can message it. Add an allow-list (`middleware`):
```js
const ALLOWED = [config.myChatId]; // add more chatIds for multi-user
bot.use((ctx, next) => {
  if (ctx.chat && !ALLOWED.includes(ctx.chat.id)) {
    return ctx.reply('Sorry, this is a private bot.');
  }
  return next();
});
```
(For a public multi-user bot, instead store registered users in the DB and check membership.)

**4. Validate & sanitize all input.** Never trust message text. Cap lengths, reject absurd values:
```js
if (input.length > 1000) return ctx.reply('That task is too long.');
```

**5. Rate-limit per user** so nobody (including bugs) can hammer your bot or your API quotas. A simple in-memory limiter:
```js
const hits = new Map();
bot.use((ctx, next) => {
  const id = ctx.chat?.id;
  const now = Date.now();
  const arr = (hits.get(id) || []).filter((t) => now - t < 60000);
  if (arr.length >= 20) return ctx.reply('Slow down a moment ⏳');
  arr.push(now); hits.set(id, arr);
  return next();
});
```
(For multi-instance scale, back this with Redis instead of a `Map` — see Section 13.)

**6. Lock down MongoDB.**
- In Atlas, set a strong DB password and **IP allow-list** (only your server's IP). Avoid `0.0.0.0/0` (open to the world) in production.
- Use a DB user with least privilege (read/write to one database, not admin).

**7. Secure the OAuth callback.** Use the `state` parameter to prevent CSRF and to identify the user. Validate it on return. Always serve the callback over **HTTPS** in production.

**8. Handle errors without leaking.** Never send raw stack traces to users. Log details server-side; show a friendly message. Wrap handlers so one crash doesn't take down the bot:
```js
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('Something went wrong. Try again shortly.').catch(() => {});
});
```

**9. Keep dependencies patched.** Run `npm audit` regularly and update libraries. Outdated packages are a common attack vector.

**10. Use HTTPS + webhook secret token** when you move to webhooks (Section 13) so only Telegram can call your endpoint.

**11. Don't log secrets.** Make sure tokens, keys, and personal data never end up in your logs.

---

## 13. Making It Scalable

"Scalable" means it keeps working well as users and load grow. Here's the path from personal bot to many-user service.

**1. Switch polling → webhooks.** Polling is fine for one user. At scale, webhooks (Telegram pushes updates to your HTTPS URL) are far more efficient:
```js
// Instead of bot.launch():
await bot.launch({
  webhook: {
    domain: 'https://your-domain.com',
    port: config.port,
    secretToken: process.env.WEBHOOK_SECRET, // Telegram echoes this; verify it
  },
});
```

**2. Move scheduling to a proper job queue.** The "check every minute" loop is great for one user. For thousands of reminders, use a real job system:
- **Agenda** — stores jobs in MongoDB (zero extra infra; fits your stack). Great middle step.
- **BullMQ** — backed by Redis; faster and built for high throughput. The choice at serious scale.

These let you schedule a job *per reminder*, support retries, and distribute work across multiple worker processes.

**3. Run multiple instances + a Redis layer.** When one Node process isn't enough:
- Run several instances behind a load balancer.
- Move shared state (rate limits, caches, sessions) into **Redis** so all instances agree.
- ⚠️ Make sure **only one instance runs the cron jobs** (or use a distributed lock / a dedicated "scheduler" service), otherwise you'll send duplicate 8 AM digests.

**4. Database scaling.**
- **Indexes** (we added them in Phase 1) are your first and biggest win.
- Use **pagination** (`.limit()` + `.skip()` or cursor-based) for large lists.
- As data grows, MongoDB Atlas lets you scale the cluster tier or **shard** across machines.

**5. Cache external API calls.** We cache news for 30 minutes. Caching avoids hitting rate limits and speeds responses. At scale, move the cache to Redis so it's shared.

**6. Respect external rate limits.** Telegram limits messages (~30/sec overall, ~1/sec per chat). For mass broadcasts, **queue** messages and throttle. The News API and Google API also have quotas — cache and batch.

**7. Stateless app design.** Keep all persistent state in MongoDB/Redis, none in process memory. This lets you add/remove instances freely — the core principle of horizontal scaling.

**8. Separate concerns into services.** Eventually you can split the bot, the scheduler, and the API workers into separate deployable processes that scale independently. Your folder structure from Section 6 already points this way.

---

## 14. Testing Your Bot

Even a personal project benefits from tests.

**Manual testing checklist:** add a task with/without a time; verify the reminder fires within the minute; run `/news`; connect calendar and run `/today`; restart the server and confirm pending reminders still fire.

**Automated tests** with Jest:
```bash
npm install --save-dev jest
```
Test pure logic (services), not Telegram itself. Example:
```js
// __tests__/news.test.js
jest.mock('axios');
const axios = require('axios');
const { buildDigest } = require('../src/services/news.service');

test('builds a digest from headlines', async () => {
  axios.get.mockResolvedValue({ data: { articles: [{ title: 'Hi', url: 'u' }] } });
  const digest = await buildDigest();
  expect(digest).toContain('India');
});
```
Run with `npx jest`. Add `"test": "jest"` to your scripts.

**Tip:** create a *separate* test bot via BotFather and a *separate* test database, so you never pollute your real data while developing.

---

## 15. Deploying to the Real World

Remember the golden rule: the bot must run **24/7**. That rules out pure serverless (Vercel/Netlify functions). Here are real options, easiest first.

### Option A — Railway or Render (easiest)
1. Push your code to a **GitHub** repo (your `.env` is gitignored, so secrets stay out).
2. Connect the repo to **Railway** (railway.app) or **Render** (render.com).
3. Add all your env vars in their dashboard (including `TZ=Asia/Kolkata`).
4. Set the start command to `npm start`.
5. Deploy. Update `GOOGLE_REDIRECT_URI` to your new public URL and add that URL to Google Cloud's authorized redirect URIs.

> ⚠️ Render's **free** tier sleeps after inactivity, which kills your cron. Use a paid instance (or Railway's always-on) for anything with scheduled jobs.

### Option B — A VPS (most control, ~₹300–500/month)
On DigitalOcean / Hetzner / AWS Lightsail:
```bash
# on the server
sudo apt update && sudo apt install -y nodejs npm
git clone <your-repo> && cd second-brain-bot
npm install --production
npm install -g pm2          # keeps the bot alive & auto-restarts
pm2 start src/index.js --name brain
pm2 startup && pm2 save     # restart on server reboot
```
Set env vars via a `.env` on the server (locked-down permissions: `chmod 600 .env`) or your shell profile. Put **nginx** in front for HTTPS if you use webhooks (use Let's Encrypt for a free certificate).

### Option C — Docker (portable, reproducible)
`Dockerfile`:
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
ENV TZ=Asia/Kolkata
CMD ["node", "src/index.js"]
```
Build and run:
```bash
docker build -t second-brain-bot .
docker run -d --env-file .env --name brain second-brain-bot
```
Docker is the cleanest path to scaling later (it runs identically on any host or orchestrator like Kubernetes).

### CI/CD (advanced, optional)
Add a GitHub Actions workflow that runs your tests on every push and auto-deploys on merge to `main`. This keeps quality high as the project grows.

---

## 16. Monitoring, Logging & Staying Alive

- **Structured logging:** replace `console.log` with a logger like **pino** or **winston** so logs are searchable and leveled (info/warn/error). Never log secrets.
- **Uptime monitoring:** point a free service (UptimeRobot, Better Stack) at your `/health` endpoint so you're alerted if the bot dies.
- **Error tracking:** integrate **Sentry** to capture exceptions with stack traces and get notified.
- **Process management:** `pm2` (VPS) or your host's built-in restart policy ensures the bot comes back after a crash or reboot.
- **Alerts to yourself:** you can even have the bot Telegram-message you when a critical error occurs — your monitoring lives in the same app.

---

## 17. Troubleshooting & Common Pitfalls

| Symptom | Likely cause & fix |
|---|---|
| Reminders fire at the wrong time | Missing `timezone` on cron and/or `TZ` env var. Set both to `Asia/Kolkata`. |
| 8 AM digest never arrives | Host is sleeping (Render free tier) or cron timezone wrong, or `MY_CHAT_ID` incorrect. |
| `409 Conflict` from Telegram | Two instances of the bot running with the same token. Run only one, or use webhooks. |
| Calendar stops working after ~7 days | OAuth app in "Testing" mode expires refresh tokens. Publish the app or reconnect. |
| `redirect_uri_mismatch` on Google login | The redirect URI in `.env` must **exactly** match one listed in Google Cloud Console. |
| MongoDB connection fails | Wrong URI, IP not allow-listed in Atlas, or wrong password. |
| Bot ignores messages | In group chats, Telegram's privacy mode hides messages — disable it via BotFather, or use commands. |
| News API returns errors | Free-tier rate limit hit, or trying to use it in disallowed production context. Cache aggressively. |
| Secrets leaked to GitHub | Rotate **all** keys immediately; deleting the commit is not enough. |

---

## 18. Roadmap to Advanced Features

Once the core works, here's where to grow:

- **Recurring reminders** ("every Monday 9am") — store a cron pattern per task and schedule with Agenda/BullMQ.
- **Natural-language understanding via an LLM** — route free-form text through a language model to extract intent, dates, and structured tasks. This is the leap from "command bot" to "true second brain."
- **Notes & knowledge base** — store free-form notes with tags and full-text search (MongoDB Atlas Search).
- **Voice notes** — accept Telegram voice messages, transcribe them, and save as tasks/notes.
- **Two-way calendar** — not just read, but *create* events from chat.
- **Weather & commute** in the morning digest.
- **Web dashboard** — since you're a MERN developer, build a React frontend that reads the same MongoDB: view tasks, analytics, and history in a browser.
- **Multi-user SaaS** — add the `state`-based OAuth, per-user allow-listing, billing, and you have a product.

---

## 19. Glossary

- **API** — a way for programs to talk over the internet.
- **Token / key** — a secret credential proving who you are to an API.
- **Environment variable** — a config value kept outside code (often secret).
- **Cron** — a scheduler that runs jobs at set times.
- **Polling** — bot repeatedly asks Telegram for new messages.
- **Webhook** — Telegram pushes new messages to your URL instantly.
- **OAuth** — secure delegated login ("Sign in with Google") without sharing your password.
- **Refresh token** — long-lived credential used to get fresh access tokens automatically.
- **Index (database)** — a structure that makes lookups fast.
- **Encryption at rest** — storing data scrambled so a leak doesn't expose it.
- **Rate limiting** — capping how often something can be done, to protect resources.
- **Horizontal scaling** — handling more load by adding more identical instances.
- **Stateless** — keeping no important data in process memory, so instances are interchangeable.
- **CI/CD** — automated testing and deployment on every code change.

---

### Final words
Build it **phase by phase**. Get Phase 1 working before touching Phase 2. Each phase is independently useful and gives you momentum. Add security as you go (it's woven through, not bolted on), and only reach for the scaling tools in Section 13 when you actually have the load to justify them. Start simple, ship early, grow deliberately. 🚀
