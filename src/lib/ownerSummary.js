// Shared data + helpers for the owner pages (OwnerOverview, OwnerStaff).
// GET /manager/owner/summary?from=YYYY-MM-DD&to=YYYY-MM-DD (owner only).
// Days are whole UTC days and "to" is inclusive.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiFetch, API_BASE } from "./api";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export const isDay = (value) =>
  DAY_RE.test(String(value || "")) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const todayUTC = () => new Date().toISOString().slice(0, 10);

export const addDays = (day, n) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

// Every day from..to (inclusive), capped so a bad range cannot hang the page
export function daysBetween(from, to, max = 1000) {
  if (!isDay(from) || !isDay(to) || from > to) return [];
  const out = [];
  for (let d = from; d <= to && out.length < max; d = addDays(d, 1)) out.push(d);
  return out;
}

export const PRESETS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "month", label: "This month" },
];

export function presetRange(key) {
  const today = todayUTC();
  switch (key) {
    case "today":
      return { from: today, to: today };
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "month":
      return { from: `${today.slice(0, 8)}01`, to: today };
    case "30d":
    default:
      return { from: addDays(today, -29), to: today };
  }
}

// Range kept in the URL: ?range=7d for presets, ?from=..&to=.. for custom.
// No query means the last 30 days.
export function useOwnerRange() {
  const [params, setParams] = useSearchParams();
  const qFrom = params.get("from");
  const qTo = params.get("to");
  const custom = isDay(qFrom) && isDay(qTo) && qFrom <= qTo;
  const preset = custom
    ? "custom"
    : PRESETS.some((p) => p.key === params.get("range"))
      ? params.get("range")
      : "30d";
  const { from, to } = custom ? { from: qFrom, to: qTo } : presetRange(preset);

  const setPreset = useCallback(
    (key) => setParams(key === "30d" ? {} : { range: key }, { replace: true }),
    [setParams],
  );
  const setCustom = useCallback(
    (nextFrom, nextTo) => setParams({ from: nextFrom, to: nextTo }, { replace: true }),
    [setParams],
  );

  return { from, to, preset, setPreset, setCustom, search: params.toString() };
}

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

// Resolves to { data, error }
export async function loadOwnerSummary(from, to) {
  try {
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    const query = qs.toString();
    const res = await apiFetch(
      `${API_BASE}/manager/owner/summary${query ? `?${query}` : ""}`,
    );
    if (!res.ok) {
      return { data: null, error: await readError(res, "Could not load the owner summary.") };
    }
    return { data: await res.json(), error: null };
  } catch (err) {
    console.error("Error loading owner summary:", err);
    return { data: null, error: "Network error. Please try again." };
  }
}

// Loads the summary for from..to. Keeps the last result on screen while a
// new range or a refresh is loading.
export function useOwnerSummary(from, to, enabled = true) {
  const [nonce, setNonce] = useState(0);
  const key = `${from}|${to}|${nonce}`;
  const [state, setState] = useState({ key: null, data: null, error: "" });

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    loadOwnerSummary(from, to).then((result) => {
      if (cancelled) return;
      setState((prev) => ({
        key,
        data: result.data || prev.data,
        error: result.error || "",
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [from, to, key, enabled]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data: state.data,
    error: state.error,
    loading: enabled && state.key !== key,
    refresh,
  };
}

// Read the signed-in manager's role once
export function readRole() {
  try {
    return JSON.parse(localStorage.getItem("manager") || "{}").role || null;
  } catch {
    return null;
  }
}

// ---- Formatting ----

export const num = (value) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? "–"
    : Number(value).toLocaleString();

// Currency from the revenue rows (default USD)
export const summaryCurrency = (data) =>
  data?.sales?.revenue?.find((r) => r?.currency)?.currency || "USD";

const moneyFormats = {};
export function money(subunit, currency = "USD") {
  if (subunit === null || subunit === undefined || Number.isNaN(Number(subunit))) return "–";
  const code = String(currency || "USD").toUpperCase();
  if (!moneyFormats[code]) {
    try {
      moneyFormats[code] = new Intl.NumberFormat(undefined, { style: "currency", currency: code });
    } catch {
      moneyFormats[code] = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
      });
    }
  }
  return moneyFormats[code].format(Number(subunit) / 100);
}

export const pct = (part, whole) =>
  whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : "–";

// "5 min ago" relative to a reference time (the summary's generated_at)
export function relativeTime(value, reference) {
  if (!value) return "Never";
  const then = Date.parse(value);
  if (Number.isNaN(then)) return "–";
  const now = Date.parse(reference);
  if (Number.isNaN(now)) return new Date(then).toLocaleString();
  const secs = Math.max(0, Math.round((now - then) / 1000));
  if (secs < 60) return "Just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 60) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(then).toLocaleDateString();
}

export const formatDay = (day, options = { month: "short", day: "numeric" }) =>
  isDay(day)
    ? new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { ...options, timeZone: "UTC" })
    : day || "";
