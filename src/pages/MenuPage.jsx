import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsEmpty, OpsError, OpsLoading } from '../components/OpsStates';

export default function MenuPage() {
  const { t, tf, trData, money } = useLang();

  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [bomDetail, setBomDetail] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMenu = useCallback(async () => {
    try {
      const list = await api('/api/menu');
      setItems(list || []);
      setSelectedId((prev) => prev ?? list?.[0]?.id ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!selectedId) {
      setBomDetail(null);
      return;
    }
    api(`/api/menu/${selectedId}`)
      .then(setBomDetail)
      .catch(() => setBomDetail(null));
  }, [selectedId]);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category || 'Espresso Bar'))),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter === 'ACTIVE' && !item.isAvailable) return false;
      if (statusFilter === 'PAUSED' && item.isAvailable) return false;
      if (!q) return true;
      return (
        trData(item.name).toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        trData(item.category).toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, statusFilter, search, trData]);

  async function toggleAvailable(item) {
    setError('');
    try {
      const detail = await api(`/api/menu/${item.id}`);
      await api(`/api/menu/${item.id}`, {
        method: 'PUT',
        body: {
          name: item.name,
          price: item.price,
          description: item.description,
          imageUrl: item.imageUrl,
          category: item.category,
          isAvailable: !item.isAvailable,
          recipes: detail?.recipes || item.recipes || []
        }
      });
      await loadMenu();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeItem(item) {
    if (!window.confirm(tf('ops.common.deleteConfirm', { name: trData(item.name) }))) return;
    setError('');
    try {
      await api(`/api/menu/${item.id}`, { method: 'DELETE' });
      if (selectedId === item.id) setSelectedId(null);
      await loadMenu();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeCount = items.filter((i) => i.isAvailable).length;
  const pausedCount = items.length - activeCount;

  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>{t('ops.menu.title')}</h1>
          <p>{t('ops.menu.subtitle')}</p>
        </div>

        <div className="ops-actions">
          <Link to="/inventory" className="ops-btn">
            <OpsIcon name="inventory" size={15} />
            <span>{t('ops.menu.goInventory')}</span>
          </Link>
          <Link to="/menu/new" className="ops-btn ops-btn--primary">
            <OpsIcon name="plus" size={16} />
            <span>{t('ops.menu.addItem')}</span>
          </Link>
        </div>
      </header>

      <OpsError message={error} />

      <section className="ops-ledger-strip ops-ledger-strip--3">
        <div className="ops-ledger-cell ops-ledger-cell--lead">
          <span className="ops-ledger-cell__label">{t('ops.menu.activeItems')}</span>
          <strong className="ops-ledger-cell__val">{activeCount}</strong>
          <span className="ops-ledger-cell__sub ops-mono">{items.length} SKU</span>
        </div>
        <div className="ops-ledger-cell">
          <span className="ops-ledger-cell__label">{t('ops.menu.pausedItems')}</span>
          <strong className="ops-ledger-cell__val">{pausedCount}</strong>
        </div>
        <div className="ops-ledger-cell">
          <span className="ops-ledger-cell__label">{t('ops.menu.avgCogs')}</span>
          <strong className="ops-ledger-cell__val">28.4%</strong>
        </div>
      </section>

      <div className="ops-floor-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ops-toolbar">
            <div className="ops-tabs" role="tablist">
              <button
                type="button"
                className={`ops-tab ${categoryFilter === 'ALL' ? 'is-on' : ''}`}
                onClick={() => setCategoryFilter('ALL')}
              >
                {t('ops.pos.allCategories')}
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`ops-tab ${categoryFilter === c ? 'is-on' : ''}`}
                  onClick={() => setCategoryFilter(c)}
                >
                  {trData(c)}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="ops-select"
                style={{ width: 'auto', minWidth: 150 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={t('ops.menu.statusAll')}
              >
                <option value="ALL">{t('ops.menu.statusAll')}</option>
                <option value="ACTIVE">{t('ops.menu.statusAvailable')}</option>
                <option value="PAUSED">{t('ops.menu.statusPaused')}</option>
              </select>
              <div className="ops-search-box">
                <span className="ops-search-box__icon">
                  <OpsIcon name="search" size={14} />
                </span>
                <input
                  className="ops-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('ops.menu.searchPlaceholder')}
                />
              </div>
            </div>
          </div>

          {loading && items.length === 0 ? (
            <OpsLoading label={t('ops.common.loading')} />
          ) : filtered.length === 0 ? (
            <OpsEmpty
              icon="menu"
              title={t('ops.common.emptyTitle')}
              body={t('ops.menu.searchPlaceholder')}
            />
          ) : (
            <section className="ops-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>{t('ops.menu.nameLabel')}</th>
                      <th>{t('ops.menu.statusAll')}</th>
                      <th>{t('ops.menu.priceLabel')}</th>
                      <th style={{ textAlign: 'right' }}>{t('ops.common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => (
                      <tr
                        key={item.id}
                        className={selectedId === item.id ? 'is-selected' : ''}
                        onClick={() => setSelectedId(item.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={item.imageUrl || '/img/pos/salted-coffee.jpg'}
                              alt={trData(item.name)}
                              className="ops-menu-thumb"
                              loading="lazy"
                            />
                            <div>
                              <strong style={{ display: 'block', fontSize: 13.5 }}>{trData(item.name)}</strong>
                              <span style={{ fontSize: 12, color: 'var(--an-muted)' }}>{trData(item.category)}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`ops-status ${item.isAvailable ? 'is-ok' : 'is-danger'}`}>
                            <span className="ops-status__dot" />
                            <span>{item.isAvailable ? t('ops.menu.availableBadge') : t('ops.menu.pausedBadge')}</span>
                          </span>
                        </td>
                        <td className="ops-mono" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {money(item.price)}
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'nowrap' }}>
                            <button
                              type="button"
                              className="ops-btn ops-btn--sm"
                              onClick={() => toggleAvailable(item)}
                            >
                              {item.isAvailable ? t('ops.menu.pauseBtn') : t('ops.menu.enableBtn')}
                            </button>
                            <Link to={`/menu/${item.id}`} className="ops-btn ops-btn--sm">
                              <OpsIcon name="edit" size={13} />
                              <span>{t('ops.menu.editBtn')}</span>
                            </Link>
                            <button
                              type="button"
                              className="ops-btn ops-btn--danger ops-btn--sm"
                              onClick={() => removeItem(item)}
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

        {/* Recipe Specification Inspector */}
        {bomDetail?.item && (
          <aside className="ops-ticket-paper">
            <div className="ops-ticket-head">
              <div>
                <span style={{ fontSize: 11.5, opacity: 0.8 }}>{trData(bomDetail.item.category)}</span>
                <h2>{trData(bomDetail.item.name)}</h2>
              </div>
              <strong className="ops-mono" style={{ fontSize: 15, whiteSpace: 'nowrap' }}>
                {money(bomDetail.item.price)}
              </strong>
            </div>

            <div className="ops-ticket-section">
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--an-muted)', lineHeight: 1.55 }}>
                {trData(bomDetail.item.description)}
              </p>

              <div style={{ borderTop: '1px solid var(--an-line)', paddingTop: 12 }}>
                <strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>
                  {t('ops.menu.bomPanelTitle')}
                </strong>
                {!bomDetail.recipes?.length ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--an-muted)' }}>
                    {t('ops.menu.bomEmpty')}
                  </p>
                ) : (
                  <ul className="ops-kds-items" style={{ borderBottom: 0 }}>
                    {bomDetail.recipes.map((r, idx) => {
                      const inv = (bomDetail.inventory || []).find((i) => i.id === r.inventoryItemId);
                      return (
                        <li key={`${r.inventoryItemId}-${idx}`}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <span>{trData(r.inventoryItemName || inv?.name || `#${r.inventoryItemId}`)}</span>
                            <strong className="ops-mono">
                              {r.quantityRequired} {trData(inv?.unit || 'kg')}
                            </strong>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="ops-ticket-totals">
              <Link to={`/menu/${bomDetail.item.id}`} className="ops-btn ops-btn--primary" style={{ width: '100%' }}>
                <OpsIcon name="edit" size={15} />
                <span>{t('ops.menu.editBtn')}</span>
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
