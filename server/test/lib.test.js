// Unit tests for the pure logic modules (no database needed).
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { issueChallenge, verifySolution, sha256 } = require('../lib/pow');
const { pendingYield, roundAmount } = require('../lib/staking');
const market = require('../lib/market');
const { JWT_SECRET } = require('../lib/config');

function solve(seed, difficulty) {
  const target = '0'.repeat(difficulty);
  let nonce = 0;
  while (!sha256(seed + nonce).startsWith(target)) nonce++;
  return nonce;
}

describe('proof of work', () => {
  test('accepts a valid solution and returns its hash', () => {
    const c = issueChallenge('alice');
    const nonce = solve(c.seed, c.difficulty);
    const res = verifySolution('alice', c.challenge, nonce);
    assert.equal(res.ok, true);
    assert.ok(res.hash.startsWith('0'.repeat(c.difficulty)));
  });

  test('rejects replaying the same challenge', () => {
    const c = issueChallenge('alice');
    const nonce = solve(c.seed, c.difficulty);
    assert.equal(verifySolution('alice', c.challenge, nonce).ok, true);
    assert.match(verifySolution('alice', c.challenge, nonce).error, /already submitted/);
  });

  test("rejects another user's challenge", () => {
    const c = issueChallenge('alice');
    assert.match(verifySolution('bob', c.challenge, 0).error, /does not belong/);
  });

  test('rejects a nonce that misses the target', () => {
    const c = issueChallenge('alice');
    let bad = 0;
    while (sha256(c.seed + bad).startsWith('0'.repeat(c.difficulty))) bad++;
    assert.match(verifySolution('alice', c.challenge, bad).error, /difficulty/);
  });

  test('rejects malformed nonces and forged or expired tokens', () => {
    const c = issueChallenge('alice');
    assert.match(verifySolution('alice', c.challenge, -1).error, /non-negative/);
    assert.match(verifySolution('alice', c.challenge, 1.5).error, /non-negative/);
    assert.match(verifySolution('alice', 'not-a-jwt', 1).error, /invalid or expired/);

    const forged = jwt.sign({ seed: 'x', uid: 'alice', d: 0, typ: 'pow' }, 'wrong-secret');
    assert.match(verifySolution('alice', forged, 1).error, /invalid or expired/);

    const expired = jwt.sign({ seed: 'y', uid: 'alice', d: 1, typ: 'pow' }, JWT_SECRET, { expiresIn: -10 });
    assert.match(verifySolution('alice', expired, 1).error, /invalid or expired/);
  });

  test('a session token cannot be used as a mining challenge', () => {
    const session = jwt.sign({ id: 'alice' }, JWT_SECRET);
    assert.equal(verifySolution('alice', session, 0).ok, false);
  });
});

describe('staking yield', () => {
  const YEAR = 365 * 24 * 60 * 60 * 1000;

  test('8.5% APY over one year', () => {
    const now = Date.now();
    assert.equal(pendingYield({ stakedAmount: 1000, lastStakedAt: new Date(now - YEAR) }, now), 85);
  });

  test('scales linearly with time and principal', () => {
    const now = Date.now();
    assert.equal(pendingYield({ stakedAmount: 200, lastStakedAt: new Date(now - YEAR / 2) }, now), 8.5);
  });

  test('is zero with nothing staked or no timestamp', () => {
    assert.equal(pendingYield({ stakedAmount: 0, lastStakedAt: new Date(0) }), 0);
    assert.equal(pendingYield({ stakedAmount: 50 }), 0);
  });

  test('never negative if the clock is behind', () => {
    const now = Date.now();
    assert.equal(pendingYield({ stakedAmount: 50, lastStakedAt: new Date(now + 60000) }, now), 0);
  });

  test('roundAmount keeps 8 decimals', () => {
    assert.equal(roundAmount(0.1 + 0.2), 0.3);
    assert.equal(roundAmount(1.123456789), 1.12345679);
  });
});

describe('market oracle', () => {
  test('starts with one hour of seeded history', () => {
    assert.equal(market.getHistory().length, market.MAX_POINTS);
  });

  test('ticks append a point, keep the window size and stay positive', () => {
    for (let i = 0; i < 1000; i++) {
      const { price, point } = market.tick();
      assert.ok(price >= 0.1);
      assert.equal(point.price, price);
    }
    assert.equal(market.getHistory().length, market.MAX_POINTS);
  });

  test('per-tick moves are small (under 1%)', () => {
    let prev = market.getPrice();
    for (let i = 0; i < 500; i++) {
      const { price } = market.tick();
      assert.ok(Math.abs(price - prev) / prev < 0.01, `jump ${prev} -> ${price}`);
      prev = price;
    }
  });

  test('stats include 1h change, high and low', () => {
    const s = market.getStats();
    assert.equal(s.symbol, 'ATH');
    assert.ok(s.high1h >= s.low1h);
    assert.ok(s.price <= s.high1h && s.price >= s.low1h);
  });
});
