// src/pages/Dashboard.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import Layout from "../components/Layout/Layout";
import MessageChart from "../components/Charts/MessageChart";
import CountryFilter from "../components/Filters/CountryFilter";
import DateRangeFilter from "../components/Filters/DateRangeFilter";
import {
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
  StatCard,
} from "../components/ui";

const COUNTRIES = [
  { code: "all", name: "All Countries" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "ZA", name: "South Africa" },
];

const LEGEND = [
  { name: "Sent Messages", color: "#8b4b6b" },
  { name: "Responses", color: "#d4a574" },
  { name: "Reported", color: "#dc2626" },
];

export default function ManagerDashboard() {
  const [analytics, setAnalytics] = useState({
    totals: {
      sent: 0,
      reported: 0,
      responseRatio: 0,
      userMessages: 0,
      responses: 0,
    },
    chart: { labels: [], sent: [], responses: [], reported: [] },
  });
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [days, setDays] = useState(30);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, [selectedCountry, days]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/analytics?country=${selectedCountry}&days=${days}`,
      );
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const statsCards = [
    {
      title: "Total sent messages",
      value: analytics.totals.sent.toLocaleString(),
      icon: "chat",
      tone: "plum",
    },
    {
      title: "Reported",
      value: analytics.totals.reported.toLocaleString(),
      icon: "flag",
      tone: "red",
    },
    {
      title: "User messages",
      value: analytics.totals.userMessages.toLocaleString(),
      icon: "users",
      tone: "gold",
      hint: `${(analytics.totals.responses || 0).toLocaleString()} responses`,
    },
    {
      title: "Response ratio",
      value: `${analytics.totals.responseRatio}%`,
      icon: "percent",
      tone: "green",
      hint: "Responses per user message",
    },
  ];

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Overview"
          title="Dashboard"
          subtitle="Overview of platform messaging activity."
        >
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <CountryFilter
              countries={COUNTRIES}
              value={selectedCountry}
              onChange={setSelectedCountry}
            />
            <DateRangeFilter
              value={days}
              onChange={setDays}
              options={[
                { value: 7, label: "Last 7 days" },
                { value: 14, label: "Last 14 days" },
                { value: 30, label: "Last 30 days" },
                { value: 90, label: "Last 90 days" },
              ]}
            />
            <button
              onClick={fetchAnalytics}
              disabled={loading}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon
                name="refresh"
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </PageHeader>

        <ErrorBanner>{error}</ErrorBanner>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statsCards.map((stat) => (
            <StatCard
              key={stat.title}
              label={stat.title}
              value={stat.value}
              icon={stat.icon}
              tone={stat.tone}
              hint={stat.hint}
              loading={loading}
            />
          ))}
        </div>

        {/* Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Message activity</h2>
              <p className="text-xs text-gray-500">
                Daily totals for the last {days} days
              </p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {LEGEND.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs text-gray-600">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card-pad">
            {loading ? (
              <div className="flex h-80 items-center justify-center">
                <LoadingBlock label="Loading activity..." />
              </div>
            ) : error ? (
              <div className="flex h-80 items-center justify-center text-sm text-red-600">
                {error}
              </div>
            ) : (
              <MessageChart
                labels={analytics.chart.labels}
                sentData={analytics.chart.sent}
                responseData={analytics.chart.responses}
                reportedData={analytics.chart.reported}
              />
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
