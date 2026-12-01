// src/pages/BlockedProfiles.jsx
import { useState, useEffect } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import Layout from "../components/Layout/Layout";
import CountryFilter from "../components/Filters/CountryFilter";
import {
  Avatar,
  ErrorBanner,
  Field,
  Icon,
  Modal,
  PageHeader,
  Pagination,
  StatCard,
  TableStateRow,
} from "../components/ui";

const COUNTRIES = [
  { code: "all", name: "All Countries" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "ZA", name: "South Africa" },
];

export default function BlockedProfiles() {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [currentManager, setCurrentManager] = useState(null);
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [unblocking, setUnblocking] = useState(false);
  const limit = 20;

  // Get current logged-in manager
  useEffect(() => {
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setCurrentManager(manager);
  }, []);

  useEffect(() => {
    fetchBlocks();
  }, [selectedCountry, currentPage]);

  const fetchBlocks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        country: selectedCountry,
        page: currentPage,
        limit,
      });

      // Was a hard-coded http:// URL: the browser blocks that from the
      // https site (mixed content), so the list always came back empty.
      const res = await apiFetch(
        `${API_BASE}/manager/blocked-profiles?${params.toString()}`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-Manager-Id": currentManager?.id,
          },
        },
      );
      const data = await res.json();

      if (res.ok) {
        setBlocks(data.blocks || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } else {
        setError(data.error || "Failed to load blocked profiles");
      }
    } catch (err) {
      console.error("Error fetching blocked profiles:", err);
      setError(err.message || "Failed to load blocked profiles");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (block) => {
    setSelectedBlock(block);
    setShowDetailsModal(true);
  };

  const handleUnblock = async () => {
    if (!selectedBlock) return;

    if (
      !confirm(
        `Are you sure you want to unblock ${selectedBlock.fictional_profiles?.display_name}?`,
      )
    )
      return;

    setUnblocking(true);
    try {
      const res = await apiFetch(
        `${API_BASE}/manager/blocked-users/${selectedBlock.id}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Unblock failed");

      alert("Profile unblocked successfully!");
      setShowDetailsModal(false);
      setSelectedBlock(null);
      fetchBlocks(); // Refresh the list
    } catch (err) {
      console.error("Error unblocking:", err);
      alert("Failed to unblock profile");
    } finally {
      setUnblocking(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Safety"
          title="Blocked Profiles"
          subtitle="Members who blocked a profile, newest first."
          actions={
            <button
              onClick={fetchBlocks}
              disabled={loading}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon
                name="refresh"
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={
              selectedCountry === "all"
                ? "Total blocks"
                : `Blocks · ${selectedCountry}`
            }
            value={Number(total).toLocaleString()}
            icon="ban"
            tone="red"
            loading={loading}
          />
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <CountryFilter
            countries={COUNTRIES}
            value={selectedCountry}
            onChange={(code) => {
              setSelectedCountry(code);
              setCurrentPage(1);
            }}
          />
          <p className="text-xs text-gray-500">
            Filters by the blocked profile&apos;s country.
          </p>
        </div>

        <ErrorBanner>{error}</ErrorBanner>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <h2 className="card-title">Blocks</h2>
            <span className="badge badge-plum">
              {Number(total).toLocaleString()} total
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Blocked Profile</th>
                  <th>Country</th>
                  <th>Blocked At</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading || blocks.length === 0 ? (
                  <TableStateRow
                    colSpan={5}
                    loading={loading}
                    empty={!loading && blocks.length === 0}
                    icon="ban"
                    title={error ? "Could not load blocks" : "No blocked profiles found"}
                    description={
                      error
                        ? "Check the message above and try Refresh."
                        : "Blocks will appear here when members block a profile."
                    }
                  />
                ) : (
                  blocks.map((block) => (
                    <tr key={block.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={block.user_profiles?.display_name}
                            size="h-8 w-8"
                          />
                          <div className="min-w-0">
                            <p className="font-medium whitespace-nowrap text-gray-900">
                              {block.user_profiles?.display_name ||
                                "Unknown User"}
                            </p>
                            <p className="max-w-[220px] truncate text-xs text-gray-500">
                              {block.user_profiles?.email || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={block.fictional_profiles?.display_name}
                            src={block.fictional_profiles?.image_url}
                            size="h-8 w-8"
                          />
                          <p className="font-medium whitespace-nowrap text-gray-900">
                            {block.fictional_profiles?.display_name ||
                              "Unknown Profile"}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gray">
                          {block.fictional_profiles?.country || "N/A"}
                        </span>
                      </td>
                      <td className="text-xs whitespace-nowrap text-gray-500">
                        {formatDate(block.blocked_at)}
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleViewDetails(block)}
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              total={total}
              pageSize={limit}
              itemLabel="blocks"
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      </div>

      {/* Block Details Modal */}
      {showDetailsModal && selectedBlock && (
        <Modal
          size="sm"
          title="Block Details"
          subtitle={formatDate(selectedBlock.blocked_at)}
          onClose={() => setShowDetailsModal(false)}
          footer={
            <>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
              <button
                onClick={handleUnblock}
                disabled={unblocking}
                className="btn btn-success"
              >
                <Icon name="unlock" className="h-4 w-4" />
                {unblocking ? "Unblocking..." : "Unblock Profile"}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="User">
              {selectedBlock.user_profiles?.display_name || "Unknown User"}
              <span className="block text-xs font-normal text-gray-500">
                {selectedBlock.user_profiles?.email || "No email"}
              </span>
            </Field>
            <Field label="Blocked Profile">
              {selectedBlock.fictional_profiles?.display_name ||
                "Unknown Profile"}
              <span className="block text-xs font-normal text-gray-500">
                Country: {selectedBlock.fictional_profiles?.country || "N/A"}
              </span>
            </Field>
            <Field label="Blocked At">
              {formatDate(selectedBlock.blocked_at)}
            </Field>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
