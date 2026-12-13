// src/pages/ManagerAccess.jsx
// Supervisors decide what each manager can see: only their own team of
// operators, how far back, how many rows, and whether the Managers list shows.
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import { isSupervisor, roleBadge } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  Avatar,
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  Modal,
  PageHeader,
} from "../components/ui";

const HISTORY_MIN = 1;
const HISTORY_MAX = 3650;
const ROWS_MIN = 10;
const ROWS_MAX = 100000;

const TYPE_LABELS = {
  regular: "Regular",
  creator: "Creator",
  poke: "Poke",
  outreach: "Outreach",
  stopped: "Stopped",
};
const TYPE_BADGES = {
  regular: "badge-plum",
  creator: "badge-green",
  poke: "badge-gold",
  outreach: "badge-blue",
  stopped: "badge-amber",
};
const typeLabel = (type) => TYPE_LABELS[type] || (type ? String(type) : "Regular");
const typeBadge = (type) => TYPE_BADGES[type] || "badge-gray";

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

// Resolves to { managers, error }
async function loadManagers() {
  try {
    const res = await apiFetch(`${API_BASE}/manager/supervisor/managers`);
    if (!res.ok) {
      return { managers: null, error: await readError(res, "Could not load managers.") };
    }
    const data = await res.json();
    const list = Array.isArray(data.managers) ? data.managers : [];
    return {
      managers: list.filter((m) => !isSupervisor(m.role)),
      error: null,
    };
  } catch (err) {
    console.error("Error loading managers:", err);
    return { managers: null, error: "Network error. Please try again." };
  }
}

// Loads every operator, page by page. Resolves to { operators, error }
async function loadAllOperators() {
  const all = [];
  try {
    for (let page = 1; page <= 200; page += 1) {
      const params = new URLSearchParams({
        limit: "100",
        page: String(page),
        search: "",
        operator_type: "all",
      });
      const res = await apiFetch(`${API_BASE}/manager/operators?${params.toString()}`);
      if (!res.ok) {
        return { operators: all, error: await readError(res, "Could not load operators.") };
      }
      const data = await res.json();
      const batch = Array.isArray(data.operators) ? data.operators : [];
      all.push(...batch);
      const totalPages = Number(data.totalPages) || 1;
      if (page >= totalPages || batch.length === 0) break;
    }
    return { operators: all, error: null };
  } catch (err) {
    console.error("Error loading operators:", err);
    return { operators: all, error: "Network error while loading operators." };
  }
}

// A manager with no saved view (or nothing restricted) sees everything
const hasLimits = (m) => {
  const v = m.view;
  if (!v) return false;
  return Boolean(v.team_only || v.history_days || v.max_rows || v.can_see_managers === false);
};

function Summary({ manager }) {
  const v = manager.view;
  if (!hasLimits(manager)) {
    return <span className="badge badge-gray">Sees everything</span>;
  }
  const teamCount = Array.isArray(manager.operator_ids) ? manager.operator_ids.length : 0;
  return (
    <div className="flex flex-wrap gap-1.5">
      {v.team_only ? (
        <span className="badge badge-plum">
          Team only · {teamCount} operator{teamCount === 1 ? "" : "s"}
        </span>
      ) : (
        <span className="badge badge-gray">All operators</span>
      )}
      <span className={`badge ${v.history_days ? "badge-gold" : "badge-gray"}`}>
        {v.history_days
          ? `Last ${Number(v.history_days).toLocaleString()} days`
          : "Full history"}
      </span>
      <span className={`badge ${v.max_rows ? "badge-gold" : "badge-gray"}`}>
        {v.max_rows ? `Up to ${Number(v.max_rows).toLocaleString()} rows` : "No row limit"}
      </span>
      <span className={`badge ${v.can_see_managers === false ? "badge-amber" : "badge-gray"}`}>
        {v.can_see_managers === false ? "Managers list hidden" : "Sees Managers list"}
      </span>
    </div>
  );
}

