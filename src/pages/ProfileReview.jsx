// src/pages/ProfileReview.jsx
// Supervisors review fictional profiles submitted by profile creators:
// approve (goes live), edit then approve, or reject with a note.
import { useCallback, useEffect, useState } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import { isSupervisor } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  Modal,
  PageHeader,
} from "../components/ui";

// Quick reasons for sending a profile back (same keys as the API)
const REJECT_REASONS = [
  { key: "photos", label: "Photos" },
  { key: "bio", label: "Bio or about text" },
  { key: "username", label: "Username" },
  { key: "location", label: "Location" },
  { key: "details", label: "Age or details" },
  { key: "copy", label: "Looks copied or duplicate" },
];

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Needs changes" },
  { value: "approved", label: "Approved" },
];

const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "CA", label: "Canada" },
  { value: "AU", label: "Australia" },
  { value: "ZA", label: "South Africa" },
];
const GENDERS = ["Female", "Male", "Non-binary"].map((v) => ({ value: v, label: v }));
const LOOKING_FOR = ["Woman", "Man", "Non-binary", "Any"].map((v) => ({
  value: v,
  label: v,
}));
const GOALS = [
  { value: "longterm", label: "Long-term relationship" },
  { value: "casual", label: "Casual" },
  { value: "marriage", label: "Marriage" },
];

// Every editable/displayed field, grouped for the preview and the edit form
const FIELD_GROUPS = [
  {
    title: "Basics",
    fields: [
      { key: "display_name", label: "Username", type: "text" },
      { key: "name", label: "Name", type: "text" },
      { key: "age", label: "Age", type: "number" },
      { key: "gender", label: "Gender", type: "select", options: GENDERS },
    ],
  },
  {
    title: "Location",
    fields: [
      { key: "country", label: "Country", type: "select", options: COUNTRIES },
      { key: "state", label: "State / region", type: "text" },
      { key: "city", label: "City", type: "text" },
      { key: "location_latitude", label: "Latitude", type: "number", step: "any" },
      { key: "location_longitude", label: "Longitude", type: "number", step: "any" },
    ],
  },
  {
    title: "Appearance",
    fields: [
      { key: "height", label: "Height (inches)", viewLabel: "Height", type: "height" },
      { key: "body_type", label: "Body type", type: "text" },
      { key: "hair_color", label: "Hair color", type: "text" },
      { key: "eye_color", label: "Eye color", type: "text" },
      { key: "tattoo", label: "Tattoos", type: "bool" },
      { key: "piercing", label: "Piercings", type: "bool" },
    ],
  },
  {
    title: "Lifestyle",
    fields: [
      { key: "marital_status", label: "Marital status", type: "text" },
      { key: "relationship", label: "Relationship", type: "text" },
      { key: "transportation", label: "Transportation", type: "text" },
      { key: "smoker", label: "Smoker", type: "bool" },
    ],
  },
  {
    title: "Looking for",
    fields: [
      { key: "looking_for", label: "Looking for", type: "select", options: LOOKING_FOR },
      { key: "looking_min_age", label: "Minimum age", type: "number" },
      { key: "looking_max_age", label: "Maximum age", type: "number" },
      { key: "relationship_goals", label: "Relationship goals", type: "goals", wide: true },
    ],
  },
  {
    title: "About",
    fields: [
      { key: "bio", label: "Bio", type: "textarea", wide: true },
      { key: "about", label: "About", type: "textarea", wide: true },
      { key: "interests", label: "Interests", type: "list", wide: true },
    ],
  },
];

const NUMBER_KEYS = FIELD_GROUPS.flatMap((g) => g.fields)
  .filter((f) => f.type === "number" || f.type === "height")
  .map((f) => f.key);

const isEmpty = (v) =>
  v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

const countryLabel = (code) =>
  COUNTRIES.find((c) => c.value === code)?.label || code || "";

const formatHeight = (inches) => {
  const n = Number(inches);
  if (!Number.isFinite(n) || n <= 0) return null;
  const rounded = Math.round(n);
  return `${Math.floor(rounded / 12)} ft ${rounded % 12} in`;
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : "");
const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "");

const locationLine = (data = {}) =>
  [data.city, data.state, countryLabel(data.country)].filter(Boolean).join(", ");

const asArray = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return {
      message: body?.error || fallback,
      errors: Array.isArray(body?.errors) ? body.errors : [],
    };
  } catch {
    return { message: fallback, errors: [] };
  }
}

