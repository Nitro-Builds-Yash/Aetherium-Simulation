const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');

router.use(auth);

// Transactions for the logged-in user
router.get('/', async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.userId }).sort({ date: -1 }).limit(50);
    res.json(transactions);
  } catch (err) {
    console.error('Fetch transactions error:', err);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
});

// Global ledger (simulated public blockchain feed). Internal user ids are not exposed.
router.get('/ledger/recent', async (req, res) => {
  try {
    const recentBlocks = await Transaction.find({}).select('-userId').sort({ date: -1 }).limit(15);
    res.json(recentBlocks);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load public ledger' });
  }
});

module.exports = router;
