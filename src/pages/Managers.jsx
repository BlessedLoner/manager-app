// src/pages/Managers.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { isAdminLike, roleBadge, isSupervisor, isOwner } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  Avatar,
  EmptyState,
  Icon,
  Modal,
  PageHeader,
  Pagination,
  TableStateRow,
} from "../components/ui";

export default function Managers() {
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingManager, setEditingManager] = useState(null);
  const [currentManager, setCurrentManager] = useState(null);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    full_name: "",
    password: "",
    role: "manager",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  // A supervisor can turn off this list for a manager (API answers 403)
  const [forbidden, setForbidden] = useState(false);
  const limit = 20;

  // Get current logged-in manager
  useEffect(() => {
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setCurrentManager(manager);
  }, []);

  const userRole = currentManager?.role;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    fetchManagers();
  }, [currentPage, searchTerm]); // ✅ Add searchTerm here

  const fetchManagers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: limit,
      });
      if (searchTerm) {
        params.append("search", searchTerm);
      }

      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/managers?${params.toString()}`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-Manager-Id": currentManager?.id,
          },
        },
      );
      if (res.status === 403) {
        setForbidden(true);
        setManagers([]);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setForbidden(false);
        setManagers(data.managers || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error("Error fetching managers:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Only admin can create/edit managers
    if (!isAdminLike(userRole)) {
      alert("Only admins can create or edit managers");
      return;
    }

    try {
      const url = editingManager
        ? `https://operator-api-production-de23.up.railway.app/manager/managers/${editingManager.id}`
        : `https://operator-api-production-de23.up.railway.app/manager/managers`;

      const method = editingManager ? "PUT" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingManager(null);
        setFormData({
          username: "",
          email: "",
          full_name: "",
          password: "",
          role: "manager",
        });
        fetchManagers();
      }
    } catch (err) {
      console.error("Error saving manager:", err);
    }
  };

  const handleToggleActive = async (id, currentStatus) => {
    // Only admin can activate/deactivate managers
    if (!isAdminLike(userRole)) {
      alert("Only admins can activate or deactivate managers");
      return;
    }

    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/managers/${id}/toggle-active`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: !currentStatus }),
        },
      );

      if (res.ok) {
        fetchManagers();
      }
    } catch (err) {
      console.error("Error toggling status:", err);
    }
  };

  const handleDelete = async (id) => {
    // Only admin can delete managers
    if (!isAdminLike(userRole)) {
      alert("Only admins can delete managers");
      return;
    }

    if (!confirm("Are you sure you want to delete this manager?")) return;

    try {
      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/managers/${id}`,
        {
          method: "DELETE",
        },
      );

      if (res.ok) {
        fetchManagers();
      }
    } catch (err) {
      console.error("Error deleting manager:", err);
    }
  };

  // Check permissions
  const canEdit = isAdminLike(userRole);
  const canDelete = isAdminLike(userRole);
  const canToggle = isAdminLike(userRole);
  const canAdd = isAdminLike(userRole);

  const colCount = canEdit ? 6 : 5;

  if (forbidden) {
    return (
      <Layout>
        <div className="page">
          <div className="card">
            <EmptyState
              icon="lock"
              title="Managers list not available"
              description="A supervisor has turned off the Managers list for your account."
            />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Team"
          title="Managers"
          subtitle={
            userRole
              ? `Manage manager accounts (portal access) · Your role: ${userRole}`
              : "Manage manager accounts (portal access)"
          }
          actions={
            canAdd && (
              <button
                onClick={() => {
                  setEditingManager(null);
                  setFormData({
                    username: "",
                    email: "",
                    full_name: "",
                    password: "",
                    role: "manager",
                  });
                  setShowModal(true);
                }}
                className="btn btn-primary"
              >
                <Icon name="plus" className="h-4 w-4" />
                Add Manager
              </button>
            )
          }
        />

        {/* Search Bar */}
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
          <button
            onClick={() => fetchManagers()}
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
                {total.toLocaleString()} manager{total === 1 ? "" : "s"}
              </p>
              {searchTerm && (
                <p className="mt-0.5 text-xs text-gray-500">
                  Results for "{searchTerm}"
                </p>
              )}
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Manager</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  {canEdit && <th className="text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {loading || managers.length === 0 ? (
                  <TableStateRow
                    colSpan={colCount}
                    loading={loading}
                    empty={!loading}
                    icon="briefcase"
                    title="No managers found"
                  />
                ) : (
                  managers.map((mgr) => (
                    <tr key={mgr.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={mgr.full_name || mgr.username}
                            size="h-8 w-8"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900">
                              {mgr.username}
                            </p>
                            <p className="text-xs text-gray-500">
                              {mgr.full_name || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="text-gray-600">{mgr.email}</td>
                      <td>
                        <span
                          className={`badge capitalize ${roleBadge(mgr.role)}`}
                        >
                          {mgr.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            mgr.is_active ? "badge-green" : "badge-gray"
                          }`}
                        >
                          {mgr.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-gray-500">
                        {new Date(mgr.created_at).toLocaleDateString()}
                      </td>
                      {canEdit && (
                        <td>
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingManager(mgr);
                                setFormData({
                                  username: mgr.username,
                                  email: mgr.email,
                                  full_name: mgr.full_name || "",
                                  password: "",
                                  role: mgr.role,
                                });
                                setShowModal(true);
                              }}
                              className="btn btn-secondary btn-sm"
                            >
                              <Icon name="edit" className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            {canToggle && (
                              <button
                                onClick={() =>
                                  handleToggleActive(mgr.id, mgr.is_active)
                                }
                                className={`btn btn-sm ${
                                  mgr.is_active
                                    ? "btn-secondary"
                                    : "btn-success-soft"
                                }`}
                              >
                                <Icon
                                  name={mgr.is_active ? "lock" : "unlock"}
                                  className="h-3.5 w-3.5"
                                />
                                {mgr.is_active ? "Deactivate" : "Activate"}
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(mgr.id)}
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
              itemLabel="managers"
            />
          )}
        </div>
      </div>

      {/* Add/Edit Modal - Only show if admin */}
      {showModal && canAdd && (
        <Modal
          onClose={() => setShowModal(false)}
          title={editingManager ? "Edit Manager" : "Add Manager"}
          subtitle={
            editingManager
              ? `Update ${editingManager.username}'s portal access`
              : "Give someone access to the manager portal"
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">
                  {editingManager
                    ? "New Password (leave empty to keep)"
                    : "Password *"}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required={!editingManager}
                  className="input"
                />
              </div>
              <div>
                <label className="field-label">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="select"
                >
                  <option value="viewer">Viewer</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                  {(isSupervisor(userRole) || formData.role === "supervisor") && (
                    <option value="supervisor">Supervisor</option>
                  )}
                  {(isOwner(userRole) || formData.role === "owner") && (
                    <option value="owner">Owner</option>
                  )}
                </select>
              </div>
            </div>
            <div className="-mx-5 -mb-4 flex justify-end gap-2 border-t border-plum-100 bg-plum-50/40 px-5 py-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingManager ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </Layout>
  );
}
