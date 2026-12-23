const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const market = require('../lib/market');
const { issueChallenge, verifySolution } = require('../lib/pow');
const { pendingYield, roundAmount } = require('../lib/staking');
const { EPSILON, PIPELINE, addTo, credit, debitIfFunded, nextSequence } = require('../lib/ledger');
const { MINING_REWARD, MAX_TX_AMOUNT, STAKING_APY } = require('../lib/config');

// Every wallet operation acts on the account in the JWT - never on an id sent by the client.
router.use(auth);

// Push a Socket.IO event if the app has one attached (it doesn't in some tests).
function emit(req, event, payload, room) {
  const io = req.app.get('io');
  if (!io) return;
  (room ? io.to(room) : io).emit(event, payload);
}

// Find a user by username or 0x address. Hex addresses are matched case-insensitively
// (accounts created by the first version of the app have UPPERCASE addresses).
function findByIdentifier(identifier) {
  const q = String(identifier || '').trim();
  const or = [{ username: q }, { walletAddress: q }];
  if (/^0x[0-9a-fA-F]+$/.test(q)) {
    const hex = q.slice(2);
    or.push({ walletAddress: '0x' + hex.toLowerCase() }, { walletAddress: '0x' + hex.toUpperCase() });
  }
  return User.findOne({ $or: or });
}

function generateTxHash() {
  return '0x' + crypto.randomBytes(32).toString('hex');
}

// Parses a user-supplied amount. Returns a positive number rounded to 8 dp, or null.
function parseAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_TX_AMOUNT) return null;
  const rounded = roundAmount(n);
  return rounded > 0 ? rounded : null;
}

function publicProfile(user) {
  return {
    _id: user._id,
    username: user.username,
    walletAddress: user.walletAddress,
    balance: roundAmount(user.balance),
    stakedAmount: roundAmount(user.stakedAmount || 0),
    pendingYield: pendingYield(user),
    stakingApy: STAKING_APY,
    lastStakedAt: user.lastStakedAt,
    createdAt: user.createdAt
  };
}

// 1. Wallet profile & balance (for the logged-in user)
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(publicProfile(user));
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
});

// 2a. Mining: fetch a block template (challenge) to solve
router.get('/mine/challenge', (req, res) => {
  res.json({ ...issueChallenge(req.userId), reward: MINING_REWARD });
});

// 2b. Mining: submit a solved nonce. The server re-hashes it; the reward is fixed server-side.
router.post('/mine', async (req, res) => {
  const { challenge, nonce } = req.body;
  const result = verifySolution(req.userId, challenge, Number(nonce));
  if (!result.ok) return res.status(400).json({ message: result.error });

  try {
    const user = await credit(User, req.userId, MINING_REWARD);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Atomic counter: concurrent blocks never share a height
    const blockHeight = await nextSequence('blockHeight', () => Transaction.countDocuments({ type: 'mine' }));
    const txHash = '0x' + result.hash;
    await Transaction.create({
      userId: user._id,
      type: 'mine',
      amount: MINING_REWARD,
      txHash,
      blockHeight,
      counterparty: `Proof of Work (Nonce: ${nonce})`
    });

    // Public network feed: everyone sees new blocks as they are confirmed
    emit(req, 'network:block', {
      blockHeight,
      miner: user.username,
      reward: MINING_REWARD,
      txHash,
      nonce: Number(nonce),
      time: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Block #${blockHeight} mined! Reward: ${MINING_REWARD} ATH`,
      reward: MINING_REWARD,
      balance: roundAmount(user.balance),
      blockHeight,
      txHash
    });
  } catch (err) {
    console.error('Mining error:', err);
    res.status(500).json({ message: 'Mining failed' });
  }
});

// 3. Buy coins with simulated fiat, priced at the live oracle rate
router.post('/buy', async (req, res) => {
  const fiat = parseAmount(req.body.fiatAmount);
  if (!fiat) return res.status(400).json({ message: 'Invalid fiat amount' });

  const price = market.getPrice();
  const coinAmount = roundAmount(Math.floor((fiat / price) * 100) / 100);
  if (coinAmount <= 0) return res.status(400).json({ message: 'Amount too small' });

  try {
    const user = await credit(User, req.userId, coinAmount);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const txHash = generateTxHash();
    await Transaction.create({
      userId: user._id,
      type: 'buy',
      amount: coinAmount,
      txHash,
      counterparty: `Fiat Gateway ($${fiat.toFixed(2)} @ $${price})`
    });

    res.json({
      success: true,
      message: `Purchased ${coinAmount} ATH for $${fiat.toFixed(2)}`,
      amount: coinAmount,
      price,
      balance: roundAmount(user.balance),
      txHash
    });
  } catch (err) {
    console.error('Buying error:', err);
    res.status(500).json({ message: 'Purchase failed' });
  }
});

