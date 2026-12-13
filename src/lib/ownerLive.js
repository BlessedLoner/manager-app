// Live "who is online" figures for the owner pages.
// GET /manager/owner/live?today_start=<ISO> (owner only). today_start is the
// browser's local midnight, so "active today" means today in the owner's time.
// Polls every 15s, pauses while the tab is hidden, refreshes right away when
// it becomes visible again and never runs two requests at once.
import { useEffect, useRef, useState } from "react";
import { apiFetch, API_BASE } from "./api";

export const LIVE_POLL_MS = 15 * 1000;

const localMidnightISO = () => new Date(new Date().setHours(0, 0, 0, 0)).toISOString();

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

// Resolves to { data, error }
export async function loadOwnerLive() {
  try {
    const qs = new URLSearchParams({ today_start: localMidnightISO() });
    const res = await apiFetch(`${API_BASE}/manager/owner/live?${qs}`);
    if (!res.ok) {
      return { data: null, error: await readError(res, "Could not load live figures.") };
    }
    return { data: await res.json(), error: null };
  } catch {
    return { data: null, error: "Network error. Live figures will retry shortly." };
  }
}

// { data, error, loading, updatedAt } — data keeps the last good result
export function useOwnerLive(enabled = true) {
  const [state, setState] = useState({ data: null, error: "", updatedAt: null, done: false });
  const inFlight = useRef(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;

    const load = async () => {
      if (inFlight.current || document.visibilityState === "hidden") return;
      inFlight.current = true;
      try {
        const result = await loadOwnerLive();
        if (cancelled) return;
        setState((prev) => ({
          data: result.data || prev.data,
          error: result.error || "",
          updatedAt: result.data ? new Date() : prev.updatedAt,
          done: true,
        }));
      } finally {
        inFlight.current = false;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState !== "hidden") load();
    };

    load();
    const timer = setInterval(load, LIVE_POLL_MS);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return {
    data: state.data,
    error: state.error,
    loading: enabled && !state.done,
    updatedAt: state.updatedAt,
  };
}

// Sets of online operator / manager ids, for "Online now" badges
export function onlineIds(data) {
  const ids = (list) =>
    new Set((Array.isArray(list) ? list : [])
      .map((p) => p?.id)
      .filter((id) => id !== null && id !== undefined)
      .map(String));
  return { operators: ids(data?.operators?.online), managers: ids(data?.managers?.online) };
}

// "active now" / "1 min ago" / "3 min ago" against the response's generated_at
export function liveAgo(value, reference) {
  const then = Date.parse(value);
  if (Number.isNaN(then)) return "–";
  const ref = Date.parse(reference);
  const now = Number.isNaN(ref) ? Date.now() : ref;
  const mins = Math.floor(Math.max(0, now - then) / 60000);
  if (mins < 1) return "active now";
  return `${mins} min ago`;
}
