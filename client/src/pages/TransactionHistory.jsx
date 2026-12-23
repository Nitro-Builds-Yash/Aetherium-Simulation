import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useAuth, API_URL } from '../context/AuthContext';
import { Download, Search, RefreshCw } from 'lucide-react';
import TxTable from '../components/TxTable';
import { txMeta } from '../utils/format';

const FILTERS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'mine', label: 'Mining', match: (t) => t === 'mine' },
  { key: 'buy', label: 'Buys', match: (t) => t === 'buy' },
  { key: 'transfer', label: 'Transfers', match: (t) => t.startsWith('transfer') },
  { key: 'stake', label: 'Staking', match: (t) => ['stake', 'unstake', 'yield'].includes(t) }
];

export default function TransactionHistory() {
  const { user, walletVersion } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/transactions`);
      setTransactions(res.data);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?._id) fetchHistory();
  }, [user?._id, walletVersion]);

  const filtered = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter);
    const q = query.trim().toLowerCase();
    return transactions.filter(
      (tx) =>
        f.match(tx.type) &&
        (!q ||
          (tx.counterparty || '').toLowerCase().includes(q) ||
          (tx.txHash || '').toLowerCase().includes(q) ||
          txMeta(tx.type).label.toLowerCase().includes(q))
    );
  }, [transactions, filter, query]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, transactions.filter((t) => f.match(t.type)).length])),
    [transactions]
  );

  const exportCsv = () => {
    const rows = [['type', 'amount_ath', 'counterparty', 'tx_hash', 'date']].concat(
      filtered.map((tx) => [tx.type, tx.amount, tx.counterparty || '', tx.txHash, new Date(tx.date).toISOString()])
    );
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `aetherium-ledger-${user?.username || 'wallet'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">Transaction Ledger</h1>
        <p className="page-subtitle">Auditable record of your mining, purchases, transfers and staking</p>
      </div>

      <div className="toolbar">
        <div className="segmented" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              className={filter === f.key ? 'active' : ''}
              onClick={() => setFilter(f.key)}
            >
              {f.label} <span className="count">{counts[f.key] || 0}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <div className="search-box">
            <Search size={15} />
            <input
              placeholder="Search user, hash…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search transactions"
            />
          </div>
          <button className="btn-aether btn-ghost btn-sm" onClick={fetchHistory} title="Refresh">
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
          </button>
          <button className="btn-aether btn-ghost btn-sm" onClick={exportCsv} disabled={!filtered.length}>
            <Download size={15} /> CSV
          </button>
        </div>
      </div>

      <div className="aether-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading && !transactions.length ? (
          <div className="skeleton-list">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        ) : (
          <TxTable
            transactions={filtered}
            emptyMessage={
              transactions.length ? 'No transactions match this filter.' : 'No transactions yet. Mine a block or buy some ATH to get started.'
            }
          />
        )}
      </div>
    </div>
  );
}
