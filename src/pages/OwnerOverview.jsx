// src/pages/OwnerOverview.jsx
// Owner only: sales, credits and member figures for a date range.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Layout from "../components/Layout/Layout";
import {
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
  StatCard,
} from "../components/ui";
import {
  DateRangeBar,
  OwnerFootnotes,
  OwnerOnly,
  RefreshButton,
} from "../components/Owner/OwnerShared";
import LivePanel from "../components/Owner/LivePanel";
import { isOwner } from "../lib/roles";
import {
  daysBetween,
  formatDay,
  money,
  num,
  pct,
  readRole,
  summaryCurrency,
  useOwnerRange,
  useOwnerSummary,
} from "../lib/ownerSummary";
import { useOwnerLive } from "../lib/ownerLive";

const PLUM = "#8b4b6b";
const GOLD = "#d4a574";
const AXIS_TICK = { fontSize: 11, fill: "#8a7a82" };

const STATUS_LABELS = {
  success: "Successful",
  failed: "Failed",
  abandoned: "Abandoned",
  reversed: "Reversed",
  mismatch: "Amount mismatch",
  pending: "Pending",
  initialized: "Started",
};
const STATUS_ORDER = ["success", "failed", "abandoned", "reversed", "mismatch", "pending", "initialized"];
const STATUS_BADGE = {
  success: "badge-green",
  failed: "badge-red",
  abandoned: "badge-amber",
  reversed: "badge-red",
  mismatch: "badge-amber",
  pending: "badge-blue",
  initialized: "badge-gray",
};
const PROVIDER_LABELS = { flutterwave: "Flutterwave", paystack: "Paystack" };

const arr = (value) => (Array.isArray(value) ? value : []);
const n = (value) => Number(value) || 0;

