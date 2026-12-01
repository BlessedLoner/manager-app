// src/components/ui/index.jsx
// Shared building blocks for the manager pages (StripPals plum/gold look).
import { useEffect } from "react";
import Icon from "./Icon";

export { Icon };

const HERO_BG =
  "radial-gradient(circle at 85% 15%, rgba(247, 209, 170, 0.22), transparent 45%), linear-gradient(135deg, #20070d 0%, #4a1c25 55%, #683039 100%)";

// Dark plum hero band at the top of every page
export function PageHeader({ eyebrow, title, subtitle, actions, children }) {
  return (
    <div
      className="relative z-10 rounded-3xl px-5 py-6 text-white shadow-card sm:px-7 sm:py-7"
      style={{ background: HERO_BG }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-semibold tracking-[0.2em] text-gold-200 uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 max-w-2xl text-sm text-white/65">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

const TONES = {
  plum: "bg-plum-100 text-plum-600",
  gold: "bg-gold-100 text-gold-700",
  green: "bg-emerald-50 text-emerald-600",
  red: "bg-red-50 text-red-600",
  blue: "bg-sky-50 text-sky-600",
  amber: "bg-amber-50 text-amber-600",
  gray: "bg-gray-100 text-gray-600",
};

export function StatCard({ label, value, icon, tone = "plum", hint, loading }) {
  return (
    <div className="card card-pad flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
          {label}
        </p>
        <p className="mt-2 truncate text-2xl font-semibold text-gray-900 tabular-nums sm:text-3xl">
          {loading ? (
            <span className="inline-block h-7 w-20 animate-pulse rounded-lg bg-plum-100" />
          ) : (
            value
          )}
        </p>
        {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      </div>
      {icon && (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${TONES[tone] || TONES.plum}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function Spinner({ className = "h-8 w-8" }) {
  return <span className={`spinner ${className}`} role="status" aria-label="Loading" />;
}

export function LoadingBlock({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-sm text-gray-500">
      <Spinner />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, description, children }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-plum-50 text-plum-400">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <p className="font-semibold text-gray-800">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-gray-500">{description}</p>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

// Table row helpers so loading/empty states live inside the table body
export function TableStateRow({ colSpan, loading, empty, icon, title, description }) {
  if (loading) {
    return (
      <tr>
        <td colSpan={colSpan} className="!p-0">
          <LoadingBlock />
        </td>
      </tr>
    );
  }
  if (empty) {
    return (
      <tr>
        <td colSpan={colSpan} className="!p-0">
          <EmptyState icon={icon} title={title} description={description} />
        </td>
      </tr>
    );
  }
  return null;
}

export function Pagination({ page, totalPages, onPageChange, total, pageSize, itemLabel = "results" }) {
  if (!totalPages || totalPages < 1) return null;
  const first = total ? (page - 1) * (pageSize || 0) + 1 : 0;
  const last = total && pageSize ? Math.min(total, page * pageSize) : 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-plum-100/80 px-4 py-3 sm:px-5">
      <p className="text-xs text-gray-500">
        {total && pageSize ? (
          <>
            Showing <span className="font-semibold text-gray-700">{first.toLocaleString()}</span>
            {"–"}
            <span className="font-semibold text-gray-700">{last.toLocaleString()}</span> of{" "}
            <span className="font-semibold text-gray-700">{Number(total).toLocaleString()}</span>{" "}
            {itemLabel}
          </>
        ) : (
          <>
            Page {page} of {totalPages}
          </>
        )}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="btn btn-secondary btn-sm"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Previous
        </button>
        <span className="px-1 text-xs font-medium text-gray-600 tabular-nums">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="btn btn-secondary btn-sm"
        >
          Next
          <Icon name="chevronRight" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

const MODAL_SIZES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  full: "max-w-6xl",
};

export function Modal({ open = true, onClose, title, subtitle, size = "md", footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && onClose) onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className={`modal-panel ${MODAL_SIZES[size] || MODAL_SIZES.md}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="btn-icon -mr-2" aria-label="Close">
              <Icon name="x" className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, className = "" }) {
  return (
    <div className={className}>
      <p className="detail-label">{label}</p>
      <div className="detail-value">{children}</div>
    </div>
  );
}

export function Avatar({ name, src, size = "h-9 w-9" }) {
  const initials =
    String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "?";
  if (src) {
    return <img src={src} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span
      className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-plum-500 to-gold-400 text-xs font-semibold text-white`}
    >
      {initials}
    </span>
  );
}

export function ErrorBanner({ children }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
