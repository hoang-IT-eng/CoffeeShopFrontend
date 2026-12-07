import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { hasRole, useAuth } from '../auth';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsError } from '../components/OpsStates';

function stateAccent(floorState) {
  if (floorState === 'ordering') return 'var(--an-accent-ink)';
  if (floorState === 'waiting') return 'var(--an-warn-ink)';
  if (floorState === 'check') return 'var(--an-danger-ink)';
  return 'var(--an-ok)';
}

function stateStroke(floorState) {
  if (floorState === 'ordering') return '#b5835a';
  if (floorState === 'waiting') return '#a86b2d';
  if (floorState === 'check') return '#b84a39';
  return '#2e5a44';
}

function TableGeometrySvg({ shape = 'four', seats = 4, floorState = 'available' }) {
  const accent = stateStroke(floorState);
  const fill =
    floorState === 'available'
      ? 'rgba(46, 90, 68, 0.10)'
      : floorState === 'ordering'
        ? 'rgba(181, 131, 90, 0.16)'
        : floorState === 'waiting'
          ? 'rgba(168, 107, 45, 0.15)'
          : 'rgba(184, 74, 57, 0.15)';

  if (shape === 'bar') {
    return (
      <svg width="132" height="68" viewBox="0 0 132 68" aria-hidden="true">
        <rect x="14" y="12" width="104" height="22" rx="6" fill={fill} stroke={accent} strokeWidth="2" />
        <circle cx="44" cy="49" r="9" fill="var(--an-panel)" stroke={accent} strokeWidth="1.8" />
        <circle cx="88" cy="49" r="9" fill="var(--an-panel)" stroke={accent} strokeWidth="1.8" />
      </svg>
    );
  }

  if (shape === 'communal' || seats >= 6) {
    return (
      <svg width="144" height="72" viewBox="0 0 144 72" aria-hidden="true">
        <rect x="30" y="6" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
        <rect x="63" y="6" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
        <rect x="96" y="6" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
        <rect x="20" y="18" width="104" height="34" rx="8" fill={fill} stroke={accent} strokeWidth="2" />
        <rect x="30" y="56" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
        <rect x="63" y="56" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
        <rect x="96" y="56" width="18" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
      </svg>
    );
  }

  if (shape === 'two' || seats <= 2) {
    return (
      <svg width="120" height="70" viewBox="0 0 120 70" aria-hidden="true">
        <rect x="18" y="25" width="12" height="20" rx="5" fill="var(--an-panel)" stroke={accent} strokeWidth="1.7" />
        <circle cx="60" cy="35" r="22" fill={fill} stroke={accent} strokeWidth="2" />
        <rect x="90" y="25" width="12" height="20" rx="5" fill="var(--an-panel)" stroke={accent} strokeWidth="1.7" />
      </svg>
    );
  }

  return (
    <svg width="124" height="72" viewBox="0 0 124 72" aria-hidden="true">
      <rect x="49" y="5" width="26" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
      <rect x="49" y="59" width="26" height="8" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
      <rect x="16" y="24" width="8" height="24" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
      <rect x="100" y="24" width="8" height="24" rx="3" fill="var(--an-panel)" stroke={accent} strokeWidth="1.6" />
      <rect x="30" y="16" width="64" height="40" rx="9" fill={fill} stroke={accent} strokeWidth="2" />
    </svg>
  );
}

function normalizeTable(tbl) {
  let floorState = tbl.floorState;
  if (!floorState) {
    if (tbl.status === 'Empty') floorState = 'available';
    else if (tbl.openOrderStatus === 'Ready' || tbl.status === 'Reserved') floorState = 'check';
    else if (tbl.openOrderStatus === 'Processing') floorState = 'waiting';
    else floorState = 'ordering';
  }
  const seats = tbl.seats || (tbl.shape === 'communal' ? 6 : tbl.shape === 'two' ? 2 : 4);
  return {
    ...tbl,
    seats,
    floorState,
    guests: tbl.guests ?? (floorState === 'available' ? 0 : Math.min(seats, 2)),
    seatedMinutes: tbl.seatedMinutes ?? (floorState === 'available' ? 0 : 9)
  };
}

