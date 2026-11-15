// Authenticated calls to operator-api.
// Managers sign in with Supabase Auth (see pages/Login.jsx). Every request
// sends the current Supabase access token (auto-refreshed by supabase-js);
// the server verifies it and checks the managers table for the role.
import { supabase } from "./supabaseClient";

export const API_BASE = "https://operator-api-production-de23.up.railway.app";

let loggingOut = false;

export async function logoutManager() {
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore
  }
  localStorage.removeItem("manager");
  if (!loggingOut && !window.location.pathname.startsWith("/manager/login")) {
    loggingOut = true;
    window.location.assign("/manager/login");
  }
}

export async function getAccessToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || null;
}

export async function apiFetch(url, options = {}) {
  const token = await getAccessToken();

  if (!token) {
    logoutManager();
    return new Response(JSON.stringify({ error: "Not authenticated" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(url, { ...options, headers });

  // Expired/revoked session or manager deactivated
  if (res.status === 401) logoutManager();

  return res;
}