// Fetch one tab of drafts; resolves to { drafts, pendingCount, error }
async function loadDrafts(status) {
  try {
    const res = await apiFetch(
      `${API_BASE}/manager/profile-drafts?status=${encodeURIComponent(status)}`,
    );
    if (!res.ok) {
      return {
        drafts: [],
        pendingCount: null,
        error: await readError(res, "Could not load profiles."),
      };
    }
    const data = await res.json();
    return {
      drafts: Array.isArray(data.drafts) ? data.drafts : [],
      pendingCount: Number(data.pending_count) || 0,
      error: null,
    };
  } catch (err) {
    console.error("Error loading profile drafts:", err);
    return {
      drafts: [],
      pendingCount: null,
      error: { message: "Network error. Please try again.", errors: [] },
    };
  }
}

function ApiError({ error }) {
  if (!error) return null;
  return (
    <ErrorBanner>
      <p>{error.message}</p>
      {error.errors?.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {error.errors.map((e, i) => (
            <li key={i}>
              {typeof e === "string" ? e : e?.message || JSON.stringify(e)}
            </li>
          ))}
        </ul>
      )}
    </ErrorBanner>
  );
}

function NotSet() {
  return <span className="font-normal text-gray-400">Not set</span>;
}

function FieldValue({ field, value }) {
  if (field.type === "bool") {
    if (value === null || value === undefined || value === "") return <NotSet />;
    return value ? "Yes" : "No";
  }
  if (isEmpty(value)) return <NotSet />;
  switch (field.type) {
    case "height":
      return (
        <>
          {formatHeight(value) || value}
          <span className="ml-1 text-xs font-normal text-gray-500">({value} in)</span>
        </>
      );
    case "select":
      return field.key === "country"
        ? `${countryLabel(value)} (${value})`
        : field.options.find((o) => o.value === value)?.label || value;
    case "goals":
      return asArray(value)
        .map((g) => GOALS.find((o) => o.value === g)?.label || g)
        .join(", ");
    case "list":
      return (
        <div className="flex flex-wrap gap-1.5">
          {asArray(value).map((item) => (
            <span key={item} className="badge badge-plum">
              {item}
            </span>
          ))}
        </div>
      );
    case "textarea":
      return (
        <p className="font-normal whitespace-pre-wrap text-gray-700">{value}</p>
      );
    default:
      return String(value);
  }
}

function PhotoTile({ url, label, tone = "plum", children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-plum-100 bg-plum-50/40">
      <a href={url} target="_blank" rel="noreferrer" className="block">
        <img
          src={url}
          alt={label || ""}
          className="aspect-[3/4] w-full object-cover"
          loading="lazy"
        />
      </a>
      {(label || children) && (
        <div className="flex flex-wrap items-center gap-2 px-2.5 py-2">
          {label && <span className={`badge badge-${tone}`}>{label}</span>}
          {children}
        </div>
      )}
    </div>
  );
}

function PhotoSection({ title, description, children, count }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-2">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {count !== undefined && <span className="text-xs text-gray-500">{count}</span>}
      </div>
      {description && <p className="mb-2 text-xs text-gray-500">{description}</p>}
      {children}
    </section>
  );
}

const PHOTO_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";

