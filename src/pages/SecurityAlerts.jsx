// src/pages/SecurityAlerts.jsx
import { useState, useEffect } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import Layout from "../components/Layout/Layout";
import {
  Avatar,
  EmptyState,
  Icon,
  LoadingBlock,
  PageHeader,
  StatCard,
} from "../components/ui";

export default function SecurityAlerts() {
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [operatorViolations, setOperatorViolations] = useState([]);
  // Operators reporting a fellow operator's message
  const [operatorReports, setOperatorReports] = useState([]);
  const [operatorReportsTotal, setOperatorReportsTotal] = useState(null);
  const [operatorReportsError, setOperatorReportsError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("flagged");
  // Exact unreviewed/unresolved totals (the lists show the latest 50)
  const [totals, setTotals] = useState({ flagged: null, violations: null });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Flagged messages + operator violations (admin only, via the API)
      const res = await apiFetch(`${API_BASE}/manager/security-alerts`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load alerts");

      setFlaggedMessages(data.flagged || []);
      setOperatorViolations(data.violations || []);
      setTotals({
        flagged: data.flaggedTotal ?? null,
        violations: data.violationsTotal ?? null,
      });
    } catch (err) {
      console.error("Error fetching security data:", err);
    }

    // Loaded separately so the other tabs still work if this fails
    try {
      const res = await apiFetch(`${API_BASE}/manager/operator-reports`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load reports");
      setOperatorReports(data.reports || []);
      setOperatorReportsTotal(data.total ?? null);
      setOperatorReportsError(null);
    } catch (err) {
      console.error("Error fetching operator reports:", err);
      setOperatorReportsError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resolveOperatorReport = async (id) => {
    const res = await apiFetch(
      `${API_BASE}/manager/operator-reports/${id}/resolve`,
      { method: "POST" },
    );
    if (res.ok) fetchData();
  };

  const resolveViolation = async (id, type) => {
    const kind = type === "flagged" ? "flagged" : "violation";
    const res = await apiFetch(
      `${API_BASE}/manager/security-alerts/${kind}/${id}/review`,
      { method: "POST" },
    );

    if (res.ok) {
      fetchData();
    }
  };

  const flaggedCount = totals.flagged ?? flaggedMessages.length;
  const violationsCount = totals.violations ?? operatorViolations.length;
  const operatorReportsCount = operatorReportsTotal ?? operatorReports.length;

  const tabs = [
    {
      key: "flagged",
      label: "Flagged Messages",
      count: flaggedCount,
      icon: "alert",
    },
    {
      key: "violations",
      label: "Operator Violations",
      count: violationsCount,
      icon: "shield",
    },
    {
      key: "operatorReports",
      label: "Operator Reports",
      count: operatorReportsCount,
      icon: "flag",
    },
  ];

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Safety"
          title="Security Alerts"
          subtitle="Monitor flagged messages, operator violations and reports between operators."
          actions={
            <button
              onClick={fetchData}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Flagged messages (unreviewed)"
            value={Number(flaggedCount).toLocaleString()}
            icon="alert"
            tone="amber"
            loading={loading}
            hint={
              flaggedCount > flaggedMessages.length
                ? `Showing the latest ${flaggedMessages.length}`
                : undefined
            }
          />
          <StatCard
            label="Operator violations (unresolved)"
            value={Number(violationsCount).toLocaleString()}
            icon="shield"
            tone="red"
            loading={loading}
            hint={
              violationsCount > operatorViolations.length
                ? `Showing the latest ${operatorViolations.length}`
                : undefined
            }
          />
          <StatCard
            label="Operator reports (open)"
            value={Number(operatorReportsCount).toLocaleString()}
            icon="flag"
            tone="plum"
            loading={loading}
            hint={
              operatorReportsCount > operatorReports.length
                ? `Showing the latest ${operatorReports.length}`
                : undefined
            }
          />
        </div>

        {/* Tabs */}
        <div className="card overflow-hidden">
          <div className="flex gap-1 overflow-x-auto border-b border-plum-100/80 px-2 pt-2 sm:px-3">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab.key
                    ? "border-plum-500 text-plum-700"
                    : "border-transparent text-gray-500 hover:text-plum-600"
                }`}
              >
                <Icon name={tab.icon} className="h-4 w-4" />
                {tab.label}
                <span
                  className={`badge ${activeTab === tab.key ? "badge-plum" : "badge-gray"}`}
                >
                  {Number(tab.count).toLocaleString()}
                </span>
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="p-3 sm:p-4">
            {loading ? (
              <LoadingBlock />
            ) : activeTab === "flagged" ? (
              flaggedMessages.length === 0 ? (
                <EmptyState
                  icon="check"
                  title="No flagged messages"
                  description="Messages caught by the contact-info filter will appear here."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                  {flaggedMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="min-w-0 rounded-2xl border border-amber-200/70 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            name={msg.conversations?.user_profiles?.display_name}
                            size="h-9 w-9"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">
                              {msg.conversations?.user_profiles?.display_name}
                            </p>
                            <p className="truncate text-xs text-gray-500">
                              To:{" "}
                              {msg.conversations?.fictional_profiles?.display_name}
                            </p>
                          </div>
                        </div>
                        <span className="badge badge-amber">
                          {msg.detection_type === "operator_report"
                            ? "operator report"
                            : msg.detection_type}
                        </span>
                      </div>
                      <div className="mt-3 space-y-1.5 rounded-xl bg-gray-50 p-3 text-sm break-words">
                        <p className="text-gray-800">
                          <span className="font-semibold">
                            {msg.detection_type === "operator_report"
                              ? "Report:"
                              : "Original:"}
                          </span>{" "}
                          {msg.original_content}
                        </p>
                        <p className="text-gray-500">
                          <span className="font-semibold">
                            {msg.detection_type === "operator_report"
                              ? "From:"
                              : "Masked:"}
                          </span>{" "}
                          {msg.masked_content}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          <Icon name="clock" className="h-3.5 w-3.5" />
                          {new Date(msg.detected_at).toLocaleString()}
                        </span>
                        <button
                          onClick={() => resolveViolation(msg.id, "flagged")}
                          className="btn btn-sm btn-secondary"
                        >
                          <Icon name="check" className="h-3.5 w-3.5" />
                          Mark as Reviewed
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : activeTab === "operatorReports" ? (
              operatorReportsError ? (
                <EmptyState
                  icon="alert"
                  title="Couldn't load operator reports"
                  description={operatorReportsError}
                />
              ) : operatorReports.length === 0 ? (
                <EmptyState
                  icon="check"
                  title="No operator reports"
                  description="When an operator reports another operator's message, it appears here."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                  {operatorReports.map((report) => (
                    <div
                      key={report.id}
                      className="min-w-0 rounded-2xl border border-plum-100 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            name={report.reported?.username}
                            size="h-9 w-9"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs text-gray-500">
                              Reported operator
                            </p>
                            <p className="truncate font-semibold text-gray-900">
                              {report.reported?.username || "Unknown"}
                              {report.reported?.full_name
                                ? ` (${report.reported.full_name})`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span className="badge badge-plum">
                          by {report.reporter?.username || "operator"}
                        </span>
                      </div>
                      <div className="mt-3 space-y-1.5 rounded-xl bg-gray-50 p-3 text-sm break-words">
                        <p className="text-gray-800">
                          <span className="font-semibold">Message:</span>{" "}
                          {report.message_content || "(message deleted)"}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-semibold">Reason:</span>{" "}
                          {report.reason}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          <Icon name="clock" className="h-3.5 w-3.5" />
                          {new Date(report.created_at).toLocaleString()}
                        </span>
                        <button
                          onClick={() => resolveOperatorReport(report.id)}
                          className="btn btn-sm btn-secondary"
                        >
                          <Icon name="check" className="h-3.5 w-3.5" />
                          Resolve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : operatorViolations.length === 0 ? (
              <EmptyState
                icon="check"
                title="No operator violations"
                description="Blocked operator attempts will appear here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {operatorViolations.map((violation) => (
                  <div
                    key={violation.id}
                    className="min-w-0 rounded-2xl border border-red-200/70 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={violation.operator_accounts?.username}
                          size="h-9 w-9"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-red-700">
                            {violation.operator_accounts?.username}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {violation.operator_accounts?.full_name} (
                            {violation.operator_accounts?.email})
                          </p>
                        </div>
                      </div>
                      <span className="badge badge-red">
                        {violation.action_taken}
                      </span>
                    </div>
                    <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm break-words text-red-800">
                      <span className="font-semibold">Attempted:</span>{" "}
                      {violation.attempted_content}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                        <Icon name="clock" className="h-3.5 w-3.5" />
                        {new Date(violation.detected_at).toLocaleString()}
                      </span>
                      <button
                        onClick={() =>
                          resolveViolation(violation.id, "violation")
                        }
                        className="btn btn-sm btn-secondary"
                      >
                        <Icon name="check" className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