function ChartTooltip({ active, payload, label, valueFormat }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-plum-100 bg-white/95 p-3 shadow-pop backdrop-blur">
      <p className="mb-1.5 text-xs font-semibold text-gray-900">
        {formatDay(label, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
      </p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-xs">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-gray-500">{entry.name}</span>
          <span className="ml-auto pl-4 font-semibold text-gray-900 tabular-nums">
            {valueFormat(entry.value, entry.dataKey)}
          </span>
        </div>
      ))}
      {payload[0]?.payload?.count !== undefined && payload[0].dataKey === "revenue" && (
        <p className="mt-1 text-xs text-gray-500 tabular-nums">
          {num(payload[0].payload.count)} sale{payload[0].payload.count === 1 ? "" : "s"}
        </p>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, empty, emptyText, children }) {
  return (
    <div className="card">
      <div className="card-header">
        <div className="min-w-0">
          <p className="card-title">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
      </div>
      <div className="card-pad">
        {empty ? (
          <div className="flex h-64 items-center justify-center">
            <EmptyState icon="activity" title={emptyText} />
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function TableCard({ title, subtitle, children }) {
  return (
    <div className="card overflow-hidden">
      <div className="card-header">
        <div className="min-w-0">
          <p className="card-title">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
      </div>
      <div className="overflow-x-auto overscroll-x-contain">{children}</div>
    </div>
  );
}

function EmptyRow({ colSpan, text }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-8 text-center text-sm text-gray-500">
        {text}
      </td>
    </tr>
  );
}

export default function OwnerOverview() {
  const [role] = useState(readRole);
  const allowed = isOwner(role);
  const range = useOwnerRange();
  const { data, error, loading, refresh } = useOwnerSummary(range.from, range.to, allowed);
  const live = useOwnerLive(allowed);

  const currency = summaryCurrency(data);
  const sales = data?.sales || {};
  const members = data?.members || {};
  // Days shown in the charts: the range the server used, else the one asked for
  const fromDay = data?.range?.from || range.from;
  const toDay = data?.range?.to || range.to;

  const revenueDays = useMemo(() => {
    const byDay = new Map(arr(sales.daily).map((d) => [d.day, d]));
    return daysBetween(fromDay, toDay).map((day) => ({
      day,
      revenue: n(byDay.get(day)?.amount_subunit),
      count: n(byDay.get(day)?.count),
    }));
  }, [sales.daily, fromDay, toDay]);

  const signupDays = useMemo(() => {
    const byDay = new Map(arr(members.daily_signups).map((d) => [d.day, d]));
    return daysBetween(fromDay, toDay).map((day) => ({
      day,
      signups: n(byDay.get(day)?.count),
    }));
  }, [members.daily_signups, fromDay, toDay]);

  if (!allowed) return <OwnerOnly />;

  const revenueRows = arr(sales.revenue);
  const revenueTotal = revenueRows.length
    ? revenueRows
        .filter((r) => (r.currency || "USD") === currency)
        .reduce((sum, r) => sum + n(r.amount_subunit), 0)
    : null;
  const otherCurrencies = revenueRows.filter((r) => (r.currency || "USD") !== currency);
  const salesCount = revenueRows.length
    ? revenueRows.reduce((sum, r) => sum + n(r.count), 0)
    : null;

  const statusRows = arr(sales.by_status);
  const statusCount = (s) => n(statusRows.find((r) => r.status === s)?.count);
  const finished = statusRows
    .filter((r) => r.status !== "initialized" && r.status !== "pending")
    .reduce((sum, r) => sum + n(r.count), 0);
  const sortedStatus = [...statusRows].sort(
    (a, b) =>
      (STATUS_ORDER.indexOf(a.status) + 1 || 99) - (STATUS_ORDER.indexOf(b.status) + 1 || 99),
  );

  const packages = [...arr(sales.by_package)].sort(
    (a, b) => n(b.amount_subunit) - n(a.amount_subunit),
  );
  const packageTotal = packages.reduce((sum, p) => sum + n(p.amount_subunit), 0);
  const providers = [...arr(sales.by_provider)].sort(
    (a, b) => n(b.amount_subunit) - n(a.amount_subunit),
  );
  const providerTotal = providers.reduce((sum, p) => sum + n(p.amount_subunit), 0);
  const countries = [...arr(members.by_country)].sort(
    (a, b) => n(b.total) - n(a.total) || n(b.new) - n(a.new),
  );

  const hasRevenue = revenueDays.some((d) => d.revenue > 0);
  const hasSignups = signupDays.some((d) => d.signups > 0);
  const showLoading = loading && !data;
  const tick = (day) => formatDay(day);
  const yMoney = (v) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(v / 100);

  const tiles = [
    { label: "Revenue", value: money(revenueTotal, currency), icon: "coins", tone: "gold",
      hint: otherCurrencies.length
        ? `Plus ${otherCurrencies.map((r) => money(r.amount_subunit, r.currency)).join(", ")}`
        : undefined },
    { label: "Sales", value: num(salesCount), icon: "check", tone: "green" },
    { label: "Buyers", value: num(sales.buyers), icon: "users", tone: "plum" },
    { label: "Repeat buyers", value: num(sales.repeat_buyers), icon: "refresh", tone: "plum",
      hint: n(sales.buyers) > 0 ? `${pct(n(sales.repeat_buyers), n(sales.buyers))} of buyers` : undefined },
    { label: "Credits bought", value: num(sales.credits_bought), icon: "plus", tone: "gold" },
    { label: "Credits spent", value: num(sales.credits_spent), icon: "send", tone: "amber" },
    { label: "Credits held now", value: num(sales.credits_held_now), icon: "inbox", tone: "gray",
      hint: "Unspent, all members" },
    { label: "New members", value: num(members.new_members), icon: "userCheck", tone: "plum" },
    { label: "Conversion", value: pct(n(members.new_members_who_paid), n(members.new_members)),
      icon: "percent", tone: "gold",
      hint: n(members.new_members) > 0
        ? `${num(members.new_members_who_paid)} of ${num(members.new_members)} new members paid`
        : undefined },
    { label: "Paying members (ever)", value: num(sales.paying_members_ever), icon: "trendingUp",
      tone: "green" },
  ];

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Owner"
          title="Business overview"
          subtitle="Sales, credits and members for the chosen dates."
          actions={
            <>
              <Link
                to={`/manager/owner/staff${range.search ? `?${range.search}` : ""}`}
                className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <Icon name="activity" className="h-4 w-4" />
                Staff performance
              </Link>
              <RefreshButton onClick={refresh} loading={loading} />
            </>
          }
        />

        <LivePanel live={live} />

        <DateRangeBar range={range} loading={loading} />

        {error && (
          <ErrorBanner>
            <p>{error}</p>
          </ErrorBanner>
        )}

        {showLoading ? (
          <div className="card">
            <LoadingBlock label="Loading figures..." />
          </div>
        ) : !data ? (
          !error && (
            <div className="card">
              <EmptyState icon="inbox" title="No figures yet" />
            </div>
          )
        ) : (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {tiles.map((t) => (
                <StatCard key={t.label} {...t} />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <ChartCard
                title="Revenue per day"
                subtitle="Successful payments only"
                empty={!hasRevenue}
                emptyText="No sales in this range"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={revenueDays} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1e4ea" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickFormatter={tick}
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={{ stroke: "#ead0dc" }}
                      minTickGap={16}
                    />
                    <YAxis
                      tickFormatter={yMoney}
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(139, 75, 107, 0.06)" }}
                      content={<ChartTooltip valueFormat={(v) => money(v, currency)} />}
                    />
                    <Bar
                      dataKey="revenue"
                      name="Revenue"
                      fill={PLUM}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Sign-ups per day"
                subtitle="New member accounts"
                empty={!hasSignups}
                emptyText="No sign-ups in this range"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={signupDays} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="owner-signups-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={GOLD} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1e4ea" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickFormatter={tick}
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={{ stroke: "#ead0dc" }}
                      minTickGap={16}
                    />
                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      width={40}
                    />
                    <Tooltip
                      cursor={{ stroke: "#d6a9bd", strokeDasharray: "4 4" }}
                      content={<ChartTooltip valueFormat={(v) => num(v)} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="signups"
                      name="Sign-ups"
                      stroke={GOLD}
                      strokeWidth={2}
                      fill="url(#owner-signups-fill)"
                      activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <TableCard title="Revenue by package" subtitle="Successful payments only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Package</th>
                    <th className="text-right">Sales</th>
                    <th className="text-right">Credits</th>
                    <th className="text-right">Revenue</th>
                    <th className="text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.length === 0 ? (
                    <EmptyRow colSpan={5} text="No package sales in this range." />
                  ) : (
                    packages.map((p) => (
                      <tr key={p.package_id ?? p.name}>
                        <td className="font-medium whitespace-nowrap text-gray-900">
                          {p.name || p.package_id || "–"}
                        </td>
                        <td className="text-right tabular-nums">{num(p.count)}</td>
                        <td className="text-right tabular-nums">{num(p.credits)}</td>
                        <td className="text-right font-medium text-gray-900 tabular-nums">
                          {money(p.amount_subunit, currency)}
                        </td>
                        <td className="text-right text-gray-500 tabular-nums">
                          {pct(n(p.amount_subunit), packageTotal)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </TableCard>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <TableCard title="By payment gateway" subtitle="Successful payments only">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Gateway</th>
                      <th className="text-right">Sales</th>
                      <th className="text-right">Revenue</th>
                      <th className="text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.length === 0 ? (
                      <EmptyRow colSpan={4} text="No payments in this range." />
                    ) : (
                      providers.map((p) => (
                        <tr key={p.provider}>
                          <td className="font-medium whitespace-nowrap text-gray-900">
                            {PROVIDER_LABELS[p.provider] || p.provider || "–"}
                          </td>
                          <td className="text-right tabular-nums">{num(p.count)}</td>
                          <td className="text-right font-medium text-gray-900 tabular-nums">
                            {money(p.amount_subunit, currency)}
                          </td>
                          <td className="text-right text-gray-500 tabular-nums">
                            {pct(n(p.amount_subunit), providerTotal)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </TableCard>

              <TableCard
                title="Checkout outcomes"
                subtitle={
                  finished > 0
                    ? `Success rate ${pct(statusCount("success"), finished)} (${num(statusCount("success"))} of ${num(finished)} finished checkouts)`
                    : "Success rate –"
                }
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Outcome</th>
                      <th className="text-right">Checkouts</th>
                      <th className="text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedStatus.length === 0 ? (
                      <EmptyRow colSpan={3} text="No checkouts in this range." />
                    ) : (
                      sortedStatus.map((s) => (
                        <tr key={s.status}>
                          <td>
                            <span className={`badge ${STATUS_BADGE[s.status] || "badge-gray"}`}>
                              {STATUS_LABELS[s.status] || s.status}
                            </span>
                          </td>
                          <td className="text-right tabular-nums">{num(s.count)}</td>
                          <td className="text-right tabular-nums">
                            {money(s.amount_subunit, currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                <p className="border-t border-plum-100/80 px-4 py-2 text-xs text-gray-500 sm:px-5">
                  Success rate leaves out checkouts that are still started or pending.
                </p>
              </TableCard>
            </div>

            <div>
              <p className="eyebrow mb-3">Members</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total members" value={num(members.total_members)} icon="users" tone="plum" />
                <StatCard
                  label="Active today"
                  value={num(live.data?.members?.active_today)}
                  icon="clock"
                  tone="blue"
                  hint="Your time, live"
                  loading={live.loading}
                />
                <StatCard label="Active 7 days" value={num(members.active_7d)} icon="activity" tone="green" />
                <StatCard label="Active 30 days" value={num(members.active_30d)} icon="calendar" tone="gold" />
              </div>
            </div>

            <TableCard title="Members by country" subtitle="New = joined in this range">
              <div className="max-h-[28rem] overflow-y-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Country</th>
                      <th className="text-right">Total</th>
                      <th className="text-right">New</th>
                      <th className="text-right">Share of total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {countries.length === 0 ? (
                      <EmptyRow colSpan={4} text="No country figures." />
                    ) : (
                      countries.map((c) => (
                        <tr key={c.country || "unknown"}>
                          <td className="font-medium whitespace-nowrap text-gray-900">
                            <span className="inline-flex items-center gap-2">
                              <Icon name="globe" className="h-4 w-4 text-plum-400" />
                              {c.country || "Unknown"}
                            </span>
                          </td>
                          <td className="text-right tabular-nums">{num(c.total)}</td>
                          <td className="text-right tabular-nums">{num(c.new)}</td>
                          <td className="text-right text-gray-500 tabular-nums">
                            {pct(n(c.total), n(members.total_members))}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </TableCard>
          </div>
        )}

        <OwnerFootnotes generatedAt={data?.generated_at} />
      </div>
    </Layout>
  );
}
