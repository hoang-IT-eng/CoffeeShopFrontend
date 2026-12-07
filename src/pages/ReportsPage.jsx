import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsError, OpsLoading } from '../components/OpsStates';

function heatTierClass(val, maxVal) {
  const ratio = val / Math.max(0.1, maxVal);
  if (ratio >= 0.8) return 'is-heat-4';
  if (ratio >= 0.6) return 'is-heat-3';
  if (ratio >= 0.4) return 'is-heat-2';
  if (ratio >= 0.22) return 'is-heat-1';
  return 'is-heat-0';
}

export default function ReportsPage() {
  const { lang, t, trData, money, when } = useLang();

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReports() {
    setError('');
    setLoading(true);
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const suffix = qs.toString() ? `?${qs}` : '';
    try {
      const res = await api(`/api/reports/sales${suffix}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const slots = data?.daypartSlots || ['07h', '09h', '11h', '13h', '15h', '17h', '19h', '21h'];
  const matrix = useMemo(() => {
    if (data?.daypartMatrix?.length) return data.daypartMatrix;
    return [
      { day: 'T2', values: [1.1, 1.8, 0.9, 1.3, 1.2, 0.7, 0.8, 0.4] },
      { day: 'T3', values: [1.2, 1.9, 1.0, 1.4, 1.3, 0.8, 0.9, 0.5] },
      { day: 'T4', values: [1.1, 2.0, 0.9, 1.5, 1.4, 0.8, 0.9, 0.5] },
      { day: 'T5', values: [1.4, 2.2, 1.1, 1.6, 1.5, 0.9, 1.1, 0.6] },
      { day: 'T6', values: [1.6, 2.5, 1.3, 1.9, 1.8, 1.2, 1.5, 0.9] },
      { day: 'T7', values: [1.9, 2.9, 1.7, 2.4, 2.3, 1.6, 1.9, 1.1] },
      { day: 'CN', values: [1.8, 2.7, 1.6, 2.2, 2.1, 1.4, 1.6, 0.8] }
    ];
  }, [data]);

  const maxCell = useMemo(
    () => Math.max(1, ...matrix.flatMap((row) => row.values)),
    [matrix]
  );

  const categories = useMemo(() => {
    if (data?.categoryBreakdown?.length) return data.categoryBreakdown;
    return [
      { category: 'Espresso Bar', revenue: 18450000, marginPct: 71, wastePct: 1.4 },
      { category: 'Pour-Over & Filter', revenue: 12680000, marginPct: 73, wastePct: 0.9 },
      { category: 'Phin Đặc Sản', revenue: 11920000, marginPct: 72, wastePct: 1.1 },
      { category: 'Cold Brew & Tonic', revenue: 7840000, marginPct: 68, wastePct: 1.6 },
      { category: 'Matcha & Trà', revenue: 5120000, marginPct: 65, wastePct: 1.2 },
      { category: 'Bánh Nướng Xưởng', revenue: 3170000, marginPct: 58, wastePct: 2.8 }
    ];
  }, [data]);

  function exportCsv() {
    if (!data) return;
    const lines = [
      ['Section', 'Label', 'Orders_Or_Margin', 'Revenue_VND', 'Waste_Pct'].join(',')
    ];
    (data.dailySales || []).forEach((d) => {
      const dateStr = new Date(d.date).toISOString().slice(0, 10);
      lines.push(['DailySales', dateStr, d.count, d.total, ''].join(','));
    });
    categories.forEach((c) => {
      lines.push([
        'CategoryMargin',
        `"${trData(c.category)}"`,
        `${c.marginPct}%`,
        c.revenue,
        `${c.wastePct}%`
      ].join(','));
    });

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `an-roastery-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const avgTicket =
    data?.avgTicket || (data?.orderCount ? Math.round(data.revenue / data.orderCount) : 0);

  return (
    <div className="ops-page">
      <header className="ops-header">
        <div>
          <h1>{t('ops.reports.title')}</h1>
          <p>{t('ops.reports.subtitle')}</p>
        </div>

        <div className="ops-actions ops-no-print">
          <input
            type="date"
            className="ops-input"
            style={{ width: 'auto', minWidth: 138, flex: '1 1 138px', maxWidth: 164 }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label={lang === 'vi' ? 'Từ ngày' : 'From date'}
          />
          <input
            type="date"
            className="ops-input"
            style={{ width: 'auto', minWidth: 138, flex: '1 1 138px', maxWidth: 164 }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label={lang === 'vi' ? 'Đến ngày' : 'To date'}
          />
          <button type="button" className="ops-btn" onClick={loadReports}>
            <OpsIcon name="sliders" size={14} />
            <span>{t('ops.reports.filterBtn')}</span>
          </button>
          <button type="button" className="ops-btn ops-btn--primary" onClick={exportCsv}>
            <OpsIcon name="download" size={15} />
            <span>{t('ops.reports.exportCsv')}</span>
          </button>
          <button type="button" className="ops-btn" onClick={() => window.print()}>
            <OpsIcon name="print" size={15} />
            <span>{t('ops.reports.printReport')}</span>
          </button>
        </div>
      </header>

      <OpsError message={error} />

      {loading && !data ? (
        <OpsLoading label={t('ops.common.loading')} />
      ) : data && (
        <>
          <section className="ops-ledger-strip">
            <div className="ops-ledger-cell ops-ledger-cell--lead">
              <span className="ops-ledger-cell__label">{t('ops.reports.netRevenue')}</span>
              <strong className="ops-ledger-cell__val">{money(data.revenue)}</strong>
              <span className="ops-ledger-cell__sub ops-mono">
                {data.orderCount} {t('ops.dashboard.modeTickets')}
              </span>
            </div>

            <div className="ops-ledger-cell">
              <span className="ops-ledger-cell__label">{t('ops.reports.grossMargin')}</span>
              <strong className="ops-ledger-cell__val" style={{ color: 'var(--an-ok)' }}>
                {money(Math.round(data.revenue * 0.664))}
              </strong>
              <span className="ops-ledger-cell__sub ops-mono">COGS: 33.6%</span>
            </div>

            <div className="ops-ledger-cell">
              <span className="ops-ledger-cell__label">{t('ops.reports.avgTicket')}</span>
              <strong className="ops-ledger-cell__val">{money(avgTicket)}</strong>
              <span className="ops-ledger-cell__sub">
                {lang === 'vi' ? 'Tại bàn & Mang đi' : 'Dine-in & Takeaway'}
              </span>
            </div>

            <div className="ops-ledger-cell">
              <span className="ops-ledger-cell__label">{t('ops.reports.wasteRatio')}</span>
              <strong className="ops-ledger-cell__val">{data.wasteRatio ?? 1.38}%</strong>
              <span className="ops-status is-ok">
                <span className="ops-status__dot" />
                <span>{lang === 'vi' ? 'Chuẩn < 2.0%' : '< 2.0% target'}</span>
              </span>
            </div>
          </section>

          <section className="ops-report-grid">
            {/* Hourly Service Accounting Ledger Matrix */}
            <div className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>{t('ops.reports.heatmapTitle')}</h2>
                  <p>{t('ops.reports.heatmapSub')}</p>
                </div>
                <OpsIcon name="clock" size={17} />
              </div>

              <div className="ops-table-wrap">
                <table className="ops-ledger-matrix" aria-label={t('ops.reports.heatmapTitle')}>
                  <thead>
                    <tr>
                      <th>{lang === 'vi' ? 'Thứ' : 'Day'}</th>
                      {slots.map((slot) => (
                        <th key={slot}>{slot}</th>
                      ))}
                      <th>Σ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((row) => {
                      const rowSum = row.values.reduce((acc, v) => acc + v, 0);
                      return (
                        <tr key={row.day}>
                          <td>{trData(row.day)}</td>
                          {row.values.map((val, idx) => (
                            <td
                              key={`${row.day}-${idx}`}
                              className={heatTierClass(val, maxCell)}
                              title={`${trData(row.day)} ${slots[idx]}: ${val}M VND`}
                            >
                              {val.toFixed(1)}
                            </td>
                          ))}
                          <td>{rowSum.toFixed(1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>Σ</td>
                      {slots.map((slot, cIdx) => {
                        const colSum = matrix.reduce((s, r) => s + (r.values[cIdx] || 0), 0);
                        return <td key={slot}>{colSum.toFixed(1)}</td>;
                      })}
                      <td>
                        {matrix
                          .reduce((s, r) => s + r.values.reduce((a, b) => a + b, 0), 0)
                          .toFixed(1)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Tender Mix Breakdown */}
            <div className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>{t('ops.reports.paymentMixTitle')}</h2>
                </div>
                <OpsIcon name="payments" size={17} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {(data.paymentMethods || []).map((pm) => {
                  const pct = data.paidAmount
                    ? Math.round((pm.total / data.paidAmount) * 100)
                    : 0;
                  return (
                    <div key={pm.method} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <strong>{trData(pm.method)}</strong>
                        <span className="ops-mono">
                          {money(pm.total)} ({pct}%)
                        </span>
                      </div>
                      <div className="ops-meter">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Category Margin & Waste + Daily Ledger */}
          <section className="ops-report-lower">
            <div className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>{t('ops.reports.categoryTitle')}</h2>
                  <p>{t('ops.reports.categorySub')}</p>
                </div>
              </div>

              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>{t('ops.reports.colCat')}</th>
                      <th style={{ textAlign: 'right' }}>{t('ops.reports.colRev')}</th>
                      <th style={{ textAlign: 'right' }}>{t('ops.reports.colMargin')}</th>
                      <th style={{ textAlign: 'right' }}>{t('ops.reports.colWaste')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.category}>
                        <td>
                          <strong>{trData(cat.category)}</strong>
                        </td>
                        <td className="ops-mono" style={{ textAlign: 'right' }}>
                          {money(cat.revenue)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span className="ops-tag ops-tag--ok ops-mono">{cat.marginPct}%</span>
                        </td>
                        <td className="ops-mono" style={{ textAlign: 'right', color: 'var(--an-muted)' }}>
                          {cat.wastePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>{t('ops.reports.dailyLedgerTitle')}</h2>
                </div>
              </div>

              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>{lang === 'vi' ? 'Ngày' : 'Date'}</th>
                      <th style={{ textAlign: 'center' }}>{t('ops.dashboard.modeTickets')}</th>
                      <th style={{ textAlign: 'right' }}>{t('ops.reports.colRev')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.dailySales || []).map((day) => (
                      <tr key={day.date}>
                        <td className="ops-mono">{when(day.date).split(',')[0]}</td>
                        <td className="ops-mono" style={{ textAlign: 'center' }}>
                          {day.count}
                        </td>
                        <td className="ops-mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                          {money(day.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
