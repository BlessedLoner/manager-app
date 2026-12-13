// src/pages/Operators.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { isAdminLike } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import ViewLimitsBanner from "../components/ViewLimitsBanner";
import {
  Avatar,
  Icon,
  Modal,
  PageHeader,
  Pagination,
  TableStateRow,
} from "../components/ui";

export default function Operators() {
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingOperator, setEditingOperator] = useState(null);
  const [currentManager, setCurrentManager] = useState(null);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    full_name: "",
    password: "",
    operator_type: "regular",
    role: "operator",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState(""); // ✅ NEW: search state
  const [operatorTypeFilter, setOperatorTypeFilter] = useState("all");
  const limit = 20;

  // Get current logged-in manager
  useEffect(() => {
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setCurrentManager(manager);
  }, []);

  const userRole = currentManager?.role;

  // ✅ Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    fetchOperators();
  }, [currentPage, searchTerm, operatorTypeFilter]); // ✅ Add operatorTypeFilter here

  const fetchOperators = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: limit,
      });
      if (searchTerm) {
        params.append("search", searchTerm);
      }
      if (operatorTypeFilter && operatorTypeFilter !== "all") {
        params.append("operator_type", operatorTypeFilter);
      }

      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/operators?${params.toString()}`,
      );
      const data = await res.json();
      if (res.ok) {
        setOperators(data.operators || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error("Error fetching operators:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("📤 Submitting operator:", {
      ...formData,
      password: "***HIDDEN***",
    });

    if (!isAdminLike(userRole)) {
      alert("Only admins can create or edit operators");
      return;
    }

    try {
      const url = editingOperator
        ? `https://operator-api-production-de23.up.railway.app/manager/operators/${editingOperator.id}`
        : `https://operator-api-production-de23.up.railway.app/manager/operators`;

      const method = editingOperator ? "PUT" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-Manager-Id": currentManager?.id,
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingOperator(null);
        setFormData({
          username: "",
          email: "",
          full_name: "",
          password: "",
          operator_type: "regular",
          role: "operator",
        });
        fetchOperators();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to save operator");
      }
    } catch (err) {
      console.error("Error saving operator:", err);
      alert("Error saving operator");
    }
  };

  const handleToggleActive = async (id, currentStatus) => {
    if (!isAdminLike(userRole)) {
      alert("Only admins can activate or deactivate operators");
      return;
    }

    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/operators/${id}/toggle-active`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: !currentStatus }),
        },
      );

      if (res.ok) {
        fetchOperators();
      }
    } catch (err) {
      console.error("Error toggling status:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdminLike(userRole)) {
      alert("Only admins can delete operators");
      return;
    }

    if (!confirm("Are you sure you want to delete this operator?")) return;

    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/operators/${id}`,
        {
          method: "DELETE",
        },
      );

      if (res.ok) {
        fetchOperators();
      }
    } catch (err) {
      console.error("Error deleting operator:", err);
    }
  };

  // Check permissions
  const canEdit = isAdminLike(userRole);
  const canDelete = isAdminLike(userRole);
  const canBlock = isAdminLike(userRole);
  const canAdd = isAdminLike(userRole);

  const typeLabel = (type) =>
    type === "creator"
      ? "Creator"
      : type === "poke"
      ? "Poke"
      : type === "outreach"
        ? "Outreach"
        : type === "stopped"
          ? "Stopped"
          : "Regular";
  const typeBadge = (type) =>
    type === "creator"
      ? "badge-green"
      : type === "poke"
      ? "badge-gold"
      : type === "outreach"
        ? "badge-blue"
        : type === "stopped"
          ? "badge-amber"
          : "badge-plum";
  const colCount = canEdit ? 7 : 6;

  return (
    <Layout>
      <div className="page space-y-6">
        <ViewLimitsBanner />
        <PageHeader
          eyebrow="Team"
          title="Operators"
          subtitle={
            userRole
              ? `Manage operator accounts · Your role: ${userRole}`
              : "Manage operator accounts"
          }
          actions={
            canAdd && (
              <button
                onClick={() => {
                  setEditingOperator(null);
                  setFormData({
                    username: "",
                    email: "",
                    full_name: "",
                    password: "",
                    operator_type: "regular",
                    role: "operator",
                  });
                  setShowModal(true);
                }}
                className="btn btn-primary"
              >
                <Icon name="plus" className="h-4 w-4" />
                Add Operator
              </button>
            )
          }
        />

        {/* Search and Filter Bar */}
        <div className="filter-bar">
          <div className="relative min-w-[200px] flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search by username, email, or full name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-9"
            />
          </div>

          {/* Operator Type Filter Dropdown */}
          <select
            value={operatorTypeFilter}
            onChange={(e) => {
              setOperatorTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="select w-auto min-w-[170px]"
          >
            <option value="all">All Operators</option>
            <option value="regular">Regular Operators</option>
            <option value="poke">Poke Operators</option>
            <option value="outreach">Outreach Operators</option>
            <option value="stopped">Stopped Operators</option>
            <option value="creator">Profile Creators</option>
          </select>

          <button
            onClick={() => fetchOperators()}
            className="btn btn-secondary"
            title="Refresh"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Refresh
          </button>

          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="btn btn-ghost"
            >
              <Icon name="x" className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <div>
              <p className="card-title">
                {total.toLocaleString()} operator{total === 1 ? "" : "s"}
              </p>
              {(searchTerm || operatorTypeFilter !== "all") && (
                <p className="mt-0.5 text-xs text-gray-500">
                  {searchTerm && <>Results for "{searchTerm}"</>}
                  {searchTerm && operatorTypeFilter !== "all" && " · "}
                  {operatorTypeFilter !== "all" &&
                    `${typeLabel(operatorTypeFilter)} operators only`}
                </p>
              )}
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Operator</th>
                  <th>Email</th>
                  <th>Type</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  {canEdit && <th className="text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {loading || operators.length === 0 ? (
                  <TableStateRow
                    colSpan={colCount}
                    loading={loading}
                    empty={!loading}
                    icon="users"
                    title={
                      searchTerm
                        ? "No operators found matching your search"
                        : "No operators found"
                    }
                  />
                ) : (
                  operators.map((op) => (
                    <tr key={op.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={op.full_name || op.username} size="h-8 w-8" />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900">
                              {op.username}
                            </p>
                            <p className="text-xs text-gray-500">
                              {op.full_name || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="text-gray-600">{op.email || "-"}</td>
                      <td>
                        <span className={`badge ${typeBadge(op.operator_type)}`}>
                          {typeLabel(op.operator_type)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge capitalize ${
                            op.role === "admin"
                              ? "badge-plum"
                              : op.role === "manager"
                                ? "badge-gold"
                                : "badge-gray"
                          }`}
                        >
                          {op.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            op.is_blocked
                              ? "badge-red"
                              : op.is_active
                                ? "badge-green"
                                : "badge-gray"
                          }`}
                        >
                          {op.is_blocked
                            ? "Blocked"
                            : op.is_active
                              ? "Active"
                              : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-gray-500">
                        {new Date(op.created_at).toLocaleDateString()}
                      </td>
                      {canEdit && (
                        <td>
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingOperator(op);
                                setFormData({
                                  username: op.username,
                                  email: op.email,
                                  full_name: op.full_name || "",
                                  password: "",
                                  role: op.role,
                                });
                                setShowModal(true);
                              }}
                              className="btn btn-secondary btn-sm"
                            >
                              <Icon name="edit" className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            {canBlock && (
                              <button
                                onClick={() =>
                                  handleToggleActive(op.id, op.is_active)
                                }
                                className={`btn btn-sm ${
                                  op.is_active
                                    ? "btn-secondary"
                                    : "btn-success-soft"
                                }`}
                              >
                                <Icon
                                  name={op.is_active ? "lock" : "unlock"}
                                  className="h-3.5 w-3.5"
                                />
                                {op.is_active ? "Deactivate" : "Activate"}
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(op.id)}
                                className="btn btn-danger-soft btn-sm"
                              >
                                <Icon name="trash" className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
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
              onPageChange={setCurrentPage}
              total={total}
              pageSize={limit}
              itemLabel="operators"
            />
          )}
        </div>
      </div>

      {/* Add/Edit Modal - Only show if admin */}
      {showModal && canAdd && (
        <Modal
          onClose={() => setShowModal(false)}
          title={editingOperator ? "Edit Operator" : "Add Operator"}
          subtitle={
            editingOperator
              ? `Update ${editingOperator.username}'s account`
              : "Create a new operator account"
          }
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Username *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="field-label">Full Name</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="field-label">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                required
                className="input"
              />
            </div>
            <div>
              <label className="field-label">
                {editingOperator
                  ? "New Password (leave empty to keep)"
                  : "Password *"}
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                required={!editingOperator}
                className="input"
              />
            </div>
            {/* Operator Type - What queue they work from */}
            <div>
              <label className="field-label">Operator Type</label>
              <select
                value={formData.operator_type}
                onChange={(e) =>
                  setFormData({ ...formData, operator_type: e.target.value })
                }
                className="select"
              >
                <option value="regular">Regular (Reply to user messages)</option>
                <option value="poke">
                  Poke (Send first messages to new users)
                </option>
                <option value="stopped">
                  Stopped (Re-engage inactive users)
                </option>
                <option value="outreach">
                  Outreach (Initiate conversations with potential leads)
                </option>
                <option value="creator">
                  Profile creator (Creates profiles for supervisor review)
                </option>
              </select>
              <p className="mt-1 text-xs text-gray-400">
                Determines which message queue this operator works from
              </p>
            </div>

            {/* Permission Role - Hidden or fixed value */}
            <input type="hidden" name="role" value="operator" />
            <div className="-mx-5 -mb-4 flex justify-end gap-2 border-t border-plum-100 bg-plum-50/40 px-5 py-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingOperator ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </Layout>
  );
}
