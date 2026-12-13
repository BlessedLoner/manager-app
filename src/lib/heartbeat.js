// Staff heartbeat: tells operator-api this manager is online.
// POST /manager/heartbeat every 30s while signed in. Keeps going while the
// tab is hidden for up to 10 minutes after it was last visible, then pauses
// until the tab is visible again (and pings right away then).
// Errors are ignored: a failing heartbeat never shows anything or signs out
// (apiFetch only signs out on 401 / missing session, and we skip the call
// when there is no session).
import { useEffect } from "react";
import { apiFetch, API_BASE, getAccessToken } from "./api";

const INTERVAL_MS = 30 * 1000;
const HIDDEN_GRACE_MS = 10 * 60 * 1000;

let inFlight = false;

async function sendHeartbeat() {
  if (inFlight) return;
  inFlight = true;
  try {
    // No session: skip instead of letting apiFetch sign the user out
    if (!(await getAccessToken())) return;
    await apiFetch(`${API_BASE}/manager/heartbeat`, { method: "POST" });
  } catch {
    // ignore: heartbeat is best effort
  } finally {
    inFlight = false;
  }
}

export function useStaffHeartbeat(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;

    let lastVisibleAt = Date.now();
    const isVisible = () => document.visibilityState !== "hidden";

    const tick = () => {
      if (isVisible()) {
        lastVisibleAt = Date.now();
      } else if (Date.now() - lastVisibleAt > HIDDEN_GRACE_MS) {
        return; // paused until the tab is visible again
      }
      sendHeartbeat();
    };

    const onVisibility = () => {
      if (isVisible()) {
        lastVisibleAt = Date.now();
        sendHeartbeat();
      } else {
        lastVisibleAt = Date.now();
      }
    };

    sendHeartbeat();
    const timer = setInterval(tick, INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);
}