// 4. P2P transfer to a wallet address or username
router.post('/transfer', async (req, res) => {
  const transferAmount = parseAmount(req.body.amount);
  const recipientIdentifier = String(req.body.recipientIdentifier || '').trim();
  if (!transferAmount) return res.status(400).json({ message: 'Invalid transfer amount' });
  if (!recipientIdentifier) return res.status(400).json({ message: 'Recipient is required' });

  try {
    const recipient = await findByIdentifier(recipientIdentifier);
    if (!recipient) return res.status(404).json({ message: 'Recipient wallet/username not found' });
    if (recipient._id.toString() === String(req.userId)) {
      return res.status(400).json({ message: 'Cannot transfer funds to yourself' });
    }

    // Atomic debit: only succeeds if the balance still covers the amount (prevents double-spend races).
    const sender = await debitIfFunded(User, req.userId, transferAmount);
    if (!sender) return res.status(400).json({ message: 'Insufficient funds for transfer' });

    const credited = await credit(User, recipient._id, transferAmount);
    if (!credited) {
      // Recipient vanished between lookup and credit - refund the sender.
      await credit(User, sender._id, transferAmount);
      return res.status(409).json({ message: 'Recipient no longer exists; transfer reverted' });
    }

    const txHash = generateTxHash();
    await Transaction.insertMany([
      { userId: sender._id, type: 'transfer_send', amount: transferAmount, counterparty: recipient.username, txHash },
      { userId: recipient._id, type: 'transfer_receive', amount: transferAmount, counterparty: sender.username, txHash }
    ]);

    // Private notification to the recipient's open sessions
    emit(
      req,
      'wallet:received',
      { from: sender.username, amount: transferAmount, txHash, time: new Date().toISOString() },
      `user:${recipient._id}`
    );

    res.json({
      success: true,
      message: `Transferred ${transferAmount} ATH to ${recipient.username}`,
      balance: roundAmount(sender.balance),
      txHash
    });
  } catch (err) {
    console.error('Transfer error:', err);
    res.status(500).json({ message: 'Transfer transaction failed' });
  }
});

// 5. Staking vault. Pending yield (8.5% APY) is compounded into the position on every stake/unstake.
router.post('/stake', async (req, res) => {
  const { action } = req.body;
  const amount = parseAmount(req.body.amount);
  if (!amount) return res.status(400).json({ message: 'Invalid amount' });
  if (action !== 'stake' && action !== 'unstake') {
    return res.status(400).json({ message: "Action must be 'stake' or 'unstake'" });
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const earned = pendingYield(user);
    const staked = user.stakedAmount || 0;
    const available = roundAmount(staked + earned); // what the UI shows as unstakeable

    if (action === 'stake' && user.balance < amount - EPSILON) {
      return res.status(400).json({ message: 'Insufficient balance to stake' });
    }
    if (action === 'unstake' && available < amount - EPSILON) {
      return res.status(400).json({ message: 'Cannot unstake more than currently staked' });
    }

    // New position = principal + accrued yield +/- amount, rounded and never below zero
    const newStaked = Math.max(0, roundAmount(action === 'stake' ? available + amount : available - amount));

    // Optimistic concurrency: only apply if nothing changed since we read the position.
    const filter = { _id: user._id, stakedAmount: user.stakedAmount, lastStakedAt: user.lastStakedAt ?? null };
    if (action === 'stake') filter.balance = { $gte: amount - EPSILON };

    const updated = await User.findOneAndUpdate(
      filter,
      addTo(
        { balance: action === 'stake' ? -amount : amount },
        { stakedAmount: { $literal: newStaked }, lastStakedAt: '$$NOW' }
      ),
      { ...PIPELINE, returnDocument: 'after' }
    );
    if (!updated) return res.status(409).json({ message: 'Vault position changed, please try again' });

    const txHash = generateTxHash();
    const records = [];
    if (earned > 0) {
      records.push({
        userId: user._id,
        type: 'yield',
        amount: earned,
        txHash: generateTxHash(),
        counterparty: `Staking Rewards (${(STAKING_APY * 100).toFixed(1)}% APY)`
      });
    }
    records.push({
      userId: user._id,
      type: action,
      amount,
      txHash,
      counterparty: `Aetherium Staking Vault (${(STAKING_APY * 100).toFixed(1)}% APY)`
    });
    await Transaction.insertMany(records);

    res.json({
      success: true,
      message:
        (action === 'stake' ? `Staked ${amount} ATH` : `Unstaked ${amount} ATH to main wallet`) +
        (earned > 0 ? ` (+${earned} ATH yield compounded)` : ''),
      balance: roundAmount(updated.balance),
      stakedAmount: roundAmount(updated.stakedAmount),
      yieldClaimed: earned,
      txHash
    });
  } catch (err) {
    console.error('Staking error:', err);
    res.status(500).json({ message: 'Staking operation failed' });
  }
});

// 6. Resolve a transfer recipient so the UI can confirm who will receive the funds
router.get('/resolve', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ message: 'Query is required' });
  try {
    const user = await findByIdentifier(q);
    if (!user) return res.status(404).json({ message: 'No wallet found for that username or address' });
    res.json({ username: user.username, walletAddress: user.walletAddress, isSelf: String(user._id) === String(req.userId) });
  } catch (err) {
    res.status(500).json({ message: 'Lookup failed' });
  }
});

// 7. Leaderboard - ranked by total holdings (wallet + staked), plus the caller's own rank
const HOLDINGS = { $add: ['$balance', { $ifNull: ['$stakedAmount', 0] }] };

router.get('/leaderboard', async (req, res) => {
  try {
    const [top, me, totalUsers] = await Promise.all([
      User.aggregate([
        { $addFields: { totalHoldings: HOLDINGS } },
        { $sort: { totalHoldings: -1, createdAt: 1 } },
        { $limit: 10 },
        { $project: { username: 1, walletAddress: 1, balance: 1, stakedAmount: 1, totalHoldings: 1 } }
      ]),
      User.findById(req.userId).select('username balance stakedAmount'),
      User.estimatedDocumentCount()
    ]);

    let myRank = null;
    if (me) {
      const mine = me.balance + (me.stakedAmount || 0);
      const ahead = await User.countDocuments({ $expr: { $gt: [HOLDINGS, mine] } });
      myRank = { rank: ahead + 1, username: me.username, totalHoldings: roundAmount(mine) };
    }
    res.json({ top, me: myRank, totalUsers });
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve leaderboard' });
  }
});

module.exports = router;
