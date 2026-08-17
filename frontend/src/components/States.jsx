import "./states.css";

export function Loading({ label = "Loading" }) {
  return (
    <div className="state state--loading" role="status" aria-live="polite">
      <span className="state__pulse" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function EmptyState({ title, hint }) {
  return (
    <div className="state state--empty">
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
    </div>
  );
}

export function ErrorState({ onRetry }) {
  return (
    <div className="state state--error">
      <h3>Couldn't reach the graph</h3>
      <p>The database didn't respond. Check your connection and try again.</p>
      {onRetry && (
        <button className="btn btn--outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
