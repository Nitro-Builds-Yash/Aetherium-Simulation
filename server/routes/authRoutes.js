const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

const { JWT_SECRET } = require('../lib/config');

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
// Compared against when the username doesn't exist, so login takes the same time either way
// (otherwise response timing would reveal which usernames are registered).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

// Signup Route
router.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  try {
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
      return res.status(400).json({ message: 'Username must be 3-20 letters, numbers or underscores' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashedPassword });
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        username: user.username,
        walletAddress: user.walletAddress,
        balance: user.balance,
        stakedAmount: user.stakedAmount
      }
    });
  } catch (err) {
    // Two signups racing for the same name: the unique index rejects the second one
    if (err.code === 11000) return res.status(400).json({ message: 'User already exists' });
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Signup failed due to server error' });
  }
});

// Login Route
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = await User.findOne({ username });
    // Same response for unknown user and wrong password, so usernames can't be probed.
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
    if (!user || !isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        username: user.username,
        walletAddress: user.walletAddress,
        balance: user.balance,
        stakedAmount: user.stakedAmount
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

module.exports = router;
