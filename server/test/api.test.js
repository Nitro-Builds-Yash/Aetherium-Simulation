// End-to-end API tests against a real MongoDB.
// Runs when MONGO_TEST_URI is set (GitHub Actions provides a MongoDB service container):
//   MONGO_TEST_URI=mongodb://127.0.0.1:27017/aetherium_test npm test
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.NODE_ENV = 'test';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');

const { createApp } = require('../app');
const { sha256 } = require('../lib/pow');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_TEST_URI;
const skip = !MONGO_URI && 'set MONGO_TEST_URI to run API tests';

describe('API', { skip }, () => {
  let app, server, port;

  before(async () => {
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.db.dropDatabase();
    await User.syncIndexes();
    ({ app, server } = createApp());
    await new Promise((r) => server.listen(0, r));
    port = server.address().port;
  });

  after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((r) => server.close(r));
  });

  const signup = async (username, password = 'secret123') => {
    const res = await request(app).post('/api/auth/signup').send({ username, password });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const login = await request(app).post('/api/auth/login').send({ username, password });
    assert.equal(login.status, 200);
    return { token: login.body.token, user: login.body.user };
  };
  const as = (token) => ({
    get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
    post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${token}`).send(body)
  });

  describe('auth', () => {
    test('signup validates input', async () => {
      assert.equal((await request(app).post('/api/auth/signup').send({ username: 'ab', password: 'secret123' })).status, 400);
      assert.equal((await request(app).post('/api/auth/signup').send({ username: 'valid_name', password: '123' })).status, 400);
      assert.equal((await request(app).post('/api/auth/signup').send({ username: { $gt: '' }, password: 'secret123' })).status, 400);
    });

    test('new users get a 0x wallet and 100 ATH', async () => {
      const { token } = await signup('alice');
      const res = await as(token).get('/api/wallet/profile');
      assert.equal(res.status, 200);
      assert.match(res.body.walletAddress, /^0x[0-9a-f]{40}$/);
      assert.equal(res.body.balance, 100);
    });

    test('duplicate usernames are rejected', async () => {
      const res = await request(app).post('/api/auth/signup').send({ username: 'alice', password: 'secret123' });
      assert.equal(res.status, 400);
    });

    test('unknown user and wrong password give the same error', async () => {
      const a = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'secret123' });
      const b = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'wrongpass' });
      assert.equal(a.status, b.status);
      assert.equal(a.body.message, b.body.message);
    });

    test('protected routes require a valid token', async () => {
      assert.equal((await request(app).get('/api/wallet/profile')).status, 401);
      assert.equal((await as('garbage').get('/api/wallet/profile')).status, 401);
      assert.equal((await request(app).get('/api/transactions')).status, 401);
    });
  });

  describe('mining', () => {
    test('a solved challenge pays exactly 5 ATH, once', async () => {
      const { token } = await signup('miner');
      const ch = await as(token).get('/api/wallet/mine/challenge');
      assert.equal(ch.status, 200);
      const target = '0'.repeat(ch.body.difficulty);
      let nonce = 0;
      while (!sha256(ch.body.seed + nonce).startsWith(target)) nonce++;

      // A client-supplied "amount" must be ignored
      const ok = await as(token).post('/api/wallet/mine', { challenge: ch.body.challenge, nonce, amount: 1e6 });
      assert.equal(ok.status, 200, JSON.stringify(ok.body));
      assert.equal(ok.body.balance, 105);
      assert.ok(ok.body.txHash.startsWith('0x' + target));

      const replay = await as(token).post('/api/wallet/mine', { challenge: ch.body.challenge, nonce });
      assert.equal(replay.status, 400);
    });

    test('a wrong nonce earns nothing', async () => {
      const { token } = await signup('cheater');
      const ch = await as(token).get('/api/wallet/mine/challenge');
      let bad = 0;
      while (sha256(ch.body.seed + bad).startsWith('0'.repeat(ch.body.difficulty))) bad++;
      assert.equal((await as(token).post('/api/wallet/mine', { challenge: ch.body.challenge, nonce: bad })).status, 400);
      assert.equal((await as(token).get('/api/wallet/profile')).body.balance, 100);
    });
  });

  describe('transfers', () => {
    test('moves funds, records both sides, and notifies the recipient live', async () => {
      const a = await signup('sender1');
      const b = await signup('receiver1');

      // Recipient listens on an authenticated socket
      const socket = ioClient(`http://127.0.0.1:${port}`, { auth: { token: b.token }, transports: ['websocket'] });
      await new Promise((r) => socket.on('connect', r));
      const received = new Promise((r) => socket.on('wallet:received', r));

      const res = await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'receiver1', amount: 30 });
      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.equal(res.body.balance, 70);

      const event = await received;
      assert.equal(event.from, 'sender1');
      assert.equal(event.amount, 30);
      socket.close();

      assert.equal((await as(b.token).get('/api/wallet/profile')).body.balance, 130);
      const txs = (await as(b.token).get('/api/transactions')).body;
      assert.equal(txs[0].type, 'transfer_receive');
      assert.equal(txs[0].counterparty, 'sender1');
    });

    test('works with a wallet address and rejects self, unknown and bad amounts', async () => {
      const a = await signup('sender2');
      const b = await signup('receiver2');
      const addr = (await as(b.token).get('/api/wallet/profile')).body.walletAddress;

      assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: addr, amount: 1 })).status, 200);
      assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'sender2', amount: 1 })).status, 400);
      assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'ghost', amount: 1 })).status, 404);
      for (const amount of [0, -5, 'abc', 1e9]) {
        assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'receiver2', amount })).status, 400);
      }
      assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'receiver2', amount: 500 })).status, 400);
    });

    test('concurrent transfers cannot overspend (no double-spend)', async () => {
      const a = await signup('racer');
      await signup('sink');
      // 10 parallel transfers of 15 ATH from a 100 ATH wallet: at most 6 may succeed
      const results = await Promise.all(
        Array.from({ length: 10 }, () => as(a.token).post('/api/wallet/transfer', { recipientIdentifier: 'sink', amount: 15 }))
      );
      const ok = results.filter((r) => r.status === 200).length;
      assert.equal(ok, 6);
      const balance = (await as(a.token).get('/api/wallet/profile')).body.balance;
      assert.equal(balance, 10);
    });

    test('resolve endpoint previews the recipient', async () => {
      const a = await signup('looker');
      const res = await as(a.token).get('/api/wallet/resolve?q=receiver2');
      assert.equal(res.status, 200);
      assert.equal(res.body.username, 'receiver2');
      assert.equal(res.body.isSelf, false);
      assert.equal((await as(a.token).get('/api/wallet/resolve?q=looker')).body.isSelf, true);
      assert.equal((await as(a.token).get('/api/wallet/resolve?q=nope')).status, 404);
    });
  });

  describe('buying, staking and leaderboard', () => {
    test('buy is priced server-side', async () => {
      const { token } = await signup('buyer');
      const stats = (await request(app).get('/api/market/stats')).body;
      const res = await as(token).post('/api/wallet/buy', { fiatAmount: 100, amount: 1e6 });
      assert.equal(res.status, 200);
      assert.ok(Math.abs(res.body.amount - 100 / stats.price) < 0.02);
      assert.ok(res.body.amount < 1000);
    });

    test('stake and unstake move funds and compound accrued yield', async () => {
      const { token, user } = await signup('staker');
      let res = await as(token).post('/api/wallet/stake', { action: 'stake', amount: 60 });
      assert.equal(res.status, 200);
      assert.equal(res.body.balance, 40);
      assert.equal(res.body.stakedAmount, 60);

      assert.equal((await as(token).post('/api/wallet/stake', { action: 'stake', amount: 1000 })).status, 400);
      assert.equal((await as(token).post('/api/wallet/stake', { action: 'hodl', amount: 1 })).status, 400);

      // Pretend the position was opened a year ago -> 5.1 ATH of yield (8.5% of 60)
      await User.updateOne({ _id: user.id || user._id }, { lastStakedAt: new Date(Date.now() - 365 * 864e5) });
      const profile = (await as(token).get('/api/wallet/profile')).body;
      assert.ok(Math.abs(profile.pendingYield - 5.1) < 0.001);

      res = await as(token).post('/api/wallet/stake', { action: 'unstake', amount: 65 });
      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.ok(Math.abs(res.body.yieldClaimed - 5.1) < 0.001);
      assert.equal(res.body.balance, 105);
      assert.ok(res.body.stakedAmount < 0.2);

      const types = (await as(token).get('/api/transactions')).body.map((t) => t.type);
      assert.ok(types.includes('yield'));
    });

    test('leaderboard ranks by wallet + staked and reports my rank', async () => {
      const { token } = await signup('whale');
      const res = await as(token).get('/api/wallet/leaderboard');
      assert.equal(res.status, 200);
      const totals = res.body.top.map((u) => u.totalHoldings);
      assert.deepEqual(totals, [...totals].sort((x, y) => y - x));
      assert.ok(res.body.me.rank >= 1);
      assert.ok(res.body.totalUsers >= res.body.top.length);
    });

    test('public ledger hides internal user ids', async () => {
      const { token } = await signup('auditor');
      const res = await as(token).get('/api/transactions/ledger/recent');
      assert.equal(res.status, 200);
      assert.ok(res.body.length > 0);
      assert.ok(res.body.every((t) => t.userId === undefined));
    });
  });

  // Regression tests for bugs found by end-to-end verification
  describe('regressions', () => {
    test('simultaneous signups with the same name: one succeeds, the rest get 400 (not 500)', async () => {
      const results = await Promise.all(
        [1, 2, 3].map(() => request(app).post('/api/auth/signup').send({ username: 'twin', password: 'secret123' }))
      );
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 400, 400]);
    });

    test('no float drift: stake 0.7 + 0.1, then unstake exactly 0.8', async () => {
      const { token } = await signup('floaty');
      await as(token).post('/api/wallet/stake', { action: 'stake', amount: 0.7 });
      await as(token).post('/api/wallet/stake', { action: 'stake', amount: 0.1 });
      const raw = await User.findOne({ username: 'floaty' }).lean();
      assert.equal(raw.stakedAmount, 0.8); // plain $inc would store 0.7999999999999999
      const res = await as(token).post('/api/wallet/stake', { action: 'unstake', amount: 0.8 });
      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.equal(res.body.balance, 100);
    });

    test('balances stay exact after many fractional transfers', async () => {
      const { token } = await signup('penny');
      await signup('jar');
      for (let i = 0; i < 10; i++) await as(token).post('/api/wallet/transfer', { recipientIdentifier: 'jar', amount: 0.1 });
      const raw = await User.findOne({ username: 'penny' }).lean();
      assert.equal(raw.balance, 99); // not 98.99999999999999
      const all = await as(token).post('/api/wallet/transfer', { recipientIdentifier: 'jar', amount: 99 });
      assert.equal(all.status, 200);
    });

    test('blocks mined at the same moment get unique heights', async () => {
      const miners = await Promise.all(['digger1', 'digger2', 'digger3'].map((u) => signup(u)));
      const solved = await Promise.all(
        miners.map(async ({ token }) => {
          const ch = (await as(token).get('/api/wallet/mine/challenge')).body;
          let nonce = 0;
          while (!sha256(ch.seed + nonce).startsWith('0'.repeat(ch.difficulty))) nonce++;
          return { token, challenge: ch.challenge, nonce };
        })
      );
      const res = await Promise.all(solved.map((s) => as(s.token).post('/api/wallet/mine', s)));
      const heights = res.map((r) => r.body.blockHeight);
      assert.equal(new Set(heights).size, heights.length, `duplicate heights: ${heights}`);
    });

    test('wallet addresses match regardless of letter case', async () => {
      const a = await signup('caseA');
      const b = await signup('caseB');
      const addr = (await as(b.token).get('/api/wallet/profile')).body.walletAddress;
      const upper = '0x' + addr.slice(2).toUpperCase();
      assert.equal((await as(a.token).get(`/api/wallet/resolve?q=${upper}`)).body.username, 'caseB');
      assert.equal((await as(a.token).post('/api/wallet/transfer', { recipientIdentifier: upper, amount: 1 })).status, 200);
    });
  });

  test('unknown endpoints and malformed JSON return JSON errors', async () => {
    assert.equal((await request(app).get('/api/nope')).status, 404);
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"username":');
    assert.equal(bad.status, 400);
    assert.equal(bad.body.message, 'Malformed JSON body');
  });
});
