// Builds the Express app, HTTP server and Socket.IO instance without starting anything,
// so the same app can be used by server.js (production) and by the test suite.
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const { CLIENT_ORIGIN, JWT_SECRET, TRUST_PROXY } = require('./lib/config');
const market = require('./lib/market');
const authRoutes = require('./routes/authRoutes');
const walletRoutes = require('./routes/walletRoutes');
const transactionRoutes = require('./routes/transactionRoutes');

const isTest = () => process.env.NODE_ENV === 'test';

function limiter(windowMs, limit, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: isTest,
    message: { message }
  });
}

function createApp() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'] } });

  // Only trust X-Forwarded-For when actually behind a proxy (e.g. TRUST_PROXY=1 on Render);
  // trusting it otherwise lets any client fake its IP and dodge the rate limits.
  app.set('trust proxy', TRUST_PROXY);
  app.set('io', io); // routes emit real-time events through this
  app.use(helmet());
  app.use(cors({ origin: CLIENT_ORIGIN }));
  app.use(express.json({ limit: '10kb' }));

  // Rate limits: strict on credentials, generous elsewhere
  app.use('/api', limiter(60 * 1000, 300, 'Too many requests, slow down'));
  app.use('/api/auth', limiter(15 * 60 * 1000, 20, 'Too many login attempts, try again in 15 minutes'));
  app.use('/api/wallet/mine/challenge', limiter(60 * 1000, 60, 'Mining too fast, take a breath'));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.get('/api/market/stats', (req, res) => res.json(market.getStats()));

  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found' }));
  // Malformed JSON and other unhandled errors -> JSON instead of an HTML stack trace
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON body' });
    console.error('Unhandled error:', err);
    res.status(500).json({ message: 'Internal server error' });
  });

  // Sockets: anyone can watch the market; a valid JWT also joins a private room
  // so the server can push wallet events (e.g. incoming transfers) to that user.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const { id } = jwt.verify(token, JWT_SECRET);
        if (id) socket.data.userId = id;
      } catch {
        /* invalid token: stay anonymous */
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.data.userId) socket.join(`user:${socket.data.userId}`);
    socket.emit('priceSnapshot', { price: market.getPrice(), history: market.getHistory() });
  });

  return { app, server, io };
}

// Simulated price movement: broadcast only the new point; clients append it to their history.
function startMarketFeed(io) {
  return setInterval(() => io.emit('priceUpdate', market.tick()), market.TICK_MS);
}

module.exports = { createApp, startMarketFeed };
