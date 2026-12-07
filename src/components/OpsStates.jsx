import OpsIcon from './OpsIcons';

export function OpsLoading({ label }) {
  return (
    <div className="ops-state" role="status" aria-live="polite">
      <OpsIcon name="roastery" size={20} />
      <span>{label}</span>
    </div>
  );
}

export function OpsEmpty({ icon = 'receipt', title, body, action = null }) {
  return (
    <div className="ops-state ops-state--empty">
      <OpsIcon name={icon} size={24} />
      {title && <h3>{title}</h3>}
      {body && <p>{body}</p>}
      {action}
    </div>
  );
}

export function OpsError({ message }) {
  if (!message) return null;
  return (
    <div className="ops-alert" role="alert">
      <span className="ops-alert__row">
        <OpsIcon name="alert" size={16} />
        <span>{message}</span>
      </span>
    </div>
  );
}
