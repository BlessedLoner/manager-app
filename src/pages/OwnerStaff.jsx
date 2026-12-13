// src/pages/OwnerStaff.jsx
// Owner only: what each manager and operator did in a date range.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout/Layout";
import {
  Avatar,
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
} from "../components/ui";
import {
  DateRangeBar,
  OwnerFootnotes,
  OwnerOnly,
  RefreshButton,
} from "../components/Owner/OwnerShared";
import { LiveDot } from "../components/Owner/LivePanel";
import { isOwner, roleBadge } from "../lib/roles";
import {
  num,
  readRole,
  relativeTime,
  useOwnerRange,
  useOwnerSummary,
} from "../lib/ownerSummary";
import { onlineIds, useOwnerLive } from "../lib/ownerLive";

const OPERATOR_TYPES = ["regular", "stopped", "poke", "outreach", "creator"];
const TYPE_LABELS = {
  regular: "Regular",
  stopped: "Stopped",
  poke: "Poke",
  outreach: "Outreach",
  creator: "Creator",
};
const typeLabel = (t) => TYPE_LABELS[t] || (t ? String(t) : "Other");

const OPERATOR_COLUMNS = [
  { key: "messages_sent", label: "Messages sent" },
  { key: "conversations_handled", label: "Conversations" },
  { key: "likes_given", label: "Likes" },
  { key: "profiles_submitted", label: "Profiles submitted" },
  { key: "profiles_approved", label: "Approved" },
  { key: "profiles_rejected", label: "Rejected" },
];

const MANAGER_COLUMNS = [
  { key: "profiles_approved", label: "Approvals" },
  { key: "profiles_rejected", label: "Rejections" },
  { key: "chat_messages", label: "Chats" },
  { key: "reports_sent", label: "Reports" },
  { key: "queue_actions", label: "Queue actions" },
];

const ROLE_ORDER = ["owner", "supervisor", "admin", "manager", "viewer"];

const arr = (value) => (Array.isArray(value) ? value : []);
const n = (value) => Number(value) || 0;
const nameOf = (p) => p.full_name || p.username || "–";

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(rows, filename) {
  const header = [
    "Username",
    "Full name",
    "Type",
    "Active",
    ...OPERATOR_COLUMNS.map((c) => c.label),
    "Last seen (UTC)",
  ];
  const lines = [header, ...rows.map((op) => [
    op.username,
    op.full_name,
    typeLabel(op.operator_type),
    op.is_active ? "Yes" : "No",
    ...OPERATOR_COLUMNS.map((c) => n(op[c.key])),
    op.last_seen_at ? new Date(op.last_seen_at).toISOString() : "",
  ])].map((row) => row.map(csvCell).join(","));
  // BOM so spreadsheet apps read the names as UTF-8
  const blob = new Blob([`${String.fromCharCode(0xfeff)}${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function OnlineBadge() {
  return (
    <span className="badge badge-green">
      <LiveDot className="h-1.5 w-1.5" />
      Online now
    </span>
  );
}

function SortHeader({ label, sortKey, sort, onSort, align = "right" }) {
  const active = sort.key === sortKey;
  return (
    <th className={align === "right" ? "text-right" : ""} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 uppercase hover:text-plum-900 ${
          active ? "text-plum-900" : ""
        }`}
      >
        {label}
        <Icon
          name="chevronDown"
          className={`h-3 w-3 transition ${active ? "" : "opacity-30"} ${
            active && sort.dir === "asc" ? "rotate-180" : ""
          }`}
        />
      </button>
    </th>
  );
}

function compareOperators(a, b, sort) {
  let diff;
  if (sort.key === "name") {
    diff = nameOf(a).localeCompare(nameOf(b));
  } else if (sort.key === "last_seen_at") {
    diff = (Date.parse(a.last_seen_at) || 0) - (Date.parse(b.last_seen_at) || 0);
  } else if (sort.key === "is_active") {
    diff = Number(Boolean(a.is_active)) - Number(Boolean(b.is_active));
  } else {
    diff = n(a[sort.key]) - n(b[sort.key]);
  }
  return sort.dir === "asc" ? diff : -diff;
}

