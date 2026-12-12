// src/pages/QueueDashboard.jsx
import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../lib/api";
import { isAdminLike } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
  StatCard,
} from "../components/ui";

const COUNTRY_COLORS = {
  US: "bg-plum-500",
  GB: "bg-plum-700",
  CA: "bg-gold-400",
  AU: "bg-plum-400",
  ZA: "bg-gold-600",
  Unknown: "bg-gray-400",
};

const COUNTRY_FLAGS = {
  US: "🇺🇸",
  GB: "🇬🇧",
  CA: "🇨🇦",
  AU: "🇦🇺",
  ZA: "🇿🇦",
  Unknown: "🌍",
};

export default function QueueDashboard() {
  const [stats, setStats] = useState({
    pendingConversations: 0,
    assignedMessages: 0,
    activeOperators: 0,
    totalOperators: 0,
    countries: [],
    recentActivity: [],
    threshold: 15,
    updatedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [manager, setManager] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const intervalRef = useRef(null);

  // Get current manager and check role
  useEffect(() => {
    const managerData = JSON.parse(localStorage.getItem("manager") || "{}");
    setManager(managerData);
    setIsAdmin(isAdminLike(managerData?.role));
  }, []);

  // Fetch stats function
  const fetchStats = async () => {
    try {
      const res = await apiFetch(
        "https://operator-api-production-de23.up.railway.app/manager/queue-stats",
        {
          headers: {
            "Content-Type": "application/json",
            "X-Manager-Id": manager?.id,
          },
        },
      );

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();

      if (data.success) {
        setStats(data.stats);
        setLastUpdated(new Date());

        // Check if pending exceeds threshold
        const pending = data.stats.pendingConversations || 0;
        const threshold = data.stats.threshold || 15;
        setShowAlert(pending > threshold);
      } else {
        throw new Error(data.error || "Failed to fetch stats");
      }
    } catch (err) {
      console.error("Error fetching queue stats:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and auto-refresh
  useEffect(() => {
    if (!manager?.id || !isAdmin) {
      setLoading(false);
      return;
    }

    fetchStats();

    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(() => {
      fetchStats();
    }, 30000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [manager?.id, isAdmin]);

  // If not admin, show access denied
  if (!isAdmin && !loading) {
    return (
      <Layout>
        <div className="page">
          <div className="card">
            <EmptyState
              icon="lock"
              title="Access Denied"
              description="You need administrator privileges to access the Queue Dashboard."
            />
          </div>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <div className="page flex min-h-[60vh] items-center justify-center">
          <LoadingBlock label="Loading queue stats..." />
        </div>
      </Layout>
    );
  }

  const pending = stats.pendingConversations || 0;
  const threshold = stats.threshold || 15;

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Overview"
          title="Queue Dashboard"
          subtitle="Real-time message queue monitoring. Refreshes every 30 seconds."
          actions={
            lastUpdated && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white/80">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live · updated {lastUpdated.toLocaleTimeString()}
              </span>
            )
          }
        />

        {/* Alert Banner */}
        {showAlert && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <Icon name="alert" className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-amber-900">
                  High Queue Volume: {pending} pending conversations
                </p>
                <p className="text-sm text-amber-800">
                  There are {pending} conversations waiting for operators.
                  Consider activating more operators.
                </p>
              </div>
            </div>
            <span className="badge badge-amber">Threshold: &gt; {threshold}</span>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <ErrorBanner>
            <span className="font-semibold">Error loading stats:</span> {error}
          </ErrorBanner>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Pending conversations"
            value={pending.toLocaleString()}
            icon="inbox"
            tone={pending > threshold ? "amber" : "plum"}
            hint={pending > threshold ? "Above threshold" : `Threshold ${threshold}`}
          />
          <StatCard
            label="Assigned conversations"
            value={(stats.assignedMessages || 0).toLocaleString()}
            icon="send"
            tone="gold"
          />
          <StatCard
            label="Active operators"
            value={(stats.activeOperators || 0).toLocaleString()}
            icon="users"
            tone="green"
            hint={`of ${stats.totalOperators || 0} total`}
          />
          <StatCard
            label="Efficiency ratio"
            value={`${
              stats.totalOperators > 0
                ? Math.round(
                    ((stats.activeOperators || 0) / stats.totalOperators) * 100,
                  )
                : 0
            }%`}
            icon="percent"
            tone="blue"
            hint="Active vs total operators"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          {/* Country Breakdown */}
          <div className="card xl:col-span-2">
            <div className="card-header">
              <h3 className="card-title">Pending by country</h3>
              <Icon name="globe" className="h-4 w-4 text-plum-400" />
            </div>
            <div className="card-pad">
              {stats.countries && stats.countries.length > 0 ? (
                <ul className="space-y-3">
                  {[...stats.countries]
                    .sort((a, b) => b.count - a.count)
                    .map((country) => {
                      const color =
                        COUNTRY_COLORS[country.code] || COUNTRY_COLORS.Unknown;
                      const flag =
                        COUNTRY_FLAGS[country.code] || COUNTRY_FLAGS.Unknown;
                      const max = Math.max(
                        ...stats.countries.map((c) => c.count),
                        1,
                      );
                      return (
                        <li key={country.code}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 font-medium text-gray-700">
                              <span>{flag}</span>
                              {country.code}
                            </span>
                            <span className="font-semibold text-gray-900 tabular-nums">
                              {country.count.toLocaleString()}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-plum-50">
                            <div
                              className={`h-full rounded-full ${color}`}
                              style={{
                                width: `${Math.max(4, (country.count / max) * 100)}%`,
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                </ul>
              ) : (
                <EmptyState
                  icon="check"
                  title="No pending messages"
                  description="The queue is clear."
                />
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card overflow-hidden xl:col-span-3">
            <div className="card-header">
              <h3 className="card-title">Recent queue activity</h3>
              <Icon name="activity" className="h-4 w-4 text-plum-400" />
            </div>
            {stats.recentActivity && stats.recentActivity.length > 0 ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Country</th>
                      <th>Status</th>
                      <th>Time</th>
                      <th>Assigned To</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentActivity.map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium text-gray-900">
                          {item.user_name}
                        </td>
                        <td>
                          {COUNTRY_FLAGS[item.country] || "🌍"} {item.country}
                        </td>
                        <td>
                          <span
                            className={`badge capitalize ${
                              item.status === "assigned"
                                ? "badge-plum"
                                : "badge-amber"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="text-xs whitespace-nowrap text-gray-500">
                          {new Date(item.created_at).toLocaleTimeString()}
                        </td>
                        <td>
                          {item.assigned_operator_id ? (
                            <span className="badge badge-green">
                              <Icon name="check" className="h-3 w-3" />
                              Assigned
                            </span>
                          ) : (
                            <span className="badge badge-gray">
                              <Icon name="clock" className="h-3 w-3" />
                              Waiting
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="activity" title="No recent activity" />
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
