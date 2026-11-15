// src/pages/QueueDashboard.jsx
import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../lib/api";
import Layout from "../components/Layout/Layout";

const COUNTRY_COLORS = {
  US: "from-blue-500 to-blue-600",
  GB: "from-red-500 to-red-600",
  CA: "from-red-500 to-red-600",
  AU: "from-yellow-500 to-yellow-600",
  ZA: "from-green-500 to-green-600",
  Unknown: "from-gray-500 to-gray-600",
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
    setIsAdmin(managerData?.role === "admin");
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
        <div className="p-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <h2 className="text-2xl font-bold text-red-700 mb-2">
              Access Denied
            </h2>
            <p className="text-red-600">
              You need administrator privileges to access the Queue Dashboard.
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <div className="p-6 flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  const pending = stats.pendingConversations || 0;
  const threshold = stats.threshold || 15;

  return (
    <Layout>
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Queue Dashboard
            </h1>
            <p className="text-gray-500 mt-1">
              Real-time message queue monitoring
            </p>
          </div>
          <div className="text-sm text-gray-400">
            {lastUpdated && (
              <span>
                Last updated: {lastUpdated.toLocaleTimeString()}
                <span className="ml-2 text-green-500">● Live</span>
              </span>
            )}
          </div>
        </div>

        {/* Alert Banner */}
        {showAlert && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-semibold text-amber-800">
                  High Queue Volume: {pending} pending conversations
                </p>
                <p className="text-sm text-amber-700">
                  There are {pending} conversations waiting for operators.
                  Consider activating more operators.
                </p>
              </div>
            </div>
            <span className="text-sm text-amber-600 font-medium">
              Threshold: &gt; {threshold}
            </span>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
            <p className="font-medium">Error loading stats:</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Pending Conversations */}
          <div
            className={`bg-white rounded-xl shadow-sm p-6 border-l-4 ${pending > threshold ? "border-amber-500" : "border-blue-500"}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Conversations</p>
                <p
                  className={`text-3xl font-bold ${pending > threshold ? "text-amber-600" : "text-blue-600"}`}
                >
                  {pending}
                </p>
              </div>
              <div
                className={`p-3 rounded-full ${pending > threshold ? "bg-amber-100" : "bg-blue-100"}`}
              >
                <svg
                  className="w-6 h-6 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
            </div>
            {pending > threshold && (
              <p className="text-xs text-amber-600 mt-1">⚠️ Above threshold</p>
            )}
          </div>

          {/* Assigned Messages */}
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Assigned Conversations</p>
                <p className="text-3xl font-bold text-purple-600">
                  {stats.assignedMessages || 0}
                </p>
              </div>
              <div className="p-3 rounded-full bg-purple-100">
                <svg
                  className="w-6 h-6 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Active Operators */}
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Operators</p>
                <p className="text-3xl font-bold text-green-600">
                  {stats.activeOperators || 0}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  of {stats.totalOperators || 0} total
                </p>
              </div>
              <div className="p-3 rounded-full bg-green-100">
                <svg
                  className="w-6 h-6 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Efficiency Ratio */}
          <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-indigo-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Efficiency Ratio</p>
                <p className="text-3xl font-bold text-indigo-600">
                  {stats.totalOperators > 0
                    ? Math.round(
                        ((stats.activeOperators || 0) / stats.totalOperators) *
                          100,
                      )
                    : 0}
                  %
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Active vs Total Operators
                </p>
              </div>
              <div className="p-3 rounded-full bg-indigo-100">
                <svg
                  className="w-6 h-6 text-indigo-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Country Breakdown */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            🌍 Pending Messages by Country
          </h3>
          {stats.countries && stats.countries.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {stats.countries.map((country) => {
                const color =
                  COUNTRY_COLORS[country.code] || COUNTRY_COLORS.Unknown;
                const flag =
                  COUNTRY_FLAGS[country.code] || COUNTRY_FLAGS.Unknown;
                return (
                  <div
                    key={country.code}
                    className={`bg-gradient-to-br ${color} rounded-xl p-4 text-white shadow-md`}
                  >
                    <div className="text-2xl">{flag}</div>
                    <div className="text-sm font-medium mt-1">
                      {country.code}
                    </div>
                    <div className="text-2xl font-bold">{country.count}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">
              No pending messages
            </p>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📋 Recent Queue Activity
          </h3>
          {stats.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-gray-500">
                      User
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-gray-500">
                      Country
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-gray-500">
                      Status
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-gray-500">
                      Time
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-gray-500">
                      Assigned To
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentActivity.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 text-sm font-medium text-gray-900">
                        {item.user_name}
                      </td>
                      <td className="p-3 text-sm text-gray-600">
                        {COUNTRY_FLAGS[item.country] || "🌍"} {item.country}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.status === "assigned"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-gray-500">
                        {new Date(item.created_at).toLocaleTimeString()}
                      </td>
                      <td className="p-3 text-sm text-gray-500">
                        {item.assigned_operator_id
                          ? "✅ Assigned"
                          : "⏳ Waiting"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No recent activity</p>
          )}
        </div>
      </div>
    </Layout>
  );
}
