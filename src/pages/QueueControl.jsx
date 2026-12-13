// src/pages/QueueControl.jsx
// Supervisors pause or resume the operator queues, with an optional note
// that operators see while a queue is paused.
import { useCallback, useEffect, useState } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import { isSupervisor } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
} from "../components/ui";

const SCOPES = [
  {
    scope: "all",
    label: "Everything",
    description: "Stops every queue and outreach send at once.",
  },
  {
    scope: "regular",
    label: "Regular queue",
    description: "New member messages waiting for an operator.",
  },
  {
    scope: "stopped",
    label: "Stopped conversations",
    description: "Work from conversations that had stopped.",
  },
  {
    scope: "poke",
    label: "Poke queue",
    description: "Work for poke operators.",
  },
  {
    scope: "outreach",
    label: "Outreach sends",
    description: "Outreach messages sent to members.",
  },
];

const NOTE_MAX = 200;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "");

// updated_by may be a name, an id or an object; only show readable names
const updatedByName = (value) => {
  if (!value) return "";
  if (typeof value === "object") return value.username || value.full_name || "";
  return UUID_RE.test(String(value)) ? "" : String(value);
};

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

// Resolves to { controls, canEdit, error }
async function loadControls() {
  try {
    const res = await apiFetch(`${API_BASE}/manager/queue-controls`);
    if (!res.ok) {
      return {
        controls: null,
        canEdit: false,
        error: await readError(res, "Could not load queue controls."),
      };
    }
    const data = await res.json();
    return {
      controls: Array.isArray(data.controls) ? data.controls : [],
      canEdit: data.can_edit !== false,
      error: null,
    };
  } catch (err) {
    console.error("Error loading queue controls:", err);
    return { controls: null, canEdit: false, error: "Network error. Please try again." };
  }
}

