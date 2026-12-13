// src/pages/MessageAnalytics.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import Layout from "../components/Layout/Layout";
import ViewLimitsBanner from "../components/ViewLimitsBanner";
import CountryFilter from "../components/Filters/CountryFilter";
import DefaultAvatar from "../assets/default-avatar-male.svg";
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

const COUNTRIES = [
  { code: "all", name: "All Countries" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "ZA", name: "South Africa" },
];

const OPERATOR_TYPES = [
  { value: "all", label: "All Operators" },
  { value: "regular", label: "Regular Operators" },
  { value: "poke", label: "Poke Operators" },
  { value: "stopped", label: "Stopped Operators" },
  { value: "creator", label: "Profile Creators" },
];

const MESSAGE_TYPES = [
  { value: "all", label: "All Messages" },
  { value: "user", label: "User Messages" },
  { value: "operator", label: "Operator Replies" },
];

export default function MessageAnalytics() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [operatorTypeFilter, setOperatorTypeFilter] = useState("all");
  const [messageTypeFilter, setMessageTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [currentManager, setCurrentManager] = useState(null);
  const [stats, setStats] = useState({
    totalMessages: 0,
    userMessages: 0,
    operatorReplies: 0,
    processedToday: 0,
  });
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const limit = 20;

  // Get current logged-in manager
  useEffect(() => {
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setCurrentManager(manager);
  }, []);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCountry,
    startDate,
    endDate,
    searchTerm,
    operatorTypeFilter,
    messageTypeFilter,
  ]);

  useEffect(() => {
    fetchMessages();
  }, [
    selectedCountry,
    startDate,
    endDate,
    searchTerm,
    operatorTypeFilter,
    messageTypeFilter,
    currentPage,
  ]);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        country: selectedCountry,
        page: currentPage,
        limit,
      });
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (searchTerm) params.append("search", searchTerm);
      if (operatorTypeFilter && operatorTypeFilter !== "all") {
        params.append("operator_type", operatorTypeFilter);
      }
      if (messageTypeFilter && messageTypeFilter !== "all") {
        params.append("message_type", messageTypeFilter);
      }

      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/messages?${params.toString()}`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-Manager-Id": currentManager?.id,
          },
        },
      );
      const data = await res.json();

      if (res.ok) {
        setMessages(data.messages || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleViewDetails = (message) => {
    setSelectedMessage(message);
    setShowDetailsModal(true);
  };

  const getMessageTypeBadge = (senderType) => {
    if (senderType === "real_user") {
      return (
        <span className="badge badge-gold">
          User
        </span>
      );
    } else {
      return (
        <span className="badge badge-plum">
          Operator
        </span>
      );
    }
  };

  return (
    <Layout>
      <div className="page space-y-6">
        <ViewLimitsBanner />
        <PageHeader
          eyebrow="Overview"
          title="Message Analytics"
          subtitle="Track individual messages and operator replies."
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total messages"
            value={Number(stats.totalMessages || 0).toLocaleString()}
            icon="chat"
            tone="plum"
            loading={loading}
          />
          <StatCard
            label="User messages"
            value={Number(stats.userMessages || 0).toLocaleString()}
            icon="users"
            tone="gold"
            loading={loading}
          />
          <StatCard
            label="Operator replies"
            value={Number(stats.operatorReplies || 0).toLocaleString()}
            icon="send"
            tone="green"
            loading={loading}
          />
          <StatCard
            label="Processed today"
            value={Number(stats.processedToday || 0).toLocaleString()}
            icon="clock"
            tone="blue"
            loading={loading}
            hint="Operator replies sent today"
          />
        </div>

        {/* Filters */}
        <div className="filter-bar">
          {/* Country Filter */}
          <CountryFilter
            countries={COUNTRIES}
            value={selectedCountry}
            onChange={(value) => {
              console.log("Country changed to:", value);
              setSelectedCountry(value);
            }}
          />

          {/* Date range */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              aria-label="Start date"
              onChange={(e) => {
                console.log("Start date changed to:", e.target.value);
                setStartDate(e.target.value);
              }}
              className="input w-auto"
            />
            <span className="text-xs text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              aria-label="End date"
              onChange={(e) => {
                console.log("End date changed to:", e.target.value);
                setEndDate(e.target.value);
              }}
              className="input w-auto"
            />
          </div>

          {/* Operator Type Filter */}
          <select
            value={operatorTypeFilter}
            aria-label="Operator type"
            onChange={(e) => {
              console.log("Operator type changed to:", e.target.value);
              setOperatorTypeFilter(e.target.value);
            }}
            className="select w-auto min-w-[150px]"
          >
            {OPERATOR_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Message Type Filter */}
          <select
            value={messageTypeFilter}
            aria-label="Message type"
            onChange={(e) => {
              console.log("Message type changed to:", e.target.value);
              setMessageTypeFilter(e.target.value);
            }}
            className="select w-auto min-w-[150px]"
          >
            {MESSAGE_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                console.log("Search term changed to:", e.target.value);
                setSearchTerm(e.target.value);
              }}
              placeholder="Search by username or message..."
              className="input pl-9"
            />
          </div>

          {/* Search Button */}
          <button onClick={fetchMessages} className="btn btn-primary">
            <Icon name="search" className="h-4 w-4" />
            Search
          </button>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="min-w-0">
              <h2 className="card-title">Messages</h2>
              {searchTerm && (
                <p className="truncate text-xs text-gray-500">
                  Showing results for: "{searchTerm}"
                </p>
              )}
            </div>
            <span className="badge badge-plum">
              {Number(total).toLocaleString()} found
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Profile</th>
                  <th>Message</th>
                  <th>Operator</th>
                  <th>Processed (Today)</th>
                  <th>Type</th>
                  <th>Country</th>
                  <th>Time</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading || messages.length === 0 ? (
                  <TableStateRow
                    colSpan={9}
                    loading={loading}
                    empty={!loading && messages.length === 0}
                    icon="mail"
                    title="No messages found"
                    description="Try clearing a filter or widening the date range."
                  />
                ) : (
                  messages.map((msg) => (
                    <tr key={msg.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={msg.user?.display_name}
                            size="h-8 w-8"
                          />
                          <div className="min-w-0">
                            <p className="font-medium whitespace-nowrap text-gray-900">
                              {msg.user?.display_name || "Unknown User"}
                            </p>
                            <p className="max-w-[180px] truncate text-xs text-gray-500">
                              {msg.user?.email || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="font-medium whitespace-nowrap text-gray-900">
                          {msg.fictional?.display_name || "Unknown Profile"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {msg.fictional?.country || "N/A"}
                        </p>
                      </td>
                      <td className="min-w-[220px] max-w-xs">
                        <div className="max-h-20 overflow-y-auto text-sm break-words whitespace-pre-wrap text-gray-700">
                          {msg.image_url ? (
                            <div className="space-y-1">
                              <span className="badge badge-blue">
                                <Icon name="image" className="h-3 w-3" />
                                Photo
                              </span>
                              {msg.content && (
                                <p className="text-gray-700">{msg.content}</p>
                              )}
                            </div>
                          ) : msg.content ? (
                            <p className="text-gray-700">{msg.content}</p>
                          ) : (
                            <span className="text-xs text-gray-400">
                              No content
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {msg.operator ? (
                          <div>
                            <p className="font-medium whitespace-nowrap text-gray-900">
                              {msg.operator.username}
                            </p>
                            <p className="text-xs text-gray-500 capitalize">
                              {msg.operator.operator_type}
                            </p>
                            {!msg.is_direct_operator &&
                              msg.sender_type === "real_user" && (
                                <p className="text-[11px] whitespace-nowrap text-gold-700">
                                  handled this conversation
                                </p>
                              )}
                          </div>
                        ) : (
                          <span className="text-xs whitespace-nowrap text-gray-400">
                            Not assigned yet
                          </span>
                        )}
                      </td>
                      <td>
                        {msg.operator ? (
                          <span className="font-semibold text-emerald-600 tabular-nums">
                            {msg.processed_today || 0}
                          </span>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                      <td>{getMessageTypeBadge(msg.sender_type)}</td>
                      <td>
                        <span className="badge badge-gray">
                          {msg.user?.country || msg.fictional?.country || "N/A"}
                        </span>
                      </td>
                      <td className="text-xs whitespace-nowrap text-gray-500">
                        {formatDate(msg.created_at)}
                      </td>
                      <td className="text-right">
                        <button
                          onClick={() => handleViewDetails(msg)}
                          className="btn btn-sm btn-secondary"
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
              itemLabel="messages"
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      </div>

      {/* Message Details Modal */}
      {showDetailsModal && selectedMessage && (
        <Modal
          size="lg"
          title="Message Details"
          subtitle={formatDate(selectedMessage.created_at)}
          onClose={() => setShowDetailsModal(false)}
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="User">
                {selectedMessage.user?.display_name || "Unknown"}
                <span className="block text-xs font-normal text-gray-500">
                  {selectedMessage.user?.email}
                </span>
                <span className="block text-xs font-normal text-gray-500">
                  City: {selectedMessage.user?.city || "N/A"}
                </span>
              </Field>
              <Field label="Profile">
                {selectedMessage.fictional?.display_name || "Unknown"}
                <span className="block text-xs font-normal text-gray-500">
                  Country: {selectedMessage.fictional?.country || "N/A"}
                </span>
              </Field>
              <Field label="Operator">
                {selectedMessage.operator?.username || "Not assigned"}
                {selectedMessage.operator?.operator_type && (
                  <span className="block text-xs font-normal text-gray-500 capitalize">
                    Type: {selectedMessage.operator.operator_type}
                  </span>
                )}
              </Field>
              <Field label="Processed Today">
                <span className="text-emerald-600">
                  {selectedMessage.processed_today || 0}
                </span>
              </Field>
              <Field label="Message Type">
                {getMessageTypeBadge(selectedMessage.sender_type)}
              </Field>
              <Field label="Conversation ID">
                <span className="font-mono text-xs break-all">
                  {selectedMessage.conversation_id}
                </span>
              </Field>
            </div>
            <div>
              <p className="detail-label mb-1">Message Content</p>
              <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl bg-plum-50/60 p-4">
                {selectedMessage.image_url && (
                  <img
                    src={selectedMessage.image_url}
                    alt="Message"
                    className="max-h-60 max-w-full rounded-lg"
                  />
                )}
                {selectedMessage.image_url && !selectedMessage.content && (
                  <p className="text-sm text-gray-500">Sent a photo</p>
                )}
                {selectedMessage.content && (
                  <p className="text-sm whitespace-pre-wrap text-gray-800">
                    {selectedMessage.content}
                  </p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
