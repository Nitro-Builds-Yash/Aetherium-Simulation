// Server-verified Proof-of-Work.
// 1. Client asks for a challenge (random seed bound to the user, signed as a short-lived JWT).
// 2. Client searches for a nonce such that SHA-256(seed + nonce) starts with N hex zeros.
// 3. Server re-computes the hash, checks the difficulty and that the challenge was not reused.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, MINING_DIFFICULTY, CHALLENGE_TTL_MS } = require('./config');

const usedSeeds = new Map(); // seed -> expiry timestamp

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function issueChallenge(userId) {
  const seed = crypto.randomBytes(16).toString('hex');
  const token = jwt.sign({ seed, uid: String(userId), d: MINING_DIFFICULTY, typ: 'pow' }, JWT_SECRET, {
    expiresIn: Math.floor(CHALLENGE_TTL_MS / 1000)
  });
  return { challenge: token, seed, difficulty: MINING_DIFFICULTY };
}

function pruneUsed(now) {
  for (const [seed, exp] of usedSeeds) if (exp < now) usedSeeds.delete(seed);
}

// Returns { ok: true, hash } or { ok: false, error }
function verifySolution(userId, challenge, nonce) {
  let payload;
  try {
    payload = jwt.verify(challenge, JWT_SECRET);
  } catch {
    return { ok: false, error: 'Challenge invalid or expired - request a new block template' };
  }
  if (payload.typ !== 'pow' || payload.uid !== String(userId)) {
    return { ok: false, error: 'Challenge does not belong to this wallet' };
  }
  if (!Number.isSafeInteger(nonce) || nonce < 0) {
    return { ok: false, error: 'Nonce must be a non-negative integer' };
  }

  const now = Date.now();
  pruneUsed(now);
  if (usedSeeds.has(payload.seed)) {
    return { ok: false, error: 'Block already submitted' };
  }

  const hash = sha256(payload.seed + nonce);
  if (!hash.startsWith('0'.repeat(payload.d))) {
    return { ok: false, error: 'Hash does not meet the difficulty target' };
  }

  usedSeeds.set(payload.seed, payload.exp * 1000);
  return { ok: true, hash };
}

module.exports = { issueChallenge, verifySolution, sha256 };
