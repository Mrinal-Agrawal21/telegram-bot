const axios = require('axios');
const config = require('../config');

// Simple in-memory cache to save API calls
let cache = { at: 0, data: null };
const CACHE_MS = 30 * 60 * 1000; // 30 minutes

async function fetchHeadlines(country) {
  try {
    const res = await axios.get('https://newsapi.org/v2/top-headlines', {
      params: { country, pageSize: 5, apiKey: config.newsApiKey },
      timeout: 10000,
    });
    
    if (!res.data || !res.data.articles) {
      return 'No headlines found.';
    }

    return res.data.articles
      .filter((a) => a.title && a.url)
      .map((a) => `• ${a.title}\n  ${a.url}`)
      .join('\n\n');
  } catch (err) {
    console.error(`Error fetching headlines for ${country}:`, err.message);
    return `Failed to load headlines for ${country.toUpperCase()}.`;
  }
}

async function buildDigest() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) {
    return cache.data;
  }

  // Fetch India (in) and International (us) headlines in parallel
  const [india, world] = await Promise.all([
    fetchHeadlines('in'),
    fetchHeadlines('us'),
  ]);

  const digest =
    "🗞️ *Good morning! Your briefing*\n\n" +
    `🇮🇳 *India*\n${india || 'No headlines.'}\n\n` +
    `🌍 *World*\n${world || 'No headlines.'}`;

  cache = { at: Date.now(), data: digest };
  return digest;
}

function resetCache() {
  cache = { at: 0, data: null };
}

module.exports = { buildDigest, resetCache };