export default function OwnerStaff() {
  const [role] = useState(readRole);
  const allowed = isOwner(role);
  const range = useOwnerRange();
  const { data, error, loading, refresh } = useOwnerSummary(range.from, range.to, allowed);
  const live = useOwnerLive(allowed);
  const online = useMemo(() => onlineIds(live.data), [live.data]);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState({ key: "messages_sent", dir: "desc" });

  const operators = arr(data?.staff?.operators);
  const managers = useMemo(
    () =>
      [...arr(data?.staff?.managers)].sort(
        (a, b) =>
          (ROLE_ORDER.indexOf(a.role) + 1 || 99) - (ROLE_ORDER.indexOf(b.role) + 1 || 99) ||
          nameOf(a).localeCompare(nameOf(b)),
      ),
    [data?.staff?.managers],
  );

  // Types present in the data, known ones first
  const types = useMemo(() => {
    const present = new Set(arr(data?.staff?.operators).map((op) => op.operator_type || ""));
    const known = OPERATOR_TYPES.filter((t) => present.has(t));
    const extra = [...present].filter((t) => !OPERATOR_TYPES.includes(t)).sort();
    return [...known, ...extra];
  }, [data?.staff?.operators]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return arr(data?.staff?.operators)
      .filter((op) => typeFilter === "all" || (op.operator_type || "") === typeFilter)
      .filter(
        (op) =>
          statusFilter === "all" || (statusFilter === "active" ? op.is_active : !op.is_active),
      )
      .filter(
        (op) =>
          !q ||
          String(op.username || "").toLowerCase().includes(q) ||
          String(op.full_name || "").toLowerCase().includes(q),
      );
  }, [data?.staff?.operators, search, typeFilter, statusFilter]);

  const groups = useMemo(
    () =>
      types
        .map((t) => {
          const rows = visible
            .filter((op) => (op.operator_type || "") === t)
            .sort((a, b) => compareOperators(a, b, sort));
          const totals = Object.fromEntries(
            OPERATOR_COLUMNS.map((c) => [c.key, rows.reduce((sum, op) => sum + n(op[c.key]), 0)]),
          );
          return {
            type: t,
            rows,
            totals,
            activeCount: rows.filter((op) => op.is_active).length,
          };
        })
        .filter((g) => g.rows.length > 0),
    [types, visible, sort],
  );

  if (!allowed) return <OwnerOnly />;

  const onSort = (key) =>
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" ? "asc" : "desc" },
    );

  const showLoading = loading && !data;
  const generatedAt = data?.generated_at;
  const colCount = OPERATOR_COLUMNS.length + 3;
  const filtered = search.trim() || typeFilter !== "all" || statusFilter !== "all";

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Owner"
          title="Staff performance"
          subtitle="What managers and operators did in the chosen dates."
          actions={
            <>
              <Link
                to={`/manager/owner${range.search ? `?${range.search}` : ""}`}
                className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <Icon name="trendingUp" className="h-4 w-4" />
                Business overview
              </Link>
              <RefreshButton onClick={refresh} loading={loading} />
            </>
          }
        />

        <DateRangeBar range={range} loading={loading} />

        {error && (
          <ErrorBanner>
            <p>{error}</p>
          </ErrorBanner>
        )}

        {showLoading ? (
          <div className="card">
            <LoadingBlock label="Loading staff figures..." />
          </div>
        ) : !data ? (
          !error && (
            <div className="card">
              <EmptyState icon="inbox" title="No figures yet" />
            </div>
          )
        ) : (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <div className="card overflow-hidden">
              <div className="card-header">
                <div className="min-w-0">
                  <p className="card-title">
                    {managers.length.toLocaleString()} manager{managers.length === 1 ? "" : "s"}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Profile reviews, staff chat messages, reports and queue pauses in this range
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Manager</th>
                      <th>Role</th>
                      <th>Status</th>
                      {MANAGER_COLUMNS.map((c) => (
                        <th key={c.key} className="text-right">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {managers.length === 0 ? (
                      <tr>
                        <td colSpan={MANAGER_COLUMNS.length + 3} className="py-8 text-center text-sm text-gray-500">
                          No managers.
                        </td>
                      </tr>
                    ) : (
                      managers.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <Avatar name={nameOf(m)} size="h-8 w-8" />
                              <div className="min-w-0">
                                <p className="flex items-center gap-2 font-medium whitespace-nowrap text-gray-900">
                                  {m.username || "–"}
                                  {online.managers.has(String(m.id)) && <OnlineBadge />}
                                </p>
                                <p className="text-xs whitespace-nowrap text-gray-500">
                                  {m.full_name || "–"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge capitalize ${roleBadge(m.role)}`}>
                              {m.role || "–"}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${m.is_active ? "badge-green" : "badge-gray"}`}>
                              {m.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          {MANAGER_COLUMNS.map((c) => (
                            <td key={c.key} className="text-right tabular-nums">
                              {num(n(m[c.key]))}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="card-header">
                <div className="min-w-0">
                  <p className="card-title">
                    {filtered
                      ? `${visible.length.toLocaleString()} of ${operators.length.toLocaleString()} operators`
                      : `${operators.length.toLocaleString()} operator${operators.length === 1 ? "" : "s"}`}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Grouped by operator type. Click a column to sort.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  disabled={visible.length === 0}
                  onClick={() =>
                    downloadCsv(
                      groups.flatMap((g) => g.rows),
                      `operators_${range.from}_to_${range.to}.csv`,
                    )
                  }
                >
                  <Icon name="download" className="h-3.5 w-3.5" />
                  Download CSV
                </button>
              </div>

              <div className="flex flex-wrap items-end gap-3 border-b border-plum-100/80 px-4 py-3 sm:px-5">
                <div className="relative min-w-0 flex-1 basis-56">
                  <label htmlFor="owner-op-search" className="sr-only">
                    Search operators
                  </label>
                  <Icon
                    name="search"
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="owner-op-search"
                    type="search"
                    className="input pl-9"
                    placeholder="Search by username or name"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select w-auto"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Operator type"
                >
                  <option value="all">All types</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {typeLabel(t)}
                    </option>
                  ))}
                </select>
                <select
                  className="select w-auto"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Status"
                >
                  <option value="all">Active and inactive</option>
                  <option value="active">Active only</option>
                  <option value="inactive">Inactive only</option>
                </select>
              </div>

              <div className="overflow-x-auto overscroll-x-contain">
                <table className="data-table">
                  <thead>
                    <tr>
                      <SortHeader label="Operator" sortKey="name" sort={sort} onSort={onSort} align="left" />
                      {OPERATOR_COLUMNS.map((c) => (
                        <SortHeader key={c.key} label={c.label} sortKey={c.key} sort={sort} onSort={onSort} />
                      ))}
                      <SortHeader label="Last seen" sortKey="last_seen_at" sort={sort} onSort={onSort} align="left" />
                      <SortHeader label="Status" sortKey="is_active" sort={sort} onSort={onSort} align="left" />
                    </tr>
                  </thead>
                  <tbody>
                    {groups.length === 0 ? (
                      <tr>
                        <td colSpan={colCount} className="!p-0">
                          <EmptyState
                            icon="users"
                            title={operators.length ? "No operators match" : "No operators"}
                            description={operators.length ? "Try another search or filter." : undefined}
                          />
                        </td>
                      </tr>
                    ) : (
                      groups.map((g) => [
                        <tr key={`h-${g.type}`}>
                          <td
                            colSpan={colCount}
                            className="!bg-plum-50/50 !py-2 text-xs font-semibold tracking-wider text-plum-700 uppercase"
                          >
                            {typeLabel(g.type)}{" "}
                            <span className="font-normal tracking-normal text-gray-500 normal-case">
                              · {g.rows.length} operator{g.rows.length === 1 ? "" : "s"}, {g.activeCount} active
                            </span>
                          </td>
                        </tr>,
                        ...g.rows.map((op) => (
                          <tr key={op.id}>
                            <td>
                              <div className="flex items-center gap-3">
                                <Avatar name={nameOf(op)} size="h-8 w-8" />
                                <div className="min-w-0">
                                  <p className="flex items-center gap-2 font-medium whitespace-nowrap text-gray-900">
                                    {op.username || "–"}
                                    {online.operators.has(String(op.id)) && <OnlineBadge />}
                                  </p>
                                  <p className="text-xs whitespace-nowrap text-gray-500">
                                    {op.full_name || "–"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            {OPERATOR_COLUMNS.map((c) => (
                              <td key={c.key} className="text-right tabular-nums">
                                {num(n(op[c.key]))}
                              </td>
                            ))}
                            <td
                              className="whitespace-nowrap text-gray-600"
                              title={op.last_seen_at ? new Date(op.last_seen_at).toLocaleString() : undefined}
                            >
                              {relativeTime(op.last_seen_at, generatedAt)}
                            </td>
                            <td>
                              <span className={`badge ${op.is_active ? "badge-green" : "badge-gray"}`}>
                                {op.is_active ? "Active" : "Inactive"}
                              </span>
                            </td>
                          </tr>
                        )),
                        <tr key={`t-${g.type}`} className="font-semibold">
                          <td className="!bg-gold-50/60 whitespace-nowrap text-gray-900">
                            {typeLabel(g.type)} total
                          </td>
                          {OPERATOR_COLUMNS.map((c) => (
                            <td key={c.key} className="!bg-gold-50/60 text-right text-gray-900 tabular-nums">
                              {num(g.totals[c.key])}
                            </td>
                          ))}
                          <td className="!bg-gold-50/60" colSpan={2} />
                        </tr>,
                      ])
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <OwnerFootnotes generatedAt={generatedAt} />
      </div>
    </Layout>
  );
}
