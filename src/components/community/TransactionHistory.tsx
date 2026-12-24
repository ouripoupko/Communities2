import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, RefreshCw, Sparkles, Clock } from 'lucide-react';
import { useAccountHistory } from '../../hooks/useAccountHistory';
import type { Account, CurrencyState, HistoryEntry, Policy } from '../../services/contracts/community';
import { formatAmount } from './policies/policyDisplay';
import styles from './TransactionHistory.module.scss';

interface TransactionHistoryProps {
  communityId: string;
  accountId: string;
  accounts: Account[];
  labels: Record<string, string>; // account id -> label
  policies: Policy[];
  currency: CurrencyState | null;
  currencyLoading: boolean; // the accounts (and so the balance) are being read again
}

type Filter = 'all' | 'payments' | 'policies';

const PAGE = 50;

const dateFormat: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
const timeFormat: Intl.DateTimeFormatOptions = { ...dateFormat, hour: '2-digit', minute: '2-digit' };

/**
 * The user's account history, newest first: its opening, payments in and
 * out, and what each policy did, a row for each time the balances were
 * calculated (over the days it covered). Each row shows the balance after it,
 * counted back from the balance the contract reports: the contract's state is
 * the truth, and its events only a record of it. Counted back through every
 * entry, the balance must come to 0 before the opening: if not, the record
 * disagrees with the state, and the history says so.
 */
const TransactionHistory: React.FC<TransactionHistoryProps> = ({
  communityId, accountId, accounts, labels, policies, currency, currencyLoading,
}) => {
  const number = accounts.findIndex((a) => a.id === accountId) + 1;
  const history = useAccountHistory(communityId, number);
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState(PAGE);

  const balance = accounts[number - 1]?.balance ?? 0;

  // The balance after each entry, newest first, back from the contract's
  // balance; and what is left before the first entry (0, if the record is
  // whole). In millionths, the contract's own units, so the sums are exact.
  const { rows, unexplained } = useMemo(() => {
    const micro = (units: number) => Math.round(units * 1_000_000);
    const out: { entry: HistoryEntry; balance: number }[] = [];
    let running = micro(balance);
    for (const entry of [...(history?.entries ?? [])].reverse()) {
      out.push({ entry, balance: running / 1_000_000 });
      running -= micro(entry.amount);
    }
    return { rows: out, unexplained: running / 1_000_000 };
  }, [history?.entries, balance]);

  // Only once both reads are done: the balance and the history are read
  // separately after each transaction, and one may be ahead for a moment.
  const settled = !currencyLoading && !!history && !history.loading && !history.error && !!history.cursors;
  const mismatch = settled && unexplained !== 0;

  const visible = rows.filter(({ entry }) =>
    filter === 'all' || (filter === 'policies' ? entry.kind === 'policy' : entry.kind === 'in' || entry.kind === 'out'));

  // When a tick fell: tick 0 is the community's creation.
  const tickDate = (tick: number) => {
    if (!currency) return '';
    const start = currency.settledUntil - currency.settledTick * currency.tickSeconds * 1000;
    return new Date(start + tick * currency.tickSeconds * 1000).toLocaleDateString(undefined, dateFormat);
  };

  const describe = (entry: HistoryEntry): { icon: React.ReactNode; title: string; when: string } => {
    const when = new Date(entry.time).toLocaleString(undefined, timeFormat);
    const other = entry.account ? accounts[entry.account - 1] : undefined;
    const otherLabel = other ? labels[other.id] : 'an unknown account';
    switch (entry.kind) {
      case 'opened':
        return { icon: <Sparkles size={16} />, title: 'Starting balance', when };
      case 'in':
        return { icon: <ArrowDownLeft size={16} />, title: `From ${otherLabel}`, when };
      case 'out':
        return { icon: <ArrowUpRight size={16} />, title: `To ${otherLabel}`, when };
      case 'policy': {
        const policy = policies.find((p) => p.id === entry.policyId);
        const first = tickDate(entry.firstTick!);
        const last = tickDate(entry.lastTick!);
        return {
          icon: <RefreshCw size={16} />,
          title: policy ? policy.name : `Policy #${entry.policyId} (deleted)`,
          when: first === last ? first : `${first} – ${last}`,
        };
      }
    }
  };

  let body: React.ReactNode;
  if (!history || (history.loading && !history.cursors)) {
    body = <p className={styles.hint}>Loading the history…</p>;
  } else if (history.error && !history.cursors) {
    body = <p className={styles.error}>{history.error}</p>;
  } else {
    body = (
      <>
        {history.error && <p className={styles.error}>{history.error}</p>}
        {mismatch && (
          <p className={styles.warning}>
            The history does not add up to your balance: {formatAmount(Math.abs(unexplained))}
            {unexplained > 0 ? ' more' : ' less'} than its entries explain. The balance shown is the community&apos;s own.
          </p>
        )}
        <ul className={styles.list}>
          {filter !== 'payments' && currency && currency.pendingTicks > 0 && (
            <li className={`${styles.row} ${styles.pending}`}>
              <span className={styles.icon}><Clock size={16} /></span>
              <span className={styles.title}>
                {currency.pendingTicks === 1 ? '1 day' : `${currency.pendingTicks} days`} of policies not applied yet
              </span>
            </li>
          )}
          {visible.slice(0, shown).map(({ entry, balance: after }) => {
            const { icon, title, when } = describe(entry);
            return (
              <li key={entry.key} className={styles.row}>
                <span className={`${styles.icon} ${styles[entry.kind]}`}>{icon}</span>
                <span className={styles.title}>{title}</span>
                <span className={styles.when}>{when}</span>
                <span className={`${styles.amount} ${entry.amount > 0 ? styles.plus : entry.amount < 0 ? styles.minus : ''}`}>
                  {entry.amount > 0 ? '+' : entry.amount < 0 ? '−' : ''}{formatAmount(Math.abs(entry.amount))}
                </span>
                <span className={styles.after}>{formatAmount(after)}</span>
              </li>
            );
          })}
        </ul>
        {visible.length === 0 && <p className={styles.hint}>Nothing here yet.</p>}
        {visible.length > shown && (
          <button className={styles.more} onClick={() => setShown(shown + PAGE)}>Show more</button>
        )}
      </>
    );
  }

  return (
    <div className={styles.history}>
      <div className={styles.header}>
        <h3>History</h3>
        <div className={styles.filters} role="tablist">
          {(['all', 'payments', 'policies'] as Filter[]).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              className={filter === f ? styles.active : ''}
              onClick={() => { setFilter(f); setShown(PAGE); }}
            >
              {f === 'all' ? 'All' : f === 'payments' ? 'Payments' : 'Policies'}
            </button>
          ))}
        </div>
      </div>
      {body}
    </div>
  );
};

export default TransactionHistory;
