// src/pages/Reports.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import Layout from "../components/Layout/Layout";
import BlockedUsersModal from "../components/BlockedUsersModal";
import {
  Avatar,
  Field,
  Icon,
  Modal,
  PageHeader,
  Pagination,
  StatCard,
  TableStateRow,
} from "../components/ui";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [updating, setUpdating] = useState(false);
  const limit = 20;

  const [currentManager, setCurrentManager] = useState(null);

  useEffect(() => {
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setCurrentManager(manager);
  }, []);

  useEffect(() => {
    fetchReports();
  }, [statusFilter, currentPage]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/reports?status=${statusFilter}&page=${currentPage}&limit=${limit}`,
      );
      const data = await res.json();
      if (res.ok) {
        setReports(data.reports || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error("Error fetching reports:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    if (updating) return;

    setUpdating(true);
    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/reports/${id}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );

      if (res.ok) {
        // Refresh the list
        fetchReports();
        // Close modal if open
        setShowDetailsModal(false);
        setSelectedReport(null);
      } else {
        const error = await res.json();
        alert(error.error || "Failed to update report");
      }
    } catch (err) {
      console.error("Error updating report:", err);
      alert("Network error. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  const handleViewDetails = (report) => {
    setSelectedReport(report);
    setShowDetailsModal(true);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: "badge-amber",
      reviewed: "badge-green",
      dismissed: "badge-gray",
    };
    return styles[status] || "badge-gray";
  };

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Safety"
          title="Reports"
          subtitle="Review and resolve reports raised by members."
          actions={
            <button
              onClick={fetchReports}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={
              statusFilter === "all"
                ? "Total reports"
                : `${statusFilter.charAt(0).toUpperCase()}${statusFilter.slice(1)} reports`
            }
            value={Number(total).toLocaleString()}
            icon="flag"
            tone="plum"
            loading={loading}
          />
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
            <Icon name="filter" className="h-4 w-4 text-plum-400" />
            Status
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { value: "all", label: "All" },
              { value: "pending", label: "Pending" },
              { value: "reviewed", label: "Reviewed" },
              { value: "dismissed", label: "Dismissed" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className={`btn btn-sm ${
                  statusFilter === opt.value ? "btn-primary" : "btn-secondary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <h2 className="card-title">Report queue</h2>
            <span className="badge badge-plum">
              {Number(total).toLocaleString()} total
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reporter</th>
                  <th>Reported Profile</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading || reports.length === 0 ? (
                  <TableStateRow
                    colSpan={6}
                    loading={loading}
                    empty={!loading && reports.length === 0}
                    icon="flag"
                    title="No reports found"
                    description="Reports raised by members will appear here."
                  />
                ) : (
                  reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={report.reporter_profile?.display_name}
                            size="h-8 w-8"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900">
                              {report.reporter_profile?.display_name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {report.reporter_profile?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="font-medium text-gray-900">
                          {report.reported_fictional?.display_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {report.reported_fictional?.country}
                        </p>
                      </td>
                      <td className="max-w-xs">
                        <p className="truncate text-gray-600">{report.reason}</p>
                      </td>
                      <td>
                        <span
                          className={`badge capitalize ${getStatusBadge(report.status)}`}
                        >
                          {report.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-xs text-gray-500">
                        {formatDate(report.reported_at)}
                      </td>
                      <td>
                        <div className="flex justify-end gap-2">
                          {report.status === "pending" && (
                            <>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(report.id, "reviewed")
                                }
                                disabled={updating}
                                className="btn btn-sm btn-success-soft"
                              >
                                <Icon name="check" className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(report.id, "dismissed")
                                }
                                disabled={updating}
                                className="btn btn-sm btn-secondary"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleViewDetails(report)}
                            className="btn btn-sm btn-ghost"
                          >
                            <Icon name="eye" className="h-3.5 w-3.5" />
                            Details
                          </button>
                        </div>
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
              itemLabel="reports"
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      </div>

      {/* Report Details Modal */}
      {showDetailsModal && selectedReport && (
        <Modal
          title="Report Details"
          subtitle={formatDate(selectedReport.reported_at)}
          onClose={() => setShowDetailsModal(false)}
          footer={
            selectedReport.status === "pending" ? (
              <>
                <button
                  onClick={() =>
                    handleUpdateStatus(selectedReport.id, "dismissed")
                  }
                  disabled={updating}
                  className="btn btn-secondary"
                >
                  Dismiss Report
                </button>
                <button
                  onClick={() =>
                    handleUpdateStatus(selectedReport.id, "reviewed")
                  }
                  disabled={updating}
                  className="btn btn-success"
                >
                  <Icon name="check" className="h-4 w-4" />
                  Approve Report
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowDetailsModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
            )
          }
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Reporter">
                {selectedReport.reporter_profile?.display_name || "Unknown"}
                <span className="block text-xs font-normal text-gray-500">
                  {selectedReport.reporter_profile?.email}
                </span>
              </Field>
              <Field label="Reported Profile">
                {selectedReport.reported_fictional?.display_name || "Unknown"}
                <span className="block text-xs font-normal text-gray-500">
                  Country: {selectedReport.reported_fictional?.country || "N/A"}
                </span>
              </Field>
              <Field label="Status">
                <span
                  className={`badge capitalize ${getStatusBadge(selectedReport.status)}`}
                >
                  {selectedReport.status}
                </span>
              </Field>
              <Field label="Reported At">
                {formatDate(selectedReport.reported_at)}
              </Field>
            </div>
            <div>
              <p className="detail-label">Reason</p>
              <div className="mt-1 rounded-xl bg-plum-50/60 p-3">
                <p className="text-sm whitespace-pre-wrap text-gray-700">
                  {selectedReport.reason}
                </p>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
