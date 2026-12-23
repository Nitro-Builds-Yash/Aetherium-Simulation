/* eslint-disable no-restricted-globals */
// Proof-of-work search, run off the main thread so the UI never stutters.
// In:  { seed, difficulty }
// Out: { type: 'progress', nonce, hash, hashes, rate } roughly every 150 ms
//      { type: 'found', nonce, hash, hashes, rate }
//      { type: 'error', message }
const encoder = new TextEncoder();
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

async function sha256Hex(text) {
  const buf = new Uint8Array(await self.crypto.subtle.digest('SHA-256', encoder.encode(text)));
  let out = '';
  for (let i = 0; i < buf.length; i++) out += HEX[buf[i]];
  return out;
}

self.onmessage = async ({ data }) => {
  const { seed, difficulty } = data;
  if (!self.crypto?.subtle) {
    self.postMessage({ type: 'error', message: 'Web Crypto unavailable - open the app over https or localhost' });
    return;
  }

  const target = '0'.repeat(difficulty);
  const BATCH = 2000;
  const started = performance.now();
  let lastReport = 0;
  let base = 0;

  for (;;) {
    const hashes = await Promise.all(Array.from({ length: BATCH }, (_, i) => sha256Hex(seed + (base + i))));
    const idx = hashes.findIndex((h) => h.startsWith(target));
    const now = performance.now();
    const rate = ((base + (idx === -1 ? BATCH : idx + 1)) / Math.max(now - started, 1)) * 1000;

    if (idx !== -1) {
      self.postMessage({ type: 'found', nonce: base + idx, hash: hashes[idx], hashes: base + idx + 1, rate });
      return;
    }
    base += BATCH;
    if (now - lastReport > 150) {
      lastReport = now;
      self.postMessage({ type: 'progress', nonce: base, hash: hashes[BATCH - 1], hashes: base, rate });
    }
  }
};
