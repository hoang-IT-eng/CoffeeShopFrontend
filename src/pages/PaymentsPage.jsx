import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsEmpty, OpsError, OpsLoading } from '../components/OpsStates';

export default function PaymentsPage() {
  const { t, trData, money, clock } = useLang();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await api('/api/payments/ready');
      setOrders(list || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>{t('ops.payments.title')}</h1>
          <p>{t('ops.payments.subtitle')}</p>
        </div>

        <div className="ops-actions">
          <button type="button" className="ops-btn" onClick={load}>
            <OpsIcon name="refresh" size={15} />
            <span>{t('ops.floor.refresh')}</span>
          </button>
          <Link to="/tables" className="ops-btn ops-btn--primary">
            <OpsIcon name="floor" size={15} />
            <span>{t('ops.payments.backToFloor')}</span>
          </Link>
        </div>
      </header>

      <OpsError message={error} />

      {loading && orders.length === 0 ? (
        <OpsLoading label={t('ops.common.loading')} />
      ) : orders.length === 0 ? (
        <OpsEmpty
          icon="payments"
          title={t('ops.payments.emptyTitle')}
          body={t('ops.payments.emptySub')}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 16
          }}
        >
          {orders.map((ord) => (
            <article key={ord.id} className="ops-ticket-paper" style={{ position: 'static' }}>
              <div className="ops-ticket-head">
                <div>
                  <span style={{ fontSize: 11.5, opacity: 0.8 }}>{trData(ord.tableName)}</span>
                  <h2 className="ops-mono">#{ord.id}</h2>
                </div>
                <span className="ops-mono" style={{ fontSize: 12, opacity: 0.85 }}>
                  {clock(ord.createdAt)}
                </span>
              </div>

              <div className="ops-ticket-section" style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--an-muted)' }}>{trData(ord.customerName)}</span>
                  <span className="ops-status is-ok">
                    <span className="ops-status__dot" />
                    <span>{t(`ops.statuses.${ord.status}`)}</span>
                  </span>
                </div>

                <ul className="ops-kds-items" style={{ borderBottom: 0 }}>
                  {(ord.details || []).slice(0, 4).map((line, i) => (
                    <li key={line.id || i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span>
                          <strong className="ops-mono">{line.quantity}×</strong> {trData(line.name)}
                        </span>
                        <span className="ops-mono">{money(line.price * line.quantity)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="ops-ticket-totals">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11.5, color: 'var(--an-muted)' }}>{t('ops.payments.amountDue')}</div>
                    <strong className="ops-mono" style={{ fontSize: 20 }}>
                      {money(ord.total)}
                    </strong>
                  </div>

                  <Link to={`/payments/${ord.id}`} className="ops-btn ops-btn--primary">
                    <OpsIcon name="payments" size={15} />
                    <span>{t('ops.payments.settleBtn')}</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
