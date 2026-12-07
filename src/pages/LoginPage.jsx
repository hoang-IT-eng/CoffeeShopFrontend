import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import OpsIcon from '../components/OpsIcons';
import { OpsError } from '../components/OpsStates';

const PRESETS = [
  { key: 'admin', labelKey: 'ops.login.presetAdmin', email: 'newadmin@coffee.com', pass: 'NewAdmin@123' },
  { key: 'cashier', labelKey: 'ops.login.presetCashier', email: 'cashier@coffee.com', pass: 'Cashier@123' },
  { key: 'waiter', labelKey: 'ops.login.presetWaiter', email: 'waiter@coffee.com', pass: 'Waiter@123' }
];

export default function LoginPage() {
  const { user, ready, login } = useAuth();
  const { lang, setLang, t } = useLang();
  const [email, setEmail] = useState('newadmin@coffee.com');
  const [password, setPassword] = useState('NewAdmin@123');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (ready && user) return <Navigate to="/dashboard" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, rememberMe);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ops-login-wrap">
      <div className="ops-login-topbar">
        <Link to="/" className="ops-btn ops-btn--sm">
          <OpsIcon name="arrowLeft" size={15} />
          <span>{t('ops.shell.navStorefront')}</span>
        </Link>

        <div className="ops-lang-toggle" role="group" aria-label="Language">
          <button
            type="button"
            className={lang === 'vi' ? 'is-on' : ''}
            onClick={() => setLang('vi')}
          >
            VI
          </button>
          <button
            type="button"
            className={lang === 'en' ? 'is-on' : ''}
            onClick={() => setLang('en')}
          >
            EN
          </button>
        </div>
      </div>

      <section className="ops-login-sheet" aria-labelledby="login-sheet-title">
        <header className="ops-login-masthead">
          <span className="ops-login-brand">
            <OpsIcon name="roastery" size={19} />
            <span>An Roastery</span>
          </span>
          <span className="ops-login-branch">HCM-01</span>
        </header>

        <div>
          <h1 id="login-sheet-title" className="ops-login-title">
            {t('ops.login.title')}
          </h1>
          <p className="ops-login-sub">{t('ops.login.subtitle')}</p>
        </div>

        <OpsError message={error} />

        <form onSubmit={onSubmit} className="ops-login-form">
          <div className="ops-field">
            <label htmlFor="staff-email">{t('ops.login.emailLabel')}</label>
            <div style={{ position: 'relative' }}>
              <span className="ops-search-box__icon">
                <OpsIcon name="mail" size={15} />
              </span>
              <input
                id="staff-email"
                className="ops-input"
                style={{ paddingLeft: 35 }}
                type="email"
                placeholder={t('ops.login.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="ops-field">
            <label htmlFor="staff-password">{t('ops.login.passwordLabel')}</label>
            <div style={{ position: 'relative' }}>
              <span className="ops-search-box__icon">
                <OpsIcon name="lock" size={15} />
              </span>
              <input
                id="staff-password"
                className="ops-input"
                style={{ paddingLeft: 35 }}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="ops-login-row">
            <label className="ops-login-check">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#2b1d14' }}
              />
              <span>{t('ops.login.remember')}</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="ops-btn ops-btn--primary ops-login-submit"
          >
            <OpsIcon name="arrowRight" size={16} />
            <span>{loading ? t('ops.login.submitting') : t('ops.login.submit')}</span>
          </button>
        </form>

        <div className="ops-login-demo">
          <span className="ops-login-demo__head">{t('ops.login.demoLabel')}</span>
          <ul className="ops-login-demo__list">
            {PRESETS.map((preset) => (
              <li key={preset.key} className="ops-login-demo__item">
                <button
                  type="button"
                  className={`ops-login-demo__btn ${email === preset.email ? 'is-active' : ''}`}
                  onClick={() => {
                    setEmail(preset.email);
                    setPassword(preset.pass);
                  }}
                >
                  <strong>{t(preset.labelKey)}</strong>
                  <code>{preset.email} · {preset.pass}</code>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
