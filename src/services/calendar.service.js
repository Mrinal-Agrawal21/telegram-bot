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
