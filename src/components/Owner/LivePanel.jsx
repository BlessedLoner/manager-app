// src/components/Owner/LivePanel.jsx
// Owner overview: who is online right now and who was active today
// (today = the owner's local day). Data comes from useOwnerLive().
import { Avatar, ErrorBanner, StatCard } from "../ui";
import { roleBadge } from "../../lib/roles";
import { num } from "../../lib/ownerSummary";
import { LIVE_POLL_MS, liveAgo } from "../../lib/ownerLive";

const TYPE_ORDER = ["regular", "creator", "poke", "outreach", "stopped"];
const TYPE_LABELS = {
  regular: "Regular",
  creator: "Creator",
  poke: "Poke",
  outreach: "Outreach",
  stopped: "Stopped",
};
const TYPE_BADGES = {
  regular: "badge-plum",
  creator: "badge-green",
  poke: "badge-gold",
  outreach: "badge-blue",
  stopped: "badge-amber",
};
const ROLE_ORDER = ["owner", "supervisor", "admin", "manager", "viewer"];

const arr = (value) => (Array.isArray(value) ? value : []);
const nameOf = (p) => p.full_name || p.username || "–";

// "3 regular · 1 poke" from { regular: 3, poke: 1 }
function breakdown(counts, order, label = (k) => k) {
  const entries = Object.entries(counts || {}).filter(([, v]) => Number(v) > 0);
  if (!entries.length) return undefined;
  entries.sort(
    ([a], [b]) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
  );
  return entries.map(([k, v]) => `${num(v)} ${label(k).toLowerCase()}`).join(" · ");
}

export function LiveDot({ className = "h-2.5 w-2.5" }) {
  return (
    <span className={`relative inline-flex shrink-0 ${className}`} aria-hidden="true">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className={`relative inline-flex rounded-full bg-emerald-500 ${className}`} />
    </span>
  );
}

function OnlineList({ title, people, reference, badge }) {
  return (
    <div className="card overflow-hidden">
      <div className="card-header">
        <p className="card-title">{title}</p>
        <span className="badge badge-green">{num(people.length)} online</span>
      </div>
      {people.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-gray-500 sm:px-5">
          No one online right now
        </p>
      ) : (
        <ul className="max-h-72 divide-y divide-plum-100/80 overflow-y-auto">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
              <Avatar name={nameOf(p)} size="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">{p.username || "–"}</p>
                {p.full_name && <p className="truncate text-xs text-gray-500">{p.full_name}</p>}
              </div>
              {badge(p)}
              <span
                className="w-20 shrink-0 text-right text-xs whitespace-nowrap text-gray-500"
                title={p.last_seen_at ? new Date(p.last_seen_at).toLocaleString() : undefined}
              >
                {liveAgo(p.last_seen_at, reference)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const byLastSeen = (a, b) => (Date.parse(b.last_seen_at) || 0) - (Date.parse(a.last_seen_at) || 0);

// live = useOwnerLive() result
export default function LivePanel({ live }) {
  const { data, error, loading, updatedAt } = live;
  const members = data?.members || {};
  const operators = data?.operators || {};
  const managers = data?.managers || {};
  const windowMins = Number(data?.online_window_minutes) || 2;
  const seconds = Math.round(LIVE_POLL_MS / 1000);
  const tileLoading = loading && !data;

  const onlineOperators = [...arr(operators.online)].sort(byLastSeen);
  const onlineManagers = [...arr(managers.online)].sort(
    (a, b) =>
      (ROLE_ORDER.indexOf(a.role) + 1 || 99) - (ROLE_ORDER.indexOf(b.role) + 1 || 99) ||
      byLastSeen(a, b),
  );

  const tiles = [
    { label: "Members online now", value: num(members.online_now), icon: "activity", tone: "green" },
    { label: "Operators online now", value: num(operators.online_now), icon: "messages",
      tone: "green",
      hint: breakdown(operators.online_by_type, TYPE_ORDER, (k) => TYPE_LABELS[k] || k) },
    { label: "Supervisors & managers online", value: num(managers.online_now), icon: "shield",
      tone: "green", hint: breakdown(managers.online_by_role, ROLE_ORDER) },
    { label: "Members active today", value: num(members.active_today), icon: "clock",
      tone: "blue", hint: "Active today (your time)" },
    { label: "Operators active today", value: num(operators.active_today), icon: "users",
      tone: "plum", hint: "Active today (your time)" },
    { label: "Staff active today", value: num(managers.active_today), icon: "userCheck",
      tone: "gold", hint: "Active today (your time)" },
  ];

  return (
    <section className="space-y-4" aria-labelledby="owner-live-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LiveDot />
          <h2 id="owner-live-title" className="card-title">
            Live now
          </h2>
        </div>
        <p className="text-xs text-gray-500 tabular-nums">
          Updates every {seconds} seconds
          {updatedAt &&
            ` · Last updated ${updatedAt.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}`}
        </p>
      </div>

      {error && (
        <ErrorBanner>
          <p>{error}</p>
        </ErrorBanner>
      )}

      {(data || tileLoading) && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tiles.map((t) => (
              <StatCard key={t.label} {...t} loading={tileLoading} />
            ))}
          </div>

          {data && (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <OnlineList
                title="Operators online"
                people={onlineOperators}
                reference={data.generated_at}
                badge={(p) => (
                  <span className={`badge ${TYPE_BADGES[p.operator_type] || "badge-gray"}`}>
                    {TYPE_LABELS[p.operator_type] || p.operator_type || "Other"}
                  </span>
                )}
              />
              <OnlineList
                title="Supervisors & managers online"
                people={onlineManagers}
                reference={data.generated_at}
                badge={(p) => (
                  <span className={`badge capitalize ${roleBadge(p.role)}`}>{p.role || "–"}</span>
                )}
              />
            </div>
          )}
        </>
      )}

      <p className="text-xs text-gray-500">
        Online means seen in the last {windowMins} minute{windowMins === 1 ? "" : "s"}.
      </p>
    </section>
  );
}