export default function TablesPage() {
  const { user } = useAuth();
  const { t, tf, trData, money } = useLang();
  const navigate = useNavigate();
  const canOperate = hasRole(user, 'Admin', 'Cashier', 'Waiter');

  const [tables, setTables] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [zoneFilter, setZoneFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [orderInspector, setOrderInspector] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadTables = useCallback(async () => {
    try {
      const list = await api('/api/tables');
      const normalized = (list || []).map(normalizeTable);
      setTables(normalized);
      setSelectedId((prev) => prev ?? normalized[0]?.id ?? null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const selectedTable = useMemo(
    () => tables.find((tbl) => tbl.id === selectedId) || tables[0] || null,
    [tables, selectedId]
  );

  useEffect(() => {
    setMergeTargetId('');
    if (!selectedTable?.openOrderId) {
      setOrderInspector(null);
      return;
    }
    api(`/api/orders/${selectedTable.openOrderId}`)
      .then(setOrderInspector)
      .catch(() => setOrderInspector(null));
  }, [selectedTable?.id, selectedTable?.openOrderId]);

  const zones = useMemo(
    () => Array.from(new Set(tables.map((tbl) => tbl.area || 'Sân Trong Chính'))),
    [tables]
  );

  const counts = useMemo(() => {
    const acc = { available: 0, ordering: 0, waiting: 0, check: 0 };
    tables.forEach((tbl) => {
      acc[tbl.floorState] = (acc[tbl.floorState] || 0) + 1;
    });
    return acc;
  }, [tables]);

  const filteredByZone = useMemo(() => {
    const q = search.trim().toLowerCase();
    const visibleZones = zoneFilter === 'all' ? zones : zones.filter((z) => z === zoneFilter);
    return visibleZones
      .map((zone) => ({
        zone,
        items: tables.filter((tbl) => {
          if ((tbl.area || 'Sân Trong Chính') !== zone) return false;
          if (!q) return true;
          return (
            tbl.name.toLowerCase().includes(q) ||
            trData(tbl.area).toLowerCase().includes(q)
          );
        })
      }))
      .filter((group) => group.items.length > 0);
  }, [zones, zoneFilter, tables, search, trData]);

  async function setTableState(tableId, status, floorState) {
    setError('');
    setFeedback('');
    try {
      await api(`/api/tables/${tableId}/status`, {
        method: 'POST',
        body: { status, floorState }
      });
      if (status === 'Empty') setFeedback(t('ops.floor.clearedSuccess'));
      await loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMerge() {
    if (!selectedTable || !mergeTargetId) return;
    setError('');
    setFeedback('');
    try {
      await api('/api/tables/merge', {
        method: 'POST',
        body: {
          sourceTableId: selectedTable.id,
          targetTableId: Number(mergeTargetId)
        }
      });
      setSelectedId(Number(mergeTargetId));
      setMergeTargetId('');
      setFeedback(t('ops.floor.mergedSuccess'));
      await loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  function stateLabel(floorState) {
    if (floorState === 'ordering') return t('ops.floor.stateOrdering');
    if (floorState === 'waiting') return t('ops.floor.stateWaiting');
    if (floorState === 'check') return t('ops.floor.stateCheck');
    return t('ops.floor.stateAvailable');
  }

  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>{t('ops.floor.title')}</h1>
          <p>{t('ops.floor.subtitle')}</p>
        </div>

        <div className="ops-actions">
          <button type="button" className="ops-btn" onClick={loadTables}>
            <OpsIcon name="refresh" size={15} />
            <span>{t('ops.floor.refresh')}</span>
          </button>
          <Link to="/orders/new" className="ops-btn ops-btn--primary">
            <OpsIcon name="plus" size={16} />
            <span>{t('ops.floor.openNewOrder')}</span>
          </Link>
        </div>
      </header>

      <OpsError message={error} />
      {feedback && <div className="ops-alert ops-alert--ok">{feedback}</div>}

      {/* Typographic Zone Filter Strip + Quiet Legend */}
      <div className="ops-toolbar">
        <div className="ops-tabs" role="tablist" aria-label={t('ops.floor.allZones')}>
          <button
            type="button"
            role="tab"
            aria-selected={zoneFilter === 'all'}
            className={`ops-tab ${zoneFilter === 'all' ? 'is-on' : ''}`}
            onClick={() => setZoneFilter('all')}
          >
            <span>{t('ops.floor.allZones')}</span>
            <span className="ops-tab__count">{tables.length}</span>
          </button>
          {zones.map((z) => (
            <button
              key={z}
              type="button"
              role="tab"
              aria-selected={zoneFilter === z}
              className={`ops-tab ${zoneFilter === z ? 'is-on' : ''}`}
              onClick={() => setZoneFilter(z)}
            >
              {trData(z)}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', width: 'auto' }}>
          <div className="ops-floor-legend">
            <span className="ops-status is-ok">
              <span className="ops-status__dot" />
              <span>{t('ops.floor.stateAvailable')}: {counts.available}</span>
            </span>
            <span className="ops-status" style={{ color: 'var(--an-accent-ink)' }}>
              <span className="ops-status__dot" style={{ background: 'var(--an-caramel)' }} />
              <span>{t('ops.floor.stateOrdering')}: {counts.ordering}</span>
            </span>
            <span className="ops-status is-warn">
              <span className="ops-status__dot" />
              <span>{t('ops.floor.stateWaiting')}: {counts.waiting}</span>
            </span>
            <span className="ops-status is-danger">
              <span className="ops-status__dot" />
              <span>{t('ops.floor.stateCheck')}: {counts.check}</span>
            </span>
          </div>

          <div className="ops-search-box">
            <span className="ops-search-box__icon">
              <OpsIcon name="search" size={15} />
            </span>
            <input
              className="ops-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ops.floor.searchPlaceholder')}
            />
          </div>
        </div>
      </div>

      {/* Spatial Floor SVG Zones + Paper Ticket Inspector */}
      <div className="ops-floor-layout">
        <div className="ops-floor-canvas">
          {filteredByZone.map((group) => (
            <section key={group.zone} className="ops-zone-section">
              <div className="ops-zone-head">
                <h3>{trData(group.zone)}</h3>
                <span className="ops-mono" style={{ fontSize: 12, color: 'var(--an-muted)' }}>
                  {group.items.filter((i) => i.floorState !== 'available').length}/{group.items.length}
                </span>
              </div>

              <div className="ops-zone-tables">
                {group.items.map((tbl) => {
                  const selected = selectedTable?.id === tbl.id;
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      onClick={() => setSelectedId(tbl.id)}
                      className={`ops-table-tile state-${tbl.floorState} ${selected ? 'is-selected' : ''}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <strong className="ops-mono" style={{ fontSize: 15 }}>
                          {trData(tbl.name)}
                        </strong>
                        <span className="ops-mono" style={{ fontSize: 11.5, color: 'var(--an-muted)' }}>
                          {tf('ops.floor.seats', { count: tbl.seats })}
                        </span>
                      </div>

                      <div className="ops-table-svg-stage">
                        <TableGeometrySvg
                          shape={tbl.shape}
                          seats={tbl.seats}
                          floorState={tbl.floorState}
                        />
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          fontSize: 11.5,
                          gap: 6
                        }}
                      >
                        <span style={{ fontWeight: 600, color: stateAccent(tbl.floorState) }}>
                          {stateLabel(tbl.floorState)}
                        </span>
                        {tbl.floorState !== 'available' ? (
                          <span className="ops-mono" style={{ color: 'var(--an-muted)' }}>
                            {tf('ops.floor.guests', { count: tbl.guests })} · {tbl.seatedMinutes}m
                          </span>
                        ) : (
                          <span style={{ color: 'var(--an-muted)' }}>{t('ops.floor.cleanReady')}</span>
                        )}
                      </div>

                      {tbl.openOrderId && (
                        <div
                          style={{
                            width: '100%',
                            paddingTop: 6,
                            borderTop: '1px dashed var(--an-line)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 12
                          }}
                        >
                          <span className="ops-mono">#{tbl.openOrderId}</span>
                          <strong className="ops-mono">{money(tbl.openOrderTotal)}</strong>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Right Paper Docket Inspector — Unified with POS Ticket */}
        {selectedTable && (
          <aside className="ops-ticket-paper" aria-label={t('ops.floor.inspectorTitle')}>
            <div className="ops-ticket-head">
              <div>
                <span style={{ fontSize: 11.5, color: '#d5c1ad' }}>{trData(selectedTable.area)}</span>
                <h2>{trData(selectedTable.name)}</h2>
                <div style={{ marginTop: 8, display: 'flex', gap: 12, fontSize: 12, color: '#e0d2c1' }}>
                  <span className="ops-mono">{tf('ops.floor.seats', { count: selectedTable.seats })}</span>
                  {selectedTable.floorState !== 'available' && (
                    <>
                      <span className="ops-mono">
                        {tf('ops.floor.guests', { count: selectedTable.guests })}
                      </span>
                      <span className="ops-mono">{selectedTable.seatedMinutes}m</span>
                    </>
                  )}
                </div>
              </div>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: '1px solid rgba(245,236,223,0.32)',
                  color: '#f5ecdf'
                }}
              >
                {stateLabel(selectedTable.floorState)}
              </span>
            </div>

            <div className="ops-ticket-section">
              <button
                type="button"
                className="ops-btn ops-btn--primary"
                onClick={() => navigate(`/orders/new?tableId=${selectedTable.id}`)}
              >
                <OpsIcon name="pos" size={16} />
                <span>
                  {selectedTable.openOrderId
                    ? t('ops.floor.addMoreItems')
                    : t('ops.floor.openNewOrder')}
                </span>
              </button>

              {selectedTable.openOrderId && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <Link
                    to={`/payments/${selectedTable.openOrderId}`}
                    className="ops-btn ops-btn--ok"
                  >
                    <OpsIcon name="payments" size={15} />
                    <span>{t('ops.floor.settleTab')}</span>
                  </Link>
                  <Link
                    to={`/orders/${selectedTable.openOrderId}`}
                    className="ops-btn"
                  >
                    <OpsIcon name="receipt" size={15} />
                    <span>#{selectedTable.openOrderId}</span>
                  </Link>
                </div>
              )}

              {canOperate && selectedTable.floorState !== 'available' && (
                <button
                  type="button"
                  className="ops-btn ops-btn--danger"
                  onClick={() => setTableState(selectedTable.id, 'Empty', 'available')}
                >
                  <OpsIcon name="check" size={15} />
                  <span>{t('ops.floor.clearTable')}</span>
                </button>
              )}
            </div>

            <div className="ops-ticket-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12.5 }}>{t('ops.floor.currentTab')}</strong>
                {selectedTable.openOrderTotal > 0 && (
                  <strong className="ops-mono" style={{ fontSize: 15 }}>
                    {money(selectedTable.openOrderTotal)}
                  </strong>
                )}
              </div>

              {!selectedTable.openOrderId ? (
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--an-muted)', lineHeight: 1.5 }}>
                  {t('ops.floor.noActiveOrder')}
                </p>
              ) : (
                <ul className="ops-kds-items" style={{ borderBottom: 0 }}>
                  {(orderInspector?.details || selectedTable.openOrderDetails || []).map((line) => (
                    <li key={line.id || line.menuItemId}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span>
                          <strong className="ops-mono">{line.quantity}×</strong> {trData(line.name)}
                        </span>
                        <span className="ops-mono">{money(line.price * line.quantity)}</span>
                      </div>
                      {line.modifiers && <small>{trData(line.modifiers)}</small>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {canOperate && selectedTable.floorState !== 'available' && (
              <div className="ops-ticket-section">
                <div className="ops-field">
                  <label>{t('ops.floor.mergeLabel')}</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      className="ops-select"
                      value={mergeTargetId}
                      onChange={(e) => setMergeTargetId(e.target.value)}
                    >
                      <option value="">{t('ops.floor.mergeSelect')}</option>
                      {tables
                        .filter((other) => other.id !== selectedTable.id)
                        .map((other) => (
                          <option key={other.id} value={other.id}>
                            {trData(other.name)} · {trData(other.area)}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="ops-btn"
                      disabled={!mergeTargetId}
                      onClick={handleMerge}
                    >
                      <OpsIcon name="merge" size={15} />
                      <span>{t('ops.floor.mergeAction')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {canOperate && (
              <div className="ops-ticket-totals">
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--an-muted)' }}>
                  {t('ops.floor.setStatusLabel')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button
                    type="button"
                    className="ops-btn ops-btn--sm"
                    onClick={() => setTableState(selectedTable.id, 'Empty', 'available')}
                  >
                    {t('ops.floor.stateAvailable')}
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn--sm"
                    onClick={() => setTableState(selectedTable.id, 'Occupied', 'ordering')}
                  >
                    {t('ops.floor.stateOrdering')}
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn--sm"
                    onClick={() => setTableState(selectedTable.id, 'Occupied', 'waiting')}
                  >
                    {t('ops.floor.stateWaiting')}
                  </button>
                  <button
                    type="button"
                    className="ops-btn ops-btn--sm"
                    onClick={() => setTableState(selectedTable.id, 'Reserved', 'check')}
                  >
                    {t('ops.floor.stateCheck')}
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
