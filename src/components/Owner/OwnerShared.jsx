// src/components/Owner/OwnerShared.jsx
// Pieces shared by the owner pages: date-range bar, owner-only notice,
// refresh button and footnotes.
import { useState } from "react";
import Layout from "../Layout/Layout";
import { EmptyState, Icon } from "../ui";
import { PRESETS, formatDay } from "../../lib/ownerSummary";

const LONG_DAY = { day: "numeric", month: "short", year: "numeric" };

function CustomRange({ from, to, onApply, disabled }) {
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  const valid = draftFrom && draftTo && draftFrom <= draftTo;
  const changed = draftFrom !== from || draftTo !== to;

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onApply(draftFrom, draftTo);
      }}
    >
      <div>
        <label htmlFor="owner-range-from" className="field-label">
          From
        </label>
        <input
          id="owner-range-from"
          type="date"
          className="input w-40"
          value={draftFrom}
          max={draftTo || undefined}
          onChange={(e) => setDraftFrom(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="owner-range-to" className="field-label">
          To
        </label>
        <input
          id="owner-range-to"
          type="date"
          className="input w-40"
          value={draftTo}
          min={draftFrom || undefined}
          onChange={(e) => setDraftTo(e.target.value)}
        />
      </div>
      <button
        type="submit"
        className="btn btn-secondary"
        disabled={disabled || !valid || !changed}
      >
        Apply
      </button>
    </form>
  );
}

// range comes from useOwnerRange()
export function DateRangeBar({ range, loading, children }) {
  const [showCustom, setShowCustom] = useState(range.preset === "custom");
  const customOpen = showCustom || range.preset === "custom";

  return (
    <div className="filter-bar justify-between">
      <div className="flex min-w-0 flex-wrap items-end gap-3">
        <div>
          <p className="field-label">Date range (UTC)</p>
          <div className="flex flex-wrap gap-1 rounded-xl bg-plum-50 p-1">
            {PRESETS.map((p) => {
              const active = range.preset === p.key && !showCustom;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setShowCustom(false);
                    range.setPreset(p.key);
                  }}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-white text-plum-700 shadow-sm"
                      : "text-gray-600 hover:text-plum-600"
                  }`}
                  aria-pressed={active}
                >
                  {p.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowCustom(true)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition ${
                customOpen ? "bg-white text-plum-700 shadow-sm" : "text-gray-600 hover:text-plum-600"
              }`}
              aria-pressed={customOpen}
            >
              Custom
            </button>
          </div>
        </div>
        {customOpen && (
          <CustomRange
            key={`${range.from}|${range.to}`}
            from={range.from}
            to={range.to}
            disabled={loading}
            onApply={(from, to) => range.setCustom(from, to)}
          />
        )}
        <p className="pb-2 text-xs text-gray-500">
          {range.from === range.to
            ? formatDay(range.from, LONG_DAY)
            : `${formatDay(range.from, LONG_DAY)} – ${formatDay(range.to, LONG_DAY)}`}
        </p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function RefreshButton({ onClick, loading }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
    >
      <Icon name="refresh" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
      {loading ? "Loading..." : "Refresh"}
    </button>
  );
}

export function OwnerOnly() {
  return (
    <Layout>
      <div className="page">
        <div className="card">
          <EmptyState
            icon="lock"
            title="Owner only"
            description="Only the business owner can see these figures."
          />
        </div>
      </div>
    </Layout>
  );
}

export function OwnerFootnotes({ generatedAt }) {
  return (
    <div className="space-y-1 text-xs text-gray-500">
      <p>Times in UTC. Revenue is what members paid, before gateway fees.</p>
      <p>Online and activity figures count from when activity tracking started.</p>
      {generatedAt && <p>Figures generated {new Date(generatedAt).toLocaleString()}.</p>}
    </div>
  );
}
