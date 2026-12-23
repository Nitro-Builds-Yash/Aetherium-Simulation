require('dotenv').config();
const mongoose = require('mongoose');
const { PORT, MONGO_URI } = require('./lib/config');
const { createApp, startMarketFeed } = require('./app');

const { server, io } = createApp();
startMarketFeed(io);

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
