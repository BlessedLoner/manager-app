// src/pages/Login.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { API_BASE } from "../lib/api";
import Icon from "../components/ui/Icon";

export default function ManagerLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // 1. Sign in with Supabase Auth directly (password never goes to our API)
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (authError || !authData?.session) {
        throw new Error("Invalid credentials");
      }

      // 2. Ask the API to confirm this user is an active manager
      const res = await fetch(`${API_BASE}/manager/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authData.session.access_token}`,
        },
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        await supabase.auth.signOut();
        throw new Error(data.error || "Login failed");
      }

      localStorage.setItem("manager", JSON.stringify(data));
      navigate("/manager/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at 85% 15%, rgba(247, 209, 170, 0.25), transparent 45%), linear-gradient(135deg, #20070d 0%, #4a1c25 55%, #683039 100%)",
      }}
    >
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <img
            src="/Logo.png"
            alt=""
            className="mx-auto mb-4 h-14 w-14 rounded-2xl object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <p className="text-xs font-semibold tracking-[0.2em] text-gold-200 uppercase">
            Team access
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-white sm:text-4xl">
            Manager Portal
          </h1>
          <p className="mt-2 text-white/65">Sign in to access the dashboard</p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-pop sm:p-8">
          {error && (
            <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="manager-email" className="field-label">
                Email Address
              </label>
              <input
                id="manager-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="input h-12 rounded-2xl px-4"
                placeholder="manager@example.com"
              />
            </div>

            <div>
              <label htmlFor="manager-password" className="field-label">
                Password
              </label>
              <input
                id="manager-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="input h-12 rounded-2xl px-4"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary h-12 w-full rounded-2xl text-base"
            >
              {loading ? (
                <>
                  <span className="spinner h-4 w-4 border-white/40 border-t-white" />
                  Signing in...
                </>
              ) : (
                <>
                  <Icon name="lock" className="h-4 w-4" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
