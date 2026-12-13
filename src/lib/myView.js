// What the signed-in manager is allowed to see (set by a supervisor).
// Fetched once per signed-in manager and kept in memory.
import { apiFetch, API_BASE } from "./api";

let cachedFor = null;
let cachedPromise = null;

const currentManagerId = () => {
  try {
    return JSON.parse(localStorage.getItem("manager") || "{}").id || null;
  } catch {
    return null;
  }
};

// Resolves to { role, limited, team_only, team_size, history_days, max_rows,
// can_see_managers } or null when it could not be loaded.
export function getMyView() {
  const id = currentManagerId();
  if (cachedPromise && cachedFor === id) return cachedPromise;
  cachedFor = id;
  cachedPromise = apiFetch(`${API_BASE}/manager/my-view`)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null)
    .then((data) => {
      // Do not keep failures; the next caller tries again
      if (!data) cachedPromise = null;
      return data;
    });
  return cachedPromise;
}

// Plain-language summary of the limits, or "" when nothing applies
export function describeLimits(view) {
  if (!view?.limited) return "";
  const parts = [];
  if (view.team_only) {
    const size = Number(view.team_size);
    parts.push(
      Number.isFinite(size) && view.team_size !== null && view.team_size !== undefined
        ? `Showing your team only (${size} operator${size === 1 ? "" : "s"})`
        : "Showing your team only",
    );
  }
  const days = Number(view.history_days);
  if (view.history_days && Number.isFinite(days)) {
    parts.push(`last ${days.toLocaleString()} day${days === 1 ? "" : "s"}`);
  }
  const rows = Number(view.max_rows);
  if (view.max_rows && Number.isFinite(rows)) {
    parts.push(`up to ${rows.toLocaleString()} rows`);
  }
  if (parts.length === 0) return "";
  if (!view.team_only) {
    parts[0] = `Showing ${parts[0].startsWith("last") ? "the " : ""}${parts[0]}`;
  }
  return parts.join(" · ");
}
