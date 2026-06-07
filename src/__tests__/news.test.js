jest.mock('axios');
const axios = require('axios');
const { buildDigest, resetCache } = require('../services/news.service');

// Clear the cache before each test run to avoid cache interference
beforeEach(() => {
  resetCache();
});

describe('News Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should build news digest correctly from headlines API data', async () => {
    axios.get.mockResolvedValueOnce({
      data: {
        articles: [
          { title: 'India News 1', url: 'https://news.in/1' }
        ]
      }
    });

    axios.get.mockResolvedValueOnce({
      data: {
        articles: [
          { title: 'World News 1', url: 'https://news.world/1' }
        ]
      }
    });

    const digest = await buildDigest();
    
    expect(digest).toContain('Good morning!');
    expect(digest).toContain('India');
    expect(digest).toContain('• India News 1');
    expect(digest).toContain('World News 1');
  });

  it('should handle API errors gracefully', async () => {
    axios.get.mockRejectedValue(new Error('Network Error'));

    const digest = await buildDigest();

    expect(digest).toContain('Good morning!');
    expect(digest).toContain('Failed to load headlines');
  });
});
