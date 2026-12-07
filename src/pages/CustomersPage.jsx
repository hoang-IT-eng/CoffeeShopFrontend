import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsEmpty, OpsError, OpsLoading } from '../components/OpsStates';

export default function CustomersPage() {
  const { t, tf, trData, money } = useLang();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState('ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await api('/api/customers');
      setCustomers(list || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tier !== 'ALL' && c.membershipLevel !== tier) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phoneNumber || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
      );
    });
  }, [customers, tier, search]);

  async function removeCustomer(c) {
    if (!window.confirm(tf('ops.common.deleteConfirm', { name: c.name }))) return;
    setError('');
    try {
      await api(`/api/customers/${c.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalSpent = customers.reduce((s, c) => s + Number(c.totalSpent || 0), 0);
  const totalPts = customers.reduce((s, c) => s + Number(c.loyaltyPoints || 0), 0);
  const goldPlus = customers.filter(
    (c) => c.membershipLevel === 'Gold' || c.membershipLevel === 'Diamond'
  ).length;

  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>{t('ops.customers.title')}</h1>
          <p>{t('ops.customers.subtitle')}</p>
        </div>

        <div className="ops-actions">
          <Link to="/customers/new" className="ops-btn ops-btn--primary">
            <OpsIcon name="plus" size={16} />
            <span>{t('ops.customers.addMember')}</span>
          </Link>
        </div>
      </header>

      <OpsError message={error} />

      <section className="ops-ledger-strip">
        <div className="ops-ledger-cell ops-ledger-cell--lead">
          <span className="ops-ledger-cell__label">{t('ops.customers.totalSpent')}</span>
          <strong className="ops-ledger-cell__val">{money(totalSpent)}</strong>
        </div>
        <div className="ops-ledger-cell">
          <span className="ops-ledger-cell__label">{t('ops.customers.totalMembers')}</span>
          <strong className="ops-ledger-cell__val">{customers.length}</strong>
        </div>
        <div className="ops-ledger-cell">
          <span className="ops-ledger-cell__label">{t('ops.customers.totalPoints')}</span>
          <strong className="ops-ledger-cell__val">{totalPts}</strong>
        </div>
        <div className="ops-ledger-cell">
          <span className="ops-ledger-cell__label">{t('ops.customers.goldPlus')}</span>
          <strong className="ops-ledger-cell__val">{goldPlus}</strong>
        </div>
      </section>

      <div className="ops-toolbar">
        <div className="ops-tabs" role="tablist">
          {['ALL', 'Diamond', 'Gold', 'Silver', 'Bronze'].map((lv) => (
            <button
              key={lv}
              type="button"
              className={`ops-tab ${tier === lv ? 'is-on' : ''}`}
              onClick={() => setTier(lv)}
            >
              {lv === 'ALL' ? t('ops.customers.allTiers') : lv}
            </button>
          ))}
        </div>

        <div className="ops-search-box">
          <span className="ops-search-box__icon">
            <OpsIcon name="search" size={14} />
          </span>
          <input
            className="ops-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('ops.customers.searchPlaceholder')}
          />
        </div>
      </div>

      {loading && customers.length === 0 ? (
        <OpsLoading label={t('ops.common.loading')} />
      ) : filtered.length === 0 ? (
        <OpsEmpty
          icon="customers"
          title={t('ops.common.emptyTitle')}
          body={t('ops.customers.searchPlaceholder')}
        />
      ) : (
        <section className="ops-panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>{t('ops.customers.colMember')}</th>
                  <th>{t('ops.customers.colPhone')}</th>
                  <th>{t('ops.customers.colTier')}</th>
                  <th style={{ textAlign: 'right' }}>{t('ops.customers.colPoints')}</th>
                  <th style={{ textAlign: 'right' }}>{t('ops.customers.colSpent')}</th>
                  <th style={{ textAlign: 'right' }}>{t('ops.customers.colAction')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      {c.address && (
                        <div style={{ fontSize: 11.5, color: 'var(--an-muted)' }}>
                          {trData(c.address)}
                        </div>
                      )}
                    </td>
                    <td className="ops-mono">{c.phoneNumber}</td>
                    <td>
                      <span
                        className={`ops-tag ${
                          c.membershipLevel === 'Diamond' || c.membershipLevel === 'Gold'
                            ? 'ops-tag--warn'
                            : ''
                        }`}
                      >
                        {c.membershipLevel}
                      </span>
                    </td>
                    <td className="ops-mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                      {c.loyaltyPoints}
                    </td>
                    <td className="ops-mono" style={{ textAlign: 'right' }}>
                      {money(c.totalSpent)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <Link to={`/customers/${c.id}`} className="ops-btn ops-btn--sm" aria-label={t('ops.menu.editBtn')}>
                          <OpsIcon name="edit" size={13} />
                        </Link>
                        <button
                          type="button"
                          className="ops-btn ops-btn--danger ops-btn--sm"
                          onClick={() => removeCustomer(c)}
                          aria-label={t('ops.menu.deleteBtn')}
                        >
                          <OpsIcon name="trash" size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