function DraftCard({ draft, onOpen }) {
  const data = draft.data || {};
  const name = data.display_name || draft.display_name || "Untitled";
  return (
    <button
      type="button"
      onClick={() => onOpen(draft)}
      className="card group flex flex-col overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-pop focus-visible:ring-4 focus-visible:ring-plum-500/20 focus-visible:outline-none"
    >
      <div className="relative aspect-[4/5] w-full bg-plum-50">
        {data.image_url ? (
          <img
            src={data.image_url}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-plum-300">
            <Icon name="image" className="h-10 w-10" />
          </div>
        )}
        {draft.revision > 1 && (
          <span className="badge badge-gold absolute top-2 left-2 shadow-sm">
            Revision {draft.revision}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="truncate font-semibold text-gray-900">
          {name}
          {data.age ? <span className="font-normal text-gray-500">, {data.age}</span> : null}
        </p>
        <p className="truncate text-sm text-gray-600">
          {locationLine(data) || "No location"}
        </p>
        <div className="mt-2 space-y-0.5 text-xs text-gray-500">
          <p className="truncate">
            By{" "}
            <span className="font-medium text-gray-700">
              {draft.creator?.username || "Unknown creator"}
            </span>
          </p>
          <p>
            Submitted {formatDate(draft.submitted_at) || "N/A"}
            {draft.revision ? ` · Revision ${draft.revision}` : ""}
          </p>
          {draft.status !== "pending" && draft.reviewed_at && (
            <p>Reviewed {formatDate(draft.reviewed_at)}</p>
          )}
        </div>
        {draft.status === "rejected" && draft.review_note && (
          <p className="mt-2 line-clamp-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            {draft.review_note}
          </p>
        )}
      </div>
    </button>
  );
}

function EditInput({ field, value, onChange }) {
  const id = `edit-${field.key}`;
  if (field.type === "bool") {
    return (
      <select
        id={id}
        className="select"
        value={value === true ? "yes" : value === false ? "no" : ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? null : e.target.value === "yes")
        }
      >
        <option value="">Not set</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    );
  }
  if (field.type === "select") {
    return (
      <select
        id={id}
        className="select"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">Not set</option>
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {value && !field.options.some((o) => o.value === value) && (
          <option value={value}>{value}</option>
        )}
      </select>
    );
  }
  if (field.type === "goals") {
    const current = asArray(value);
    return (
      <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
        {GOALS.map((g) => (
          <label key={g.value} className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 accent-plum-600"
              checked={current.includes(g.value)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...current, g.value]
                    : current.filter((x) => x !== g.value),
                )
              }
            />
            {g.label}
          </label>
        ))}
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <textarea
        id={id}
        rows={4}
        className="input"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  if (field.type === "list") {
    return (
      <>
        <input
          id={id}
          type="text"
          className="input"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Hiking, Cooking, Travel"
        />
        <p className="mt-1 text-xs text-gray-500">Separate interests with commas.</p>
      </>
    );
  }
  const numeric = field.type === "number" || field.type === "height";
  return (
    <>
      <input
        id={id}
        type={numeric ? "number" : "text"}
        step={field.step}
        className="input"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
      {field.type === "height" && formatHeight(value) && (
        <p className="mt-1 text-xs text-gray-500">{formatHeight(value)}</p>
      )}
    </>
  );
}

export default function ProfileReview() {
  const [role] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("manager") || "{}").role || null;
    } catch {
      return null;
    }
  });
  const allowed = isSupervisor(role);

  const [tab, setTab] = useState("pending");
  const [drafts, setDrafts] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [notice, setNotice] = useState("");

  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [editPrivate, setEditPrivate] = useState([]);

  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [rejectReasons, setRejectReasons] = useState([]);

  // Loads the current tab. Callers set loading=true first; state is only
  // updated once the request has finished.
  const fetchDrafts = useCallback(
    () => loadDrafts(tab).then((result) => {
      setListError(result.error);
      setDrafts(result.drafts);
      if (result.pendingCount !== null) {
        setPendingCount(result.pendingCount);
        window.dispatchEvent(
          new CustomEvent("profile-drafts-pending", { detail: result.pendingCount }),
        );
      }
      setLoading(false);
    }),
    [tab],
  );

  useEffect(() => {
    if (allowed) fetchDrafts();
  }, [allowed, fetchDrafts]);

  const closePreview = () => {
    setSelected(null);
    setEditing(false);
    setRejecting(false);
    setRejectNote("");
    setRejectReasons([]);
    setConfirmApprove(false);
    setActionError(null);
  };

  const openDraft = async (draft) => {
    setSelected(draft);
    setEditing(false);
    setRejecting(false);
    setConfirmApprove(false);
    setActionError(null);
    // Load the latest copy in the background
    try {
      const res = await apiFetch(`${API_BASE}/manager/profile-drafts/${draft.id}`);
      if (res.ok) {
        const body = await res.json();
        if (body?.draft) {
          setSelected((cur) => (cur && cur.id === draft.id ? body.draft : cur));
        }
      }
    } catch {
      // keep the list copy
    }
  };

  const startEdit = () => {
    const data = selected?.data || {};
    setEditData({
      ...data,
      interests: asArray(data.interests).join(", "),
      relationship_goals: asArray(data.relationship_goals),
      photos: asArray(data.photos),
    });
    setEditPrivate(asArray(selected?.private_photos));
    setConfirmApprove(false);
    setActionError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setActionError(null);
  };

  const requestClose = () => {
    if (busy) return;
    if (editing && !window.confirm("Discard your changes to this profile?")) return;
    closePreview();
  };

  const setEditField = (key, value) =>
    setEditData((prev) => ({ ...prev, [key]: value }));

  const makeMain = (url) => {
    setEditData((prev) => {
      const gallery = asArray(prev.photos);
      const idx = gallery.indexOf(url);
      const next = gallery.filter((p) => p !== url);
      // The old main photo takes the chosen photo's place in the gallery
      if (prev.image_url && !next.includes(prev.image_url)) {
        next.splice(idx < 0 ? next.length : idx, 0, prev.image_url);
      }
      return { ...prev, image_url: url, photos: next };
    });
  };

  const buildEditedData = () => {
    const out = { ...editData };
    NUMBER_KEYS.forEach((key) => {
      const v = out[key];
      if (v === "" || v === null || v === undefined) out[key] = null;
      else if (Number.isFinite(Number(v))) out[key] = Number(v);
    });
    out.interests = String(editData.interests || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    ["display_name", "name", "state", "city", "body_type", "hair_color", "eye_color",
      "marital_status", "relationship", "transportation", "bio", "about"].forEach((key) => {
      if (typeof out[key] === "string") out[key] = out[key].trim();
    });
    return out;
  };

  const finishAction = async (message) => {
    closePreview();
    setNotice(message);
    setLoading(true);
    await fetchDrafts();
  };

  const approve = async (withEdits) => {
    if (!selected || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const body = withEdits
        ? { data: buildEditedData(), private_photos: editPrivate }
        : undefined;
      const res = await apiFetch(
        `${API_BASE}/manager/profile-drafts/${selected.id}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body || {}),
        },
      );
      if (!res.ok) {
        setConfirmApprove(false);
        setActionError(await readError(res, "Could not approve this profile."));
        return;
      }
      const name = (withEdits ? editData.display_name : selected.data?.display_name) ||
        selected.display_name || "Profile";
      await finishAction(`${name} was approved and is now live on the site.`);
    } catch (err) {
      console.error("Error approving profile:", err);
      setActionError({ message: "Network error. Please try again.", errors: [] });
    } finally {
      setBusy(false);
    }
  };

  const reject = async (e) => {
    e?.preventDefault();
    if (!selected || busy) return;
    const note = rejectNote.trim();
    setBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch(
        `${API_BASE}/manager/profile-drafts/${selected.id}/reject`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note, reasons: rejectReasons }),
        },
      );
      if (!res.ok) {
        setActionError(await readError(res, "Could not send this profile back."));
        return;
      }
      const name = selected.data?.display_name || selected.display_name || "Profile";
      await finishAction(
        note || rejectReasons.length
          ? `${name} was sent back to the creator with your note.`
          : `${name} was sent back to the creator.`,
      );
    } catch (err) {
      console.error("Error rejecting profile:", err);
      setActionError({ message: "Network error. Please try again.", errors: [] });
    } finally {
      setBusy(false);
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
              description="Only supervisors can review new profiles."
            />
          </div>
        </div>
      </Layout>
    );
  }

  const data = selected?.data || {};
  const viewData = editing ? editData : data;
  const mainPhoto = viewData.image_url;
  const gallery = asArray(viewData.photos);
  const privatePhotos = editing ? editPrivate : asArray(selected?.private_photos);
  const isPending = selected?.status === "pending";
  const selectedName = data.display_name || selected?.display_name || "Profile";

  let footer = null;
  if (selected && isPending && editing) {
    footer = (
      <>
        <button type="button" onClick={cancelEdit} disabled={busy} className="btn btn-secondary">
          Cancel edit
        </button>
        <button
          type="button"
          onClick={() => approve(true)}
          disabled={busy}
          className="btn btn-success"
        >
          <Icon name="check" className="h-4 w-4" />
          {busy ? "Saving..." : "Save and approve"}
        </button>
      </>
    );
  } else if (selected && isPending && confirmApprove) {
    footer = (
      <>
        <p className="mr-auto text-sm text-gray-700">
          Approve this profile? It will go live on the site.
        </p>
        <button
          type="button"
          onClick={() => setConfirmApprove(false)}
          disabled={busy}
          className="btn btn-secondary"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => approve(false)}
          disabled={busy}
          className="btn btn-success"
        >
          <Icon name="check" className="h-4 w-4" />
          {busy ? "Approving..." : "Yes, approve"}
        </button>
      </>
    );
  } else if (selected && isPending) {
    footer = (
      <>
        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setRejecting(true);
          }}
          disabled={busy}
          className="btn btn-danger-soft sm:mr-auto"
        >
          <Icon name="x" className="h-4 w-4" />
          Reject
        </button>
        <button type="button" onClick={startEdit} disabled={busy} className="btn btn-secondary">
          <Icon name="edit" className="h-4 w-4" />
          Edit
        </button>
        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setConfirmApprove(true);
          }}
          disabled={busy}
          className="btn btn-success"
        >
          <Icon name="check" className="h-4 w-4" />
          Approve
        </button>
      </>
    );
  } else if (selected) {
    footer = (
      <button type="button" onClick={closePreview} className="btn btn-secondary">
        Close
      </button>
    );
  }

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Profiles"
          title="Profile review"
          subtitle="Check new profiles from profile creators. Approve them to put them live, or send them back with a note."
          actions={
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchDrafts();
              }}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        {/* Tabs */}
        <div className="filter-bar">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  if (t.value !== tab) setLoading(true);
                  setTab(t.value);
                  setNotice("");
                }}
                className={`btn btn-sm ${tab === t.value ? "btn-primary" : "btn-secondary"}`}
              >
                {t.label}
                {t.value === "pending" && pendingCount > 0 && (
                  <span
                    className={`ml-1 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                      tab === t.value ? "bg-white/20 text-white" : "bg-gold-100 text-gold-700"
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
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

        <ApiError error={listError} />

        {loading ? (
          <div className="card">
            <LoadingBlock label="Loading profiles..." />
          </div>
        ) : drafts.length === 0 ? (
          <div className="card">
            <EmptyState
              icon="userCheck"
              title={
                tab === "pending"
                  ? "Nothing to review"
                  : tab === "rejected"
                    ? "No profiles waiting for changes"
                    : "No approved profiles yet"
              }
              description={
                tab === "pending"
                  ? "New profiles from creators will appear here."
                  : tab === "rejected"
                    ? "Profiles you send back appear here until the creator resubmits them."
                    : "Profiles you approve appear here."
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {drafts.map((draft) => (
              <DraftCard key={draft.id} draft={draft} onOpen={openDraft} />
            ))}
          </div>
        )}
      </div>

      {/* Reject modal (replaces the preview while open) */}
      {selected && rejecting && (
        <Modal
          title="Send back for changes"
          subtitle={`${selectedName} goes back to ${selected.creator?.username || "the creator"} to edit and resubmit.`}
          onClose={() => {
            if (busy) return;
            setRejecting(false);
            setActionError(null);
          }}
          footer={
            <>
              <button
                type="button"
                onClick={() => {
                  setRejecting(false);
                  setActionError(null);
                }}
                disabled={busy}
                className="btn btn-secondary"
              >
                Back
              </button>
              <button
                type="submit"
                form="reject-form"
                disabled={busy}
                className="btn btn-danger"
              >
                {busy ? "Sending..." : "Reject and send back"}
              </button>
            </>
          }
        >
          <form id="reject-form" onSubmit={reject} className="space-y-3">
            <ApiError error={actionError} />
            <div>
              <p className="field-label">What needs changing? (optional)</p>
              <div className="flex flex-wrap gap-2">
                {REJECT_REASONS.map((r) => {
                  const on = rejectReasons.includes(r.key);
                  return (
                    <button
                      key={r.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setRejectReasons((prev) =>
                          on ? prev.filter((k) => k !== r.key) : [...prev, r.key],
                        )
                      }
                      className={`inline-flex items-center h-9 px-3.5 rounded-xl border text-sm transition ${
                        on
                          ? "border-[#8b4b6b]/40 bg-[#8b4b6b]/10 text-[#683039] font-medium"
                          : "border-gray-200 bg-white text-gray-700 hover:border-[#8b4b6b]/30"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label htmlFor="reject-note" className="field-label">
                Note for the creator (optional)
              </label>
              <textarea
                id="reject-note"
                rows={4}
                maxLength={1000}
                className="input"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Main photo is blurry, please upload a clearer one"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-1.5">
                The creator sees the ticked reasons and your note. You can also send it back
                without either.
              </p>
            </div>
          </form>
        </Modal>
      )}

      {/* Preview / edit modal */}
      {selected && !rejecting && (
        <Modal
          size="full"
          title={editing ? `Edit ${selectedName}` : selectedName}
          subtitle={[
            selected.data?.age ? `${selected.data.age}` : null,
            locationLine(selected.data || {}),
          ]
            .filter(Boolean)
            .join(" · ")}
          onClose={requestClose}
          footer={footer}
        >
          <div className="space-y-6">
            <ApiError error={actionError} />

            {/* Review info */}
            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-plum-50/60 p-4 sm:grid-cols-4">
              <div>
                <p className="detail-label">Creator</p>
                <p className="detail-value">
                  {selected.creator?.username || "Unknown"}
                  {selected.creator?.full_name && (
                    <span className="block text-xs font-normal text-gray-500">
                      {selected.creator.full_name}
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="detail-label">Revision</p>
                <p className="detail-value">{selected.revision ?? 1}</p>
              </div>
              <div>
                <p className="detail-label">Submitted</p>
                <p className="detail-value">{formatDateTime(selected.submitted_at) || "N/A"}</p>
              </div>
              <div>
                <p className="detail-label">Status</p>
                <p className="detail-value">
                  <span
                    className={`badge ${
                      selected.status === "approved"
                        ? "badge-green"
                        : selected.status === "rejected"
                          ? "badge-amber"
                          : "badge-blue"
                    }`}
                  >
                    {TABS.find((t) => t.value === selected.status)?.label || selected.status}
                  </span>
                </p>
              </div>
            </div>

            {selected.review_note && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-semibold text-amber-800">
                  {selected.status === "pending" ? "Previous review note" : "Review note"}
                  {selected.reviewed_at && (
                    <span className="font-normal"> · {formatDateTime(selected.reviewed_at)}</span>
                  )}
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-amber-900">
                  {selected.review_note}
                </p>
              </div>
            )}

            {selected.status === "approved" && selected.approved_profile_id && (
              <p className="text-xs text-gray-500">
                Live profile ID: <span className="font-mono">{selected.approved_profile_id}</span>
              </p>
            )}

            {/* Photos */}
            <div className="space-y-5">
              <PhotoSection title="Main photo">
                {mainPhoto ? (
                  <div className="max-w-xs">
                    <PhotoTile url={mainPhoto} label="Main photo" tone="gold" />
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No main photo.</p>
                )}
              </PhotoSection>

              <PhotoSection title="Gallery" count={`${gallery.length} photo${gallery.length === 1 ? "" : "s"}`}>
                {gallery.length === 0 ? (
                  <p className="text-sm text-gray-400">No gallery photos.</p>
                ) : (
                  <div className={PHOTO_GRID}>
                    {gallery.map((url) => (
                      <PhotoTile key={url} url={url}>
                        {editing && (
                          <>
                            <button
                              type="button"
                              onClick={() => makeMain(url)}
                              className="btn btn-sm btn-secondary"
                            >
                              Make main
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditField(
                                  "photos",
                                  asArray(editData.photos).filter((p) => p !== url),
                                )
                              }
                              className="btn btn-sm btn-danger-soft"
                            >
                              <Icon name="trash" className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </>
                        )}
                      </PhotoTile>
                    ))}
                  </div>
                )}
              </PhotoSection>

              <PhotoSection
                title="Private photos"
                count={`${privatePhotos.length} photo${privatePhotos.length === 1 ? "" : "s"}`}
                description="Not shown publicly. Members only see these when they unlock them."
              >
                {privatePhotos.length === 0 ? (
                  <p className="text-sm text-gray-400">No private photos.</p>
                ) : (
                  <div className={PHOTO_GRID}>
                    {privatePhotos.map((url) => (
                      <PhotoTile key={url} url={url} label="Private" tone="red">
                        {editing && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditPrivate((prev) => prev.filter((p) => p !== url))
                            }
                            className="btn btn-sm btn-danger-soft"
                          >
                            <Icon name="trash" className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </PhotoTile>
                    ))}
                  </div>
                )}
              </PhotoSection>
            </div>

            {/* Fields */}
            <div className="space-y-5">
              {FIELD_GROUPS.map((group) => (
                <section key={group.title} className="rounded-2xl border border-plum-100 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-plum-700">{group.title}</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.fields.map((field) => (
                      <div
                        key={field.key}
                        className={field.wide ? "sm:col-span-2 lg:col-span-3" : ""}
                      >
                        {editing ? (
                          <>
                            {field.type === "goals" ? (
                              <p className="field-label">{field.label}</p>
                            ) : (
                              <label htmlFor={`edit-${field.key}`} className="field-label">
                                {field.label}
                              </label>
                            )}
                            <EditInput
                              field={field}
                              value={editData[field.key]}
                              onChange={(v) => setEditField(field.key, v)}
                            />
                          </>
                        ) : (
                          <>
                            <p className="detail-label">{field.viewLabel || field.label}</p>
                            <div className="detail-value">
                              <FieldValue field={field} value={data[field.key]} />
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
