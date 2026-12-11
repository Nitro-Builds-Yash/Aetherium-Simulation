// Simulated price oracle. Shared by the HTTP API, the WebSocket feed and the buy route,
// so purchases are always priced at the same live rate the UI shows.
const TICK_MS = 8000;
const MAX_POINTS = Math.ceil((60 * 60 * 1000) / TICK_MS); // keep one hour of history

const round4 = (n) => Math.round(n * 10000) / 10000;
// Multiplicative random walk: roughly +/-0.35% per tick with a slight upward drift.
const step = (p) => p * (Math.random() - 0.495) * 0.012;

let currentPrice = 1.25;
const priceHistory = [];

// Seed an hour of history (walking backwards from the start price) so charts aren't empty on boot.
(function seed() {
  let p = currentPrice;
  const now = Date.now();
  for (let i = 0; i < MAX_POINTS; i++) {
    priceHistory.unshift({ t: now - i * TICK_MS, price: round4(p) });
    p = Math.max(0.1, p - step(p));
  }
})();

const getPrice = () => round4(currentPrice);
const getHistory = () => priceHistory;

function getStats() {
  const price = getPrice();
  const open = priceHistory[0].price;
  const changePct = ((price - open) / open) * 100;
  const prices = priceHistory.map((p) => p.price);
  return {
    symbol: 'ATH',
    name: 'Aetherium Token',
    price,
    change1h: round4(changePct),
    high1h: Math.max(...prices),
    low1h: Math.min(...prices),
    history: priceHistory
  };
}

// Advances the price one step and returns only the new point (clients append it).
function tick() {
  currentPrice = Math.max(0.1, currentPrice + step(currentPrice));
  const point = { t: Date.now(), price: getPrice() };
  priceHistory.push(point);
  if (priceHistory.length > MAX_POINTS) priceHistory.shift();
  return { price: point.price, point };
}

module.exports = { getPrice, getHistory, getStats, tick, TICK_MS, MAX_POINTS };