function Switch({ id, checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-gray-900">
          {label}
        </label>
        {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:ring-4 focus-visible:ring-plum-500/20 focus-visible:outline-none disabled:opacity-50 ${
          checked ? "bg-plum-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

// Text box value -> integer, null when empty, or NaN when invalid
const parseLimit = (text) => {
  const t = String(text ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isInteger(n) ? n : NaN;
};

function OperatorPicker({ operators, loading, error, selected, onChange, disabled }) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      operators.filter(
        (op) =>
          !q ||
          String(op.username || "").toLowerCase().includes(q) ||
          String(op.full_name || "").toLowerCase().includes(q) ||
          typeLabel(op.operator_type).toLowerCase().includes(q),
      ),
    [operators, q],
  );
  const allVisibleSelected = visible.length > 0 && visible.every((op) => selected.has(op.id));
  const unknownCount = [...selected].filter((id) => !operators.some((op) => op.id === id)).length;

  const toggle = (id) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };

  const toggleVisible = () => {
    const next = new Set(selected);
    if (allVisibleSelected) visible.forEach((op) => next.delete(op.id));
    else visible.forEach((op) => next.add(op.id));
    onChange(next);
  };

  return (
    <div className="rounded-2xl border border-plum-100">
      <div className="flex flex-wrap items-center gap-2 border-b border-plum-100 p-3">
        <div className="relative min-w-[180px] flex-1">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search operators..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={disabled}
          />
        </div>
        <button
          type="button"
          onClick={toggleVisible}
          disabled={disabled || visible.length === 0}
          className="btn btn-sm btn-secondary"
        >
          {allVisibleSelected ? "Clear visible" : "Select all visible"}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 text-xs text-gray-500">
        <span>
          {selected.size} selected
          {unknownCount > 0 ? ` (${unknownCount} not in the list)` : ""}
        </span>
        {q && <span>{visible.length} shown</span>}
      </div>
      {error && (
        <div className="px-3 pt-2">
          <ErrorBanner>
            <p>{error}</p>
          </ErrorBanner>
        </div>
      )}
      <div className="max-h-72 overflow-y-auto p-2">
        {loading ? (
          <LoadingBlock label="Loading operators..." />
        ) : visible.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-gray-400">
            {operators.length === 0 ? "No operators found." : "No operators match your search."}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {visible.map((op) => (
              <li key={op.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-plum-50/60">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 rounded border-gray-300 accent-plum-600"
                    checked={selected.has(op.id)}
                    onChange={() => toggle(op.id)}
                    disabled={disabled}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900">
                      {op.username}
                    </span>
                    {op.full_name && (
                      <span className="block truncate text-xs text-gray-500">{op.full_name}</span>
                    )}
                  </span>
                  {op.is_active === false && <span className="badge badge-gray">Inactive</span>}
                  <span className={`badge ${typeBadge(op.operator_type)}`}>
                    {typeLabel(op.operator_type)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function ManagerAccess() {
  const [role] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("manager") || "{}").role || null;
    } catch {
      return null;
    }
  });
  const allowed = isSupervisor(role);

  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  // Operators for the team picker (loaded once, when first needed)
  const [operators, setOperators] = useState([]);
  const [operatorsState, setOperatorsState] = useState("idle"); // idle | loading | done
  const [operatorsError, setOperatorsError] = useState("");

  // Editor
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Callers set loading=true first; state is updated once the request finishes.
  const fetchManagers = useCallback(
    () =>
      loadManagers().then((result) => {
        setListError(result.error || "");
        if (result.managers) setManagers(result.managers);
        setLoading(false);
      }),
    [],
  );

  useEffect(() => {
    if (allowed) fetchManagers();
  }, [allowed, fetchManagers]);

  const ensureOperators = () => {
    if (operatorsState !== "idle") return;
    setOperatorsState("loading");
    loadAllOperators().then((result) => {
      setOperators(result.operators);
      setOperatorsError(result.error || "");
      setOperatorsState(result.error ? "idle" : "done");
    });
  };

  const openEditor = (manager) => {
    const v = manager.view || {};
    setEditing(manager);
    setForm({
      team_only: Boolean(v.team_only),
      operator_ids: new Set(Array.isArray(manager.operator_ids) ? manager.operator_ids : []),
      history_days: v.history_days ? String(v.history_days) : "",
      max_rows: v.max_rows ? String(v.max_rows) : "",
      can_see_managers: v.can_see_managers !== false,
    });
    setSaveError("");
    ensureOperators();
  };

  const closeEditor = () => {
    if (saving) return;
    setEditing(null);
    setForm(null);
    setSaveError("");
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async (e) => {
    e?.preventDefault();
    if (!editing || !form || saving) return;

    const history = parseLimit(form.history_days);
    const rows = parseLimit(form.max_rows);
    if (history !== null && (Number.isNaN(history) || history < HISTORY_MIN || history > HISTORY_MAX)) {
      setSaveError(
        `History limit must be a whole number from ${HISTORY_MIN} to ${HISTORY_MAX.toLocaleString()}, or empty for no limit.`,
      );
      return;
    }
    if (rows !== null && (Number.isNaN(rows) || rows < ROWS_MIN || rows > ROWS_MAX)) {
      setSaveError(
        `Row limit must be a whole number from ${ROWS_MIN} to ${ROWS_MAX.toLocaleString()}, or empty for no limit.`,
      );
      return;
    }
    if (form.team_only && form.operator_ids.size === 0) {
      setSaveError("Pick at least one operator for this manager's team, or turn off team only.");
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const res = await apiFetch(
        `${API_BASE}/manager/supervisor/managers/${encodeURIComponent(editing.id)}/view`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            team_only: form.team_only,
            history_days: history,
            max_rows: rows,
            can_see_managers: form.can_see_managers,
            operator_ids: [...form.operator_ids],
          }),
        },
      );
      if (!res.ok) {
        setSaveError(await readError(res, "Could not save these settings."));
        return;
      }
      const name = editing.username || "Manager";
      setEditing(null);
      setForm(null);
      setNotice(`Saved what ${name} can see.`);
      setLoading(true);
      await fetchManagers();
    } catch (err) {
      console.error("Error saving manager view:", err);
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!allowed) {
    return (
      <Layout>
        <div className="page">
          <div className="card">
            <EmptyState
              icon="lock"
              title="Supervisors only"
              description="Only supervisors can change what managers see."
            />
          </div>
        </div>
      </Layout>
    );
  }

  const q = search.trim().toLowerCase();
  const visibleManagers = managers.filter(
    (m) =>
      !q ||
      String(m.username || "").toLowerCase().includes(q) ||
      String(m.full_name || "").toLowerCase().includes(q) ||
      String(m.email || "").toLowerCase().includes(q),
  );

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Supervisor"
          title="Teams & access"
          subtitle="Choose which operators each manager sees, how far back, and how many rows."
          actions={
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchManagers();
              }}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        <p className="text-sm text-gray-600">
          Managers without settings see everything. Supervisors always see everything.
        </p>

        <div className="filter-bar">
          <div className="relative min-w-[200px] flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search by username, name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
        </div>

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="min-w-0 flex-1">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="-my-1 shrink-0 rounded-lg p-1 hover:bg-emerald-100"
              aria-label="Dismiss"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>
        )}

        {listError && (
          <ErrorBanner>
            <p>{listError}</p>
          </ErrorBanner>
        )}

        {loading ? (
          <div className="card">
            <LoadingBlock label="Loading managers..." />
          </div>
        ) : visibleManagers.length === 0 ? (
          <div className="card">
            <EmptyState
              icon="briefcase"
              title={q ? "No managers match your search" : "No managers yet"}
              description={q ? "Try a different search." : "Managers you add will appear here."}
            />
          </div>
        ) : (
          <div className="card divide-y divide-plum-100/80 overflow-hidden">
            {visibleManagers.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openEditor(m)}
                className="flex w-full flex-col gap-3 px-4 py-3 text-left transition hover:bg-plum-50/60 focus-visible:bg-plum-50/60 focus-visible:outline-none sm:flex-row sm:items-center sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3 sm:w-64 sm:shrink-0">
                  <Avatar name={m.full_name || m.username} size="h-9 w-9" />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 font-medium text-gray-900">
                      <span className="truncate">{m.username}</span>
                      <span className={`badge ${roleBadge(m.role)} capitalize`}>{m.role}</span>
                      {m.is_active === false && <span className="badge badge-gray">Inactive</span>}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {m.full_name || m.email || ""}
                    </p>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <Summary manager={m} />
                </div>
                <span className="hidden items-center gap-1 text-xs font-semibold text-plum-600 sm:inline-flex">
                  <Icon name="edit" className="h-3.5 w-3.5" />
                  Edit
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {editing && form && (
        <Modal
          size="lg"
          title={`What ${editing.username} can see`}
          subtitle={editing.full_name || editing.email || ""}
          onClose={closeEditor}
          footer={
            <>
              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="manager-view-form"
                disabled={saving}
                className="btn btn-primary"
              >
                <Icon name="check" className="h-4 w-4" />
                {saving ? "Saving..." : "Save"}
              </button>
            </>
          }
        >
          <form id="manager-view-form" onSubmit={save} className="space-y-5">
            {saveError && (
              <ErrorBanner>
                <p>{saveError}</p>
              </ErrorBanner>
            )}

            <Switch
              id="view-team-only"
              checked={form.team_only}
              onChange={(v) => setField("team_only", v)}
              label="Only show this manager's team"
              description="Conversations, messages and operators are limited to the operators picked below."
              disabled={saving}
            />

            {form.team_only && (
              <OperatorPicker
                operators={operators}
                loading={operatorsState === "loading"}
                error={operatorsError}
                selected={form.operator_ids}
                onChange={(next) => setField("operator_ids", next)}
                disabled={saving}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="view-history" className="field-label">
                  History limit (days)
                </label>
                <input
                  id="view-history"
                  type="number"
                  inputMode="numeric"
                  min={HISTORY_MIN}
                  max={HISTORY_MAX}
                  step={1}
                  className="input"
                  value={form.history_days}
                  onChange={(e) => setField("history_days", e.target.value)}
                  placeholder="No limit"
                  disabled={saving}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {HISTORY_MIN} to {HISTORY_MAX.toLocaleString()}. Leave empty for no limit.
                </p>
              </div>
              <div>
                <label htmlFor="view-rows" className="field-label">
                  Row limit
                </label>
                <input
                  id="view-rows"
                  type="number"
                  inputMode="numeric"
                  min={ROWS_MIN}
                  max={ROWS_MAX}
                  step={1}
                  className="input"
                  value={form.max_rows}
                  onChange={(e) => setField("max_rows", e.target.value)}
                  placeholder="No limit"
                  disabled={saving}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {ROWS_MIN} to {ROWS_MAX.toLocaleString()}. Leave empty for no limit.
                </p>
              </div>
            </div>

            <Switch
              id="view-can-see-managers"
              checked={form.can_see_managers}
              onChange={(v) => setField("can_see_managers", v)}
              label="Can see the Managers list"
              description="When off, the Managers page is hidden for this manager."
              disabled={saving}
            />
          </form>
        </Modal>
      )}
    </Layout>
  );
}
