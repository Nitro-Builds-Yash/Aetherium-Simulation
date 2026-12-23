// Central place for runtime configuration so every module agrees on the same values.
const crypto = require('crypto');

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  // Never ship a hard-coded fallback secret: anyone reading the repo could forge tokens.
  // A random per-process secret keeps local dev working (tokens just expire on restart).
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('[config] JWT_SECRET not set - using a random secret for this process. Set it in server/.env.');
}

module.exports = {
  JWT_SECRET,
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/crypto_simulation',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || '*',
  // Number of reverse proxies in front of the app (0 = none). Render/Heroku/nginx: 1
  TRUST_PROXY: Number(process.env.TRUST_PROXY || 0),

  // Economy parameters
  MINING_REWARD: 5,
  MINING_DIFFICULTY: 4, // number of leading hex zeros required in the SHA-256 hash
  CHALLENGE_TTL_MS: 5 * 60 * 1000,
  STAKING_APY: 0.085,
  MAX_TX_AMOUNT: 1_000_000
};
