require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');

const { PORT, MONGO_URI, CLIENT_ORIGIN } = require('./lib/config');
const market = require('./lib/market');
const authRoutes = require('./routes/authRoutes');
const walletRoutes = require('./routes/walletRoutes');
const transactionRoutes = require('./routes/transactionRoutes');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'] }
});

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/transactions', transactionRoutes);
app.get('/api/market/stats', (req, res) => res.json(market.getStats()));

// Simulated price movement: broadcast only the new point; clients append it to their history.
setInterval(() => io.emit('priceUpdate', market.tick()), market.TICK_MS);

io.on('connection', (socket) => {
  socket.emit('priceSnapshot', { price: market.getPrice(), history: market.getHistory() });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected to Aetherium database');
    server.listen(PORT, () => console.log(`Aetherium server active on port ${PORT}`));
  })
  .catch((err) => {
    console.warn('MongoDB connection error (check if MongoDB is running locally):', err.message);
    // Still listen so the market feed works for a frontend preview
    server.listen(PORT, () => console.log(`Server running in standalone mode on port ${PORT}`));
  });
