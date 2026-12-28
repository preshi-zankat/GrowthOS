import { AlertCircle, RefreshCcw } from "lucide-react";
import Modal from "./Modal.jsx";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`card min-w-0 ${className}`}>
      <div className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function Stats({ items }) {
  return (
    <dl className="card grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-surface p-4 sm:p-5">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Progress({ value = 0, label }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-sm bg-subtle"
    >
      <div className="h-full bg-accent transition-all" style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Bars({ data, format = String }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-48 items-stretch gap-2 sm:gap-3">
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <span className="h-4 whitespace-nowrap text-[11px] tabular-nums text-muted">
            {d.value ? format(d.value) : ""}
          </span>
          <div className="flex w-full flex-1 items-end border-b border-line">
            <div
              className="w-full rounded-t-sm bg-accent"
              style={{ height: `${(d.value / max) * 100}%` }}
            />
          </div>
          <span className="text-xs text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <div role="alert" className="card flex flex-wrap items-center gap-3 border-danger p-4 text-sm text-danger">
      <AlertCircle size={18} />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline">
          <RefreshCcw size={14} /> Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ icon: Icon, title, hint, children }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      {Icon && <Icon size={28} className="text-muted" />}
      <p className="font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function Confirm({ title, message, busy, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="button" onClick={onConfirm} disabled={busy} className="btn bg-danger text-on-accent">
          Delete
        </button>
      </div>
    </Modal>
  );
}
