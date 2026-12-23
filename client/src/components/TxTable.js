import React from 'react';
import toast from 'react-hot-toast';
import { Copy } from 'lucide-react';
import { formatATH, shortAddress, timeAgo, txMeta } from '../utils/format';

// Shared ledger table used by the Dashboard (compact) and the full Ledger page.
export default function TxTable({ transactions, emptyMessage = 'No transactions yet.' }) {
  const copyHash = (hash) => {
    navigator.clipboard?.writeText(hash);
    toast.success('Transaction hash copied');
  };

  if (!transactions.length) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  return (
    <div className="custom-table-container">
      <table className="custom-table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Amount</th>
            <th className="hide-sm">Counterparty / Channel</th>
            <th className="hide-sm">Tx Hash</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const meta = txMeta(tx.type);
            const positive = meta.sign === '+';
            return (
              <tr key={tx._id || tx.txHash}>
                <td>
                  <span className={`pill-badge ${meta.pill}`}>{meta.label}</span>
                </td>
                <td className="mono" style={{ fontWeight: 800, color: positive ? '#34d399' : '#fb7185' }}>
                  {meta.sign}
                  {formatATH(tx.amount, 6)} ATH
                </td>
                <td className="hide-sm" style={{ color: '#cbd5e1' }}>
                  {tx.counterparty || 'Consensus Network'}
                </td>
                <td className="hide-sm">
                  {tx.txHash ? (
                    <button
                      type="button"
                      className="hash-chip"
                      onClick={() => copyHash(tx.txHash)}
                      title="Copy full hash"
                    >
                      {shortAddress(tx.txHash, 10, 6)} <Copy size={12} />
                    </button>
                  ) : (
                    'N/A'
                  )}
                </td>
                <td style={{ color: '#94a3b8', fontSize: '0.85rem', whiteSpace: 'nowrap' }} title={new Date(tx.date).toLocaleString()}>
                  {timeAgo(tx.date)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
