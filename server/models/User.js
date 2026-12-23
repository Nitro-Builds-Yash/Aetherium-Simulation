// backend/models/User.js
const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  walletAddress: { type: String, unique: true },
  balance: { type: Number, default: 100 }, // Welcome bonus 100 ATH
  stakedAmount: { type: Number, default: 0 },
  lastStakedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

// Auto-generate unique simulated wallet address if not provided
// (Mongoose 9: pre hooks no longer receive a `next` callback.)
userSchema.pre('save', function assignWalletAddress() {
  if (!this.walletAddress) {
    // 20 random bytes -> 40 hex chars, the same shape as an Ethereum address
    this.walletAddress = '0x' + crypto.randomBytes(20).toString('hex');
  }
});

module.exports = mongoose.model('User', userSchema);
