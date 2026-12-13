// src/pages/Conversations.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import Layout from "../components/Layout/Layout";
import ViewLimitsBanner from "../components/ViewLimitsBanner";
import CountryFilter from "../components/Filters/CountryFilter";
import DateRangeFilter from "../components/Filters/DateRangeFilter";
import DefaultAvatar from "../assets/default-avatar-male.svg";
import {
  PageHeader,
  StatCard,
  TableStateRow,
  Modal,
  Field,
  Avatar,
  EmptyState,
  Icon,
} from "../components/ui";

const COUNTRIES = [
  { code: "all", name: "All Countries" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "ZA", name: "South Africa" },
];

export default function Conversations() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [operatorTypeFilter, setOperatorTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedOperator, setSelectedOperator] = useState(null);
  const [operatorStats, setOperatorStats] = useState(null);
  const [showOperatorModal, setShowOperatorModal] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [operatorDateRange, setOperatorDateRange] = useState({
    startDate: "",
    endDate: "",
    preset: "all",
  });
  const [operatorMessages, setOperatorMessages] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const limit = 20;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCountry, startDate, endDate, searchTerm, operatorTypeFilter]);

  useEffect(() => {
    fetchConversations();
  }, [
    selectedCountry,
    startDate,
    endDate,
    searchTerm,
    operatorTypeFilter,
    currentPage,
  ]);

  const fetchConversations = async () => {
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

      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/conversations?${params.toString()}`,
      );
      const data = await res.json();

      console.log("📦 Conversations response:", data);

      if (res.ok) {
        setConversations(data.conversations || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } else {
        console.error("Error response:", data);
      }
    } catch (err) {
      console.error("Error fetching conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOperatorStats = async (operatorId, operatorName, dateRange) => {
    setLoadingStats(true);
    try {
      const params = new URLSearchParams({
        operator_id: operatorId,
      });
      if (dateRange.startDate) params.append("startDate", dateRange.startDate);
      if (dateRange.endDate) params.append("endDate", dateRange.endDate);

      const res = await apiFetch(
        `https://operator-api-production-de23.up.railway.app/manager/operator-stats?${params}`,
      );
      const data = await res.json();

      if (res.ok) {
        setOperatorStats(data.stats);
        setOperatorMessages(data.messages || []);
      }
    } catch (err) {
      console.error("Error fetching operator stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleViewOperator = async (operator) => {
    setSelectedOperator(operator);
    setOperatorDateRange({ startDate: "", endDate: "", preset: "all" });
    await fetchOperatorStats(operator.id, operator.username, {
      startDate: "",
      endDate: "",
    });
    setShowOperatorModal(true);
  };

  const handleDateRangeChange = (preset) => {
    const today = new Date();
    let startDate = "";
    let endDate = "";

    switch (preset) {
      case "today":
        startDate = today.toISOString().split("T")[0];
        endDate = startDate;
        break;
      case "yesterday":
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        startDate = yesterday.toISOString().split("T")[0];
        endDate = startDate;
        break;
      case "week":
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        startDate = weekAgo.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "month":
        const monthAgo = new Date(today);
        monthAgo.setMonth(today.getMonth() - 1);
        startDate = monthAgo.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      default:
        startDate = "";
        endDate = "";
    }

    const newRange = { startDate, endDate, preset };
    setOperatorDateRange(newRange);
    fetchOperatorStats(
      selectedOperator?.id,
      selectedOperator?.username,
      newRange,
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleViewDetails = (conversation) => {
    setSelectedConversation(conversation);
    setShowDetailsModal(true);
  };

  // ✅ Pagination helper functions
  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  };

  // ✅ Get page numbers to display (shows window of 5 pages)
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  const operatorTypeBadge = (type) => {
    const tone =
      type === "creator"
        ? "badge-green"
        : type === "poke"
        ? "badge-gold"
        : type === "stopped"
          ? "badge-amber"
          : type === "outreach"
            ? "badge-blue"
            : "badge-plum";
    return <span className={`badge ${tone} capitalize`}>{type || "regular"}</span>;
  };

  const yesNo = (value) =>
    value ? (
      <span className="badge badge-green">Yes</span>
    ) : (
      <span className="badge badge-gray">No</span>
    );

  const DATE_PRESETS = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "week", label: "Last 7 Days" },
    { value: "month", label: "Last 30 Days" },
    { value: "all", label: "All Time" },
  ];

  const renderProfileDetails = (profile, extra) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Display Name">{profile?.display_name || "N/A"}</Field>
      {extra}
      <Field label="Age">{profile?.age || "N/A"}</Field>
      <Field label="Gender">
        <span className="capitalize">{profile?.gender || "N/A"}</span>
      </Field>
      <Field label="Country">{profile?.country || "N/A"}</Field>
      <Field label="State">{profile?.state || "N/A"}</Field>
      <Field label="City">{profile?.city || "N/A"}</Field>
      <Field label="Height">
        {profile?.height ? `${profile.height} cm` : "N/A"}
      </Field>
      <Field label="Body Type">
        <span className="capitalize">{profile?.body_type || "N/A"}</span>
      </Field>
      <Field label="Hair Color">
        <span className="capitalize">{profile?.hair_color || "N/A"}</span>
      </Field>
      <Field label="Eye Color">
        <span className="capitalize">{profile?.eye_color || "N/A"}</span>
      </Field>
      <Field label="Relationship">
        <span className="capitalize">{profile?.relationship || "N/A"}</span>
      </Field>
      <Field label="Tattoo">{yesNo(profile?.tattoo)}</Field>
      <Field label="Piercing">{yesNo(profile?.piercing)}</Field>
      <Field label="Smoker">{yesNo(profile?.smoker)}</Field>
    </div>
  );

  const renderInterests = (interests, tone) => (
    <div className="mt-1 flex flex-wrap gap-1.5">
      {interests?.length > 0 ? (
        interests.slice(0, 10).map((interest, idx) => (
          <span key={idx} className={`badge ${tone}`}>
            {interest}
          </span>
        ))
      ) : (
        <span className="text-sm font-normal text-gray-400">
          No interests listed
        </span>
      )}
      {interests?.length > 10 && (
        <span className="text-xs font-normal text-gray-400">
          +{interests.length - 10} more
        </span>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="page space-y-6">
        <ViewLimitsBanner />
        <PageHeader
          eyebrow="Overview"
          title="Conversations"
          subtitle="Every conversation between members and profiles, with the operator who handled it."
          actions={
            <button
              type="button"
              onClick={fetchConversations}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        {/* Filters */}
        <div className="filter-bar">
          <CountryFilter
            countries={COUNTRIES}
            value={selectedCountry}
            onChange={setSelectedCountry}
          />
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="conv-start">
              Start Date
            </label>
            <input
              id="conv-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input w-auto"
              title="Start date"
            />
            <span className="text-xs text-gray-400">to</span>
            <label className="sr-only" htmlFor="conv-end">
              End Date
            </label>
            <input
              id="conv-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input w-auto"
              title="End date"
            />
          </div>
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
            <option value="stopped">Stopped Operators</option>
            <option value="creator">Profile Creators</option>
          </select>

          <div className="relative min-w-[200px] flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by username..."
              className="input pl-9"
            />
          </div>
          <button
            type="button"
            onClick={fetchConversations}
            className="btn btn-primary"
          >
            <Icon name="search" className="h-4 w-4" />
            Search
          </button>
        </div>

        {/* Summary */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <span className="badge badge-plum">
            {Number(total).toLocaleString()} conversations
          </span>
          {searchTerm && (
            <span className="badge badge-gray">
              Results for “{searchTerm}”
            </span>
          )}
          {operatorTypeFilter !== "all" && (
            <span className="badge badge-gold">
              {operatorTypeFilter === "regular"
                ? "Regular"
                : operatorTypeFilter === "poke"
                  ? "Poke"
                  : operatorTypeFilter === "creator"
                    ? "Profile Creator"
                    : "Stopped"}{" "}
              Operators
            </span>
          )}
          <span className="text-xs text-gray-400">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Profile</th>
                  <th>Operator</th>
                  <th>Country</th>
                  <th>Last Message</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading || conversations.length === 0 ? (
                  <TableStateRow
                    colSpan={6}
                    loading={loading}
                    empty={!loading && conversations.length === 0}
                    icon="chat"
                    title="No conversations found"
                    description="Try a different date range, country or search."
                  />
                ) : (
                  conversations.map((conv) => (
                    <tr key={conv.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={conv.user_profiles?.display_name}
                            size="h-8 w-8"
                          />
                          <p className="font-medium whitespace-nowrap text-gray-900">
                            {conv.user_profiles?.display_name || "Unknown User"}
                          </p>
                        </div>
                      </td>
                      <td>
                        <p className="font-medium whitespace-nowrap text-gray-900">
                          {conv.fictional_profiles?.display_name ||
                            "Unknown Profile"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {conv.fictional_profiles?.country || "N/A"}
                        </p>
                      </td>
                      <td>
                        {conv.operator ? (
                          <button
                            type="button"
                            onClick={() => handleViewOperator(conv.operator)}
                            className="inline-flex items-center gap-2 rounded-full border border-plum-200 bg-plum-50 py-1 pr-3 pl-1 text-xs font-semibold whitespace-nowrap text-plum-700 transition hover:border-plum-400 hover:bg-plum-100"
                          >
                            <Avatar
                              name={conv.operator.username}
                              size="h-6 w-6"
                            />
                            {conv.operator.username}
                          </button>
                        ) : (
                          <span className="badge badge-gray">Not assigned</span>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-gray">
                          {conv.user_profiles?.country ||
                            conv.fictional_profiles?.country ||
                            "N/A"}
                        </span>
                      </td>
                      <td className="text-xs whitespace-nowrap text-gray-500">
                        {conv.last_message_at
                          ? formatDate(conv.last_message_at)
                          : formatDate(conv.created_at)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(conv)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                          View Details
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-plum-100/80 px-4 py-3 sm:px-5">
              <p className="text-xs text-gray-500">
                Showing {conversations.length} of{" "}
                {Number(total).toLocaleString()} conversations
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                  className="btn btn-secondary btn-sm"
                >
                  <Icon name="chevronLeft" className="h-4 w-4" />
                  Previous
                </button>
                {getPageNumbers().map((page) => (
                  <button
                    type="button"
                    key={page}
                    onClick={() => goToPage(page)}
                    className={`btn btn-sm min-w-8 px-2 tabular-nums ${
                      currentPage === page ? "btn-primary" : "btn-ghost"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="btn btn-secondary btn-sm"
                >
                  Next
                  <Icon name="chevronRight" className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Operator Stats Modal */}
      {showOperatorModal && selectedOperator && (
        <Modal
          onClose={() => setShowOperatorModal(false)}
          title="Operator Statistics"
          subtitle={selectedOperator.username}
          size="xl"
        >
          <div className="space-y-6">
            {/* Operator Info */}
            <section className="rounded-2xl border border-plum-100 bg-plum-50/40 p-4">
              <p className="eyebrow mb-3">Operator Details</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Username">{selectedOperator.username}</Field>
                <Field label="Full Name">
                  {selectedOperator.full_name || "-"}
                </Field>
                <Field label="Email">{selectedOperator.email || "-"}</Field>
                <Field label="Role">
                  <span className="capitalize">{selectedOperator.role}</span>
                </Field>
                <Field label="Type">
                  {operatorTypeBadge(selectedOperator.operator_type)}
                </Field>
                <Field label="Status">
                  {selectedOperator.is_blocked ? (
                    <span className="badge badge-red">Blocked</span>
                  ) : (
                    <span className="badge badge-green">Active</span>
                  )}
                </Field>
                <Field label="Joined">
                  {selectedOperator.created_at
                    ? new Date(selectedOperator.created_at).toLocaleDateString()
                    : "-"}
                </Field>
              </div>
            </section>

            {/* Date Range Filter */}
            <section>
              <p className="eyebrow mb-3">Message Activity</p>
              <div className="mb-3 flex flex-wrap gap-2">
                {DATE_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.value}
                    onClick={() => handleDateRangeChange(preset.value)}
                    className={`btn btn-sm ${
                      operatorDateRange.preset === preset.value
                        ? "btn-primary"
                        : "btn-secondary"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={operatorDateRange.startDate}
                  onChange={(e) => {
                    const newRange = {
                      ...operatorDateRange,
                      startDate: e.target.value,
                      preset: "custom",
                    };
                    setOperatorDateRange(newRange);
                    fetchOperatorStats(
                      selectedOperator.id,
                      selectedOperator.username,
                      newRange,
                    );
                  }}
                  className="input w-auto"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="date"
                  value={operatorDateRange.endDate}
                  onChange={(e) => {
                    const newRange = {
                      ...operatorDateRange,
                      endDate: e.target.value,
                      preset: "custom",
                    };
                    setOperatorDateRange(newRange);
                    fetchOperatorStats(
                      selectedOperator.id,
                      selectedOperator.username,
                      newRange,
                    );
                  }}
                  className="input w-auto"
                />
              </div>
            </section>

            {/* Stats Cards */}
            {operatorStats && (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label="Today"
                  value={(operatorStats.daily || 0).toLocaleString()}
                  icon="clock"
                  tone="plum"
                  loading={loadingStats}
                />
                <StatCard
                  label="This Week"
                  value={(operatorStats.weekly || 0).toLocaleString()}
                  icon="calendar"
                  tone="gold"
                  loading={loadingStats}
                />
                <StatCard
                  label="This Month"
                  value={(operatorStats.monthly || 0).toLocaleString()}
                  icon="trendingUp"
                  tone="green"
                  loading={loadingStats}
                />
                <StatCard
                  label="All Time"
                  value={(operatorStats.allTime || 0).toLocaleString()}
                  icon="activity"
                  tone="blue"
                  loading={loadingStats}
                />
              </div>
            )}

            {/* Messages Table */}
            <section>
              <p className="eyebrow mb-3">Messages Processed</p>
              <div className="card overflow-hidden">
                <div className="table-wrap max-h-[45vh]">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>User</th>
                        <th>Profile</th>
                        <th>Message</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingStats || operatorMessages.length === 0 ? (
                        <TableStateRow
                          colSpan={5}
                          loading={loadingStats}
                          empty={!loadingStats && operatorMessages.length === 0}
                          icon="mail"
                          title="No messages found"
                          description="Nothing was sent in the selected period."
                        />
                      ) : (
                        operatorMessages.map((msg) => (
                          <tr key={msg.id}>
                            <td className="text-xs whitespace-nowrap">
                              {new Date(msg.created_at).toLocaleDateString()}
                            </td>
                            <td className="whitespace-nowrap">
                              {msg.user?.display_name || "Unknown"}
                            </td>
                            <td className="whitespace-nowrap">
                              {msg.fictional?.display_name || "Unknown"}
                            </td>
                            <td className="max-w-xs truncate">
                              {msg.content || (
                                <span className="inline-flex items-center gap-1 text-gray-500">
                                  <Icon name="image" className="h-3.5 w-3.5" />
                                  Sent a photo
                                </span>
                              )}
                            </td>
                            <td className="text-xs whitespace-nowrap text-gray-500">
                              {new Date(msg.created_at).toLocaleTimeString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </Modal>
      )}

      {/* View Details Modal */}
      {showDetailsModal && selectedConversation && (
        <Modal
          onClose={() => setShowDetailsModal(false)}
          title="Conversation Details"
          subtitle={`${selectedConversation.user_profiles?.display_name || "Unknown User"} · ${
            selectedConversation.fictional_profiles?.display_name ||
            "Unknown Profile"
          }`}
          size="xl"
        >
          <div className="space-y-6">
            {/* User Section */}
            <section className="rounded-2xl border border-plum-100 p-4">
              <div className="mb-4 flex items-center gap-3">
                <img
                  src={
                    selectedConversation.user_profiles?.profile_img ||
                    DefaultAvatar
                  }
                  alt={selectedConversation.user_profiles?.display_name}
                  className="h-14 w-14 rounded-2xl border border-plum-100 object-cover"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DefaultAvatar;
                  }}
                />
                <div className="min-w-0">
                  <p className="eyebrow">User</p>
                  <p className="truncate text-lg font-semibold text-gray-900">
                    {selectedConversation.user_profiles?.display_name || "N/A"}
                  </p>
                </div>
              </div>
              {renderProfileDetails(
                selectedConversation.user_profiles,
                <Field label="Email">
                  {selectedConversation.user_profiles?.email || "N/A"}
                </Field>,
              )}
              <div className="mt-4">
                <p className="detail-label">Interests</p>
                {renderInterests(
                  selectedConversation.user_profiles?.interests,
                  "badge-plum",
                )}
              </div>
            </section>

            {/* Credits Section */}
            <section className="rounded-2xl border border-gold-200 bg-gold-50 p-4">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-gold-200 pb-4">
                <div>
                  <p className="eyebrow !text-gold-700">
                    Credits &amp; Transactions
                  </p>
                  <p className="mt-1 text-3xl font-semibold text-gray-900 tabular-nums">
                    {selectedConversation.user_credits?.balance || 0}
                  </p>
                  <p className="text-xs text-gray-500">
                    Current balance available for messaging
                  </p>
                </div>
                <div className="text-right">
                  <p className="detail-label">Last Updated</p>
                  <p className="text-sm font-medium text-gray-700">
                    {selectedConversation.user_credits?.updated_at
                      ? formatDate(selectedConversation.user_credits.updated_at)
                      : "N/A"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3 text-center">
                  <p className="text-2xl font-semibold text-plum-600 tabular-nums">
                    {selectedConversation.user_credits?.total_purchased || 0}
                  </p>
                  <p className="text-xs text-gray-500">Total Purchased</p>
                </div>
                <div className="rounded-xl bg-white p-3 text-center">
                  <p className="text-2xl font-semibold text-gold-700 tabular-nums">
                    {selectedConversation.user_credits?.total_used || 0}
                  </p>
                  <p className="text-xs text-gray-500">Total Used</p>
                </div>
                <div className="rounded-xl bg-white p-3 text-center">
                  <p className="text-2xl font-semibold text-emerald-600 tabular-nums">
                    {selectedConversation.user_credits?.total_purchased -
                      selectedConversation.user_credits?.total_used || 0}
                  </p>
                  <p className="text-xs text-gray-500">Available</p>
                </div>
              </div>

              {selectedConversation.transactions?.length > 0 && (
                <div className="mt-4 border-t border-gold-200 pt-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-700">
                      Recent Transactions
                    </p>
                    <span className="text-xs text-gray-400">
                      ({selectedConversation.transactions.length} total)
                    </span>
                  </div>
                  <div className="max-h-32 space-y-2 overflow-y-auto">
                    {selectedConversation.transactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              tx.amount > 0
                                ? "font-semibold text-emerald-600"
                                : "font-semibold text-red-600"
                            }
                          >
                            {tx.amount > 0 ? "+" : ""}
                            {tx.amount}
                          </span>
                          <span className="text-xs text-gray-500">
                            {tx.type || "Transaction"}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {formatDate(tx.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!selectedConversation.transactions?.length && (
                <p className="mt-4 border-t border-gold-200 pt-4 text-center text-sm text-gray-500">
                  No recent transactions
                </p>
              )}
            </section>

            {/* Profile Section */}
            <section className="rounded-2xl border border-plum-100 p-4">
              <div className="mb-4 flex items-center gap-3">
                <img
                  src={
                    selectedConversation.fictional_profiles?.image_url ||
                    DefaultAvatar
                  }
                  alt={selectedConversation.fictional_profiles?.display_name}
                  className="h-14 w-14 rounded-2xl border border-plum-100 object-cover"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DefaultAvatar;
                  }}
                />
                <div className="min-w-0">
                  <p className="eyebrow">Profile</p>
                  <p className="truncate text-lg font-semibold text-gray-900">
                    {selectedConversation.fictional_profiles?.display_name ||
                      "N/A"}
                  </p>
                </div>
              </div>
              {renderProfileDetails(
                selectedConversation.fictional_profiles,
                <Field label="Real Name">
                  {selectedConversation.fictional_profiles?.name || "N/A"}
                </Field>,
              )}
              <div className="mt-4">
                <p className="detail-label">Bio</p>
                <p className="mt-1 text-sm text-gray-700">
                  {selectedConversation.fictional_profiles?.bio ||
                    "No bio available"}
                </p>
              </div>
              <div className="mt-4">
                <p className="detail-label">Interests</p>
                {renderInterests(
                  selectedConversation.fictional_profiles?.interests,
                  "badge-gold",
                )}
              </div>
            </section>

            {/* Conversation Info */}
            <section className="rounded-2xl border border-plum-100 bg-plum-50/40 p-4">
              <p className="eyebrow mb-3">Conversation Info</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Started">
                  {formatDate(selectedConversation.created_at)}
                </Field>
                <Field label="Last Message">
                  {selectedConversation.last_message_at
                    ? formatDate(selectedConversation.last_message_at)
                    : "No messages"}
                </Field>
                <Field label="Assigned Operator">
                  {selectedConversation.operator?.username || "Not assigned"}
                </Field>
                <Field label="Started by Flirt">
                  {yesNo(selectedConversation.started_by_flirt)}
                </Field>
                <Field label="Category">
                  {selectedConversation.category || "General"}
                </Field>
                <Field label="Last Message Preview" className="sm:col-span-2 lg:col-span-1">
                  {selectedConversation.last_message_preview || "No messages"}
                </Field>
              </div>
            </section>

            {/* Message History */}
            <section>
              <div className="mb-3 flex items-center gap-2">
                <p className="eyebrow">Message History</p>
                <span className="badge badge-gray">
                  {selectedConversation.messages?.length || 0} messages
                </span>
              </div>
              <div className="max-h-80 overflow-y-auto rounded-2xl border border-plum-100 bg-canvas p-4">
                {selectedConversation.messages?.length > 0 ? (
                  <div className="space-y-3">
                    {selectedConversation.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender_type === "real_user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%] ${
                            msg.sender_type === "real_user"
                              ? "rounded-br-md text-white"
                              : "rounded-bl-md border border-plum-100 bg-white text-gray-800"
                          }`}
                          style={
                            msg.sender_type === "real_user"
                              ? {
                                  backgroundImage:
                                    "linear-gradient(110deg, #7d3f61, #a95f78)",
                                }
                              : undefined
                          }
                        >
                          <p className="text-sm break-words whitespace-pre-wrap">
                            {msg.content || (
                              <span className="inline-flex items-center gap-1 opacity-80">
                                <Icon name="image" className="h-4 w-4" />
                                Photo
                              </span>
                            )}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2">
                            <p
                              className={`text-[11px] ${
                                msg.sender_type === "real_user"
                                  ? "text-white/70"
                                  : "text-gray-400"
                              }`}
                            >
                              {formatDate(msg.created_at)}
                            </p>
                            {msg.sender_type === "fictional" &&
                              msg.operator_accounts && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-plum-500">
                                  <Icon name="user" className="h-3 w-3" />
                                  {msg.operator_accounts.username}
                                </span>
                              )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon="chat"
                    title="No messages in this conversation"
                  />
                )}
              </div>
            </section>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
