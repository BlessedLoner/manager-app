// src/pages/SecurityAlerts.jsx
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import Layout from "../components/Layout/Layout";

export default function SecurityAlerts() {
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [operatorViolations, setOperatorViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("flagged");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch flagged messages
      const { data: flagged } = await supabase
        .from("flagged_messages")
        .select(
          `
          *,
          conversations!inner (
            user_profiles!inner (
              display_name,
              email
            ),
            fictional_profiles!inner (
              display_name
            )
          )
        `,
        )
        .eq("reviewed", false)
        .order("detected_at", { ascending: false })
        .limit(50);

      setFlaggedMessages(flagged || []);

      // Fetch operator violations
      const { data: violations } = await supabase
        .from("operator_violations")
        .select(
          `
          *,
          operator_accounts!inner (
            username,
            full_name,
            email
          )
        `,
        )
        .eq("resolved", false)
        .order("detected_at", { ascending: false })
        .limit(50);

      setOperatorViolations(violations || []);
    } catch (err) {
      console.error("Error fetching security data:", err);
    } finally {
      setLoading(false);
    }
  };

  const resolveViolation = async (id, type) => {
    const table =
      type === "flagged" ? "flagged_messages" : "operator_violations";
    const { error } = await supabase
      .from(table)
      .update({
        reviewed: true,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (!error) {
      fetchData();
    }
  };

  return (
    <Layout>
      <div className="p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🔒 Security Alerts
        </h1>
        <p className="text-gray-500 mb-6">
          Monitor flagged messages and operator violations
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
            <p className="text-sm text-yellow-600">Flagged Messages</p>
            <p className="text-2xl font-bold text-yellow-700">
              {flaggedMessages.length}
            </p>
          </div>
          <div className="bg-red-50 rounded-xl p-4 border border-red-200">
            <p className="text-sm text-red-600">Operator Violations</p>
            <p className="text-2xl font-bold text-red-700">
              {operatorViolations.length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("flagged")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "flagged"
                ? "bg-yellow-500 text-white"
                : "bg-gray-200"
            }`}
          >
            Flagged Messages ({flaggedMessages.length})
          </button>
          <button
            onClick={() => setActiveTab("violations")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "violations"
                ? "bg-red-500 text-white"
                : "bg-gray-200"
            }`}
          >
            Violations ({operatorViolations.length})
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        ) : activeTab === "flagged" ? (
          <div className="space-y-4">
            {flaggedMessages.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No flagged messages
              </p>
            ) : (
              flaggedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white rounded-xl shadow p-4 border-l-4 border-yellow-400"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">
                        {msg.conversations?.user_profiles?.display_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        To:{" "}
                        {msg.conversations?.fictional_profiles?.display_name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(msg.detected_at).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                      {msg.detection_type}
                    </span>
                  </div>
                  <div className="mt-2 bg-gray-50 rounded p-2 text-sm">
                    <p className="text-gray-700">
                      <strong>Original:</strong> {msg.original_content}
                    </p>
                    <p className="text-gray-500">
                      <strong>Masked:</strong> {msg.masked_content}
                    </p>
                  </div>
                  <button
                    onClick={() => resolveViolation(msg.id, "flagged")}
                    className="mt-2 text-sm text-blue-500 hover:text-blue-600"
                  >
                    Mark as Reviewed
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {operatorViolations.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No operator violations
              </p>
            ) : (
              operatorViolations.map((violation) => (
                <div
                  key={violation.id}
                  className="bg-white rounded-xl shadow p-4 border-l-4 border-red-400"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-red-600">
                        {violation.operator_accounts?.username}
                      </p>
                      <p className="text-sm text-gray-500">
                        {violation.operator_accounts?.full_name} (
                        {violation.operator_accounts?.email})
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(violation.detected_at).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                      {violation.action_taken}
                    </span>
                  </div>
                  <div className="mt-2 bg-red-50 rounded p-2 text-sm">
                    <p className="text-red-700">
                      <strong>Attempted:</strong> {violation.attempted_content}
                    </p>
                  </div>
                  <button
                    onClick={() => resolveViolation(violation.id, "violation")}
                    className="mt-2 text-sm text-blue-500 hover:text-blue-600"
                  >
                    Resolve
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
