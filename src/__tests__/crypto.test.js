const { encrypt, decrypt } = require('../services/crypto.service');

describe('Crypto Service', () => {
  it('should encrypt and decrypt text correctly', () => {
    const rawText = JSON.stringify({ access_token: 'test-token', refresh_token: 'test-refresh' });
    const encrypted = encrypt(rawText);
    expect(encrypted).not.toBe(rawText);

    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(rawText);
  });
});
