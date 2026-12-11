// Simulated price oracle. Shared by the HTTP API, the WebSocket feed and the buy route,
// so purchases are always priced at the same live rate the UI shows.
let currentPrice = 1.25;
const priceHistory = [
  { time: '10:00', price: 1.15 },
  { time: '10:05', price: 1.18 },
  { time: '10:10', price: 1.22 },
  { time: '10:15', price: 1.2 },
  { time: '10:20', price: 1.25 }
];
const openPrice = priceHistory[0].price;

const round4 = (n) => Math.round(n * 10000) / 10000;

function getPrice() {
  return round4(currentPrice);
}

function getHistory() {
  return priceHistory;
}

function getStats() {
  const price = getPrice();
  const changePct = ((price - openPrice) / openPrice) * 100;
  return {
    symbol: 'ATH',
    name: 'Aetherium Token',
    price,
    change24h: `${changePct >= 0 ? '+' : ''}${changePct.toFixed(2)}%`,
    history: priceHistory
  };
}

function tick() {
  const delta = (Math.random() - 0.48) * 0.05; // slight upward drift
  currentPrice = Math.max(0.1, currentPrice + delta);

  const now = new Date();
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((v, i) => (i === 0 ? String(v) : String(v).padStart(2, '0')))
    .join(':');

  priceHistory.push({ time, price: getPrice() });
  if (priceHistory.length > 20) priceHistory.shift();
  return { price: getPrice(), history: priceHistory };
}

module.exports = { getPrice, getHistory, getStats, tick };