function QueueCard({ meta, control, coveredByAll, canEdit, busy, onSave }) {
  const paused = Boolean(control?.paused);
  const [note, setNote] = useState(control?.message || "");
  const [lastSaved, setLastSaved] = useState(control?.message || "");
  // Keep the note box in step with the server after a refresh
  if ((control?.message || "") !== lastSaved) {
    setLastSaved(control?.message || "");
    setNote(control?.message || "");
  }

  const isAll = meta.scope === "all";
  const noteChanged = note.trim() !== (control?.message || "").trim();
  const who = updatedByName(control?.updated_by);
  const noteId = `queue-note-${meta.scope}`;

  const tone = paused
    ? "border-amber-300 ring-1 ring-amber-200"
    : coveredByAll
      ? "border-amber-200 bg-amber-50/30"
      : "";

  return (
    <div className={`card flex flex-col ${tone} ${isAll ? "lg:col-span-2" : ""}`}>
      <div className="card-header">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              paused ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
            }`}
          >
            <Icon name={paused ? "pause" : "play"} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="card-title">{meta.label}</p>
            <p className="text-xs text-gray-500">{meta.description}</p>
          </div>
        </div>
        <span className={`badge ${paused ? "badge-amber" : "badge-green"}`}>
          <span
            className={`h-1.5 w-1.5 rounded-full ${paused ? "bg-amber-500" : "bg-emerald-500"}`}
          />
          {paused ? "Paused" : "Running"}
        </span>
      </div>

      <div className="card-pad flex flex-1 flex-col gap-3">
        {coveredByAll && !paused && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Paused by "Everything". This queue stays stopped until Everything is resumed.
          </p>
        )}

        {paused && control?.message && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="text-xs font-semibold text-amber-800">Note shown to operators</p>
            <p className="mt-0.5 text-sm whitespace-pre-wrap text-amber-900">
              {control.message}
            </p>
          </div>
        )}

        {canEdit && (
          <div>
            <label htmlFor={noteId} className="field-label">
              Note for operators while paused (optional)
            </label>
            <textarea
              id={noteId}
              rows={2}
              maxLength={NOTE_MAX}
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Short break, back at 14:00"
              disabled={busy}
            />
            <p className="mt-1 text-right text-[11px] text-gray-400 tabular-nums">
              {note.length}/{NOTE_MAX}
            </p>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <p className="mr-auto text-xs text-gray-500">
            {control?.updated_at
              ? `${paused ? "Paused" : "Updated"} ${formatDateTime(control.updated_at)}${who ? ` by ${who}` : ""}`
              : "Never paused"}
          </p>
          {canEdit && paused && noteChanged && (
            <button
              type="button"
              onClick={() => onSave(meta, true, note)}
              disabled={busy}
              className="btn btn-sm btn-secondary"
            >
              Update note
            </button>
          )}
          {canEdit &&
            (paused ? (
              <button
                type="button"
                onClick={() => onSave(meta, false, note)}
                disabled={busy}
                className="btn btn-sm btn-success"
              >
                <Icon name="play" className="h-3.5 w-3.5" />
                {busy ? "Saving..." : "Resume"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSave(meta, true, note)}
                disabled={busy}
                className={`btn btn-sm ${isAll ? "btn-danger" : "btn-danger-soft"}`}
              >
                <Icon name="pause" className="h-3.5 w-3.5" />
                {busy ? "Saving..." : isAll ? "Pause everything" : "Pause"}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

export default function QueueControl() {
  const [role] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("manager") || "{}").role || null;
    } catch {
      return null;
    }
  });
  const allowed = isSupervisor(role);

  const [controls, setControls] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingScope, setSavingScope] = useState(null);

  // Callers set loading=true first; state is updated once the request finishes.
  const fetchControls = useCallback(
    () =>
      loadControls().then((result) => {
        setError(result.error || "");
        if (result.controls) {
          setControls(result.controls);
          setCanEdit(result.canEdit);
        }
        setLoading(false);
      }),
    [],
  );

  useEffect(() => {
    if (allowed) fetchControls();
  }, [allowed, fetchControls]);

  const save = async (meta, paused, note) => {
    if (savingScope) return;
    if (
      paused &&
      meta.scope === "all" &&
      !controls.find((c) => c.scope === "all")?.paused &&
      !window.confirm(
        "Pause everything? Operators will stop receiving work from every queue and outreach sends stop until you resume.",
      )
    ) {
      return;
    }
    setSavingScope(meta.scope);
    setError("");
    setNotice("");
    try {
      const message = note.trim().slice(0, NOTE_MAX);
      const res = await apiFetch(`${API_BASE}/manager/queue-controls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: meta.scope, paused, message }),
      });
      if (!res.ok) {
        setError(await readError(res, `Could not update ${meta.label}.`));
        return;
      }
      const wasPaused = Boolean(controls.find((c) => c.scope === meta.scope)?.paused);
      setNotice(
        !paused
          ? `${meta.label} is running again.`
          : wasPaused
            ? `Note for ${meta.label} updated.`
            : `${meta.label} is paused.`,
      );
      await fetchControls();
    } catch (err) {
      console.error("Error saving queue control:", err);
      setError("Network error. Please try again.");
    } finally {
      setSavingScope(null);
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
              description="Only supervisors can pause or resume the queues."
            />
          </div>
        </div>
      </Layout>
    );
  }

  const byScope = Object.fromEntries(controls.map((c) => [c.scope, c]));
  const allPaused = Boolean(byScope.all?.paused);
  const pausedCount = SCOPES.filter((s) => byScope[s.scope]?.paused).length;

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Supervisor"
          title="Queue control"
          subtitle="Pause a queue to stop operators getting new work from it. Resume it when you are ready."
          actions={
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchControls();
              }}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        {!loading && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
              allPaused
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : pausedCount > 0
                  ? "border-amber-200 bg-amber-50/60 text-amber-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <Icon
              name={allPaused || pausedCount > 0 ? "pause" : "play"}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <p className="min-w-0">
              {allPaused
                ? "Everything is paused. No queue is handing out work."
                : pausedCount > 0
                  ? `${pausedCount} queue${pausedCount === 1 ? " is" : "s are"} paused. The rest are running.`
                  : "All queues are running."}
            </p>
          </div>
        )}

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

        {error && (
          <ErrorBanner>
            <p>{error}</p>
          </ErrorBanner>
        )}

        {loading ? (
          <div className="card">
            <LoadingBlock label="Loading queues..." />
          </div>
        ) : (
          <>
            {!canEdit && (
              <p className="text-sm text-gray-500">
                You can see the queue status but cannot change it.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {SCOPES.map((meta) => (
                <QueueCard
                  key={meta.scope}
                  meta={meta}
                  control={byScope[meta.scope]}
                  coveredByAll={allPaused && meta.scope !== "all"}
                  canEdit={canEdit}
                  busy={savingScope === meta.scope}
                  onSave={save}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
