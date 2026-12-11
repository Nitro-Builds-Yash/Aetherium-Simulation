const { STAKING_APY } = require('./config');

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// Yield earned since the last time the position was touched (simple interest per period;
// it compounds because every stake/unstake rolls the pending yield into the principal).
function pendingYield(user, now = Date.now()) {
  const staked = user.stakedAmount || 0;
  if (staked <= 0 || !user.lastStakedAt) return 0;
  const elapsed = Math.max(0, now - new Date(user.lastStakedAt).getTime());
  return roundAmount(staked * STAKING_APY * (elapsed / YEAR_MS));
}

// Amounts are kept to 8 decimal places (like satoshis) to avoid float drift.
function roundAmount(n) {
  return Math.round(n * 1e8) / 1e8;
}

module.exports = { pendingYield, roundAmount };
