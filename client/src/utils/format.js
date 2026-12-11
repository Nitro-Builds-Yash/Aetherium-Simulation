// Shared number / time / transaction formatting so every screen shows values the same way.

export const formatATH = (n, maxDigits = 4) =>
  (Number(n) || 0).toLocaleString(undefined, { maximumFractionDigits: maxDigits });

export const formatUSD = (n) =>
  (Number(n) || 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' });

export const shortAddress = (addr, head = 8, tail = 6) =>
  addr && addr.length > head + tail + 3 ? `${addr.slice(0, head)}...${addr.slice(-tail)}` : addr || '';

export function timeAgo(date) {
  const secs = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (secs < 10) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 30 ? `${days}d ago` : new Date(date).toLocaleDateString();
}

// Label, badge colour and sign (+/-) for each ledger event type.
export const TX_META = {
  mine: { label: 'Mined', pill: 'pill-gold', sign: '+' },
  buy: { label: 'Bought', pill: 'pill-green', sign: '+' },
  transfer_send: { label: 'Sent', pill: 'pill-rose', sign: '-' },
  transfer_receive: { label: 'Received', pill: 'pill-cyan', sign: '+' },
  stake: { label: 'Staked', pill: 'pill-purple', sign: '-' },
  unstake: { label: 'Unstaked', pill: 'pill-purple', sign: '+' },
  yield: { label: 'Yield', pill: 'pill-green', sign: '+' }
};

export const txMeta = (type) =>
  TX_META[type] || { label: String(type || '').replace('_', ' '), pill: 'pill-purple', sign: '+' };
