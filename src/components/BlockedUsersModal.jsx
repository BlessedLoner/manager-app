// src/components/BlockedUsersModal.jsx
import { useState, useEffect } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import { Avatar, EmptyState, Icon, LoadingBlock } from "./ui";

export default function BlockedUsersModal({ isOpen, onClose, onUnblock }) {
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unblockingId, setUnblockingId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchBlockedUsers();
    }
  }, [isOpen]);

  const fetchBlockedUsers = async () => {
    setLoading(true);
    try {
      // Fetch blocked profiles with user and fictional profile details
      const res = await apiFetch(`${API_BASE}/manager/blocked-users`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load blocks");
      setBlockedUsers(data || []);
    } catch (err) {
      console.error("Error fetching blocked users:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (blockId, fictionalName) => {
    if (!confirm(`Are you sure you want to unblock ${fictionalName}?`)) return;

    setUnblockingId(blockId);
    try {
      const res = await apiFetch(`${API_BASE}/manager/blocked-users/${blockId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Unblock failed");

      // Refresh the list
      await fetchBlockedUsers();

      // Call parent callback if provided
      if (onUnblock) onUnblock();
    } catch (err) {
      console.error("Error unblocking:", err);
      alert("Failed to unblock user");
    } finally {
      setUnblockingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel max-w-4xl" role="dialog" aria-modal="true">
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Blocked Users
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Members who have blocked a profile
              {!loading && blockedUsers.length > 0 && (
                <span className="badge badge-plum ml-2">
                  {blockedUsers.length.toLocaleString()}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon -mr-2"
            aria-label="Close"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="modal-body">
          {loading ? (
            <LoadingBlock />
          ) : blockedUsers.length === 0 ? (
            <EmptyState
              icon="ban"
              title="No blocked users found"
              description="Members will appear here when they block a profile."
            />
          ) : (
            <div className="space-y-3">
              {blockedUsers.map((block) => (
                <div
                  key={block.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-plum-100 p-4 transition hover:bg-plum-50/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar
                      name={block.user_profiles?.display_name}
                      size="h-10 w-10"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">
                        {block.user_profiles?.display_name || "Unknown User"}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        {block.user_profiles?.email || "No email"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                        <span className="text-xs font-medium text-gray-500">
                          Blocked:
                        </span>
                        <Avatar
                          name={block.fictional_profiles?.display_name}
                          src={block.fictional_profiles?.image_url}
                          size="h-6 w-6"
                        />
                        <span className="font-medium text-gray-800">
                          {block.fictional_profiles?.display_name || "Unknown"}
                        </span>
                        <span className="badge badge-gray">
                          {block.fictional_profiles?.country || "N/A"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-400">
                        Blocked on {formatDate(block.blocked_at)}
                      </p>
                    </div>
                  </div>

                  {/* Unblock Button */}
                  <button
                    onClick={() =>
                      handleUnblock(
                        block.id,
                        block.fictional_profiles?.display_name,
                      )
                    }
                    disabled={unblockingId === block.id}
                    className="btn btn-sm btn-success-soft"
                  >
                    {unblockingId === block.id ? (
                      <>
                        <span className="spinner h-3 w-3" />
                        Unblocking...
                      </>
                    ) : (
                      <>
                        <Icon name="unlock" className="h-3.5 w-3.5" />
                        Unblock
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
