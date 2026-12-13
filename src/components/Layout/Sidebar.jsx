// src/components/Layout/Sidebar.jsx
import { NavLink } from "react-router-dom";
import { useState, useEffect } from "react";
import Icon from "../ui/Icon";
import { navigationItems } from "./navItems";
import { apiFetch, API_BASE } from "../../lib/api";
import { isSupervisor } from "../../lib/roles";
import { getMyView } from "../../lib/myView";

export default function Sidebar({ isOpen, onClose }) {
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get current logged-in manager from localStorage
    const manager = JSON.parse(localStorage.getItem("manager") || "{}");
    setUserRole(manager.role || "viewer");
    setLoading(false);
  }, []);

  // Pending profile drafts badge (supervisors only)
  const [pendingProfiles, setPendingProfiles] = useState(0);
  useEffect(() => {
    if (!isSupervisor(userRole)) return undefined;
    let cancelled = false;
    apiFetch(`${API_BASE}/manager/profile-drafts?status=pending`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setPendingProfiles(Number(data.pending_count) || 0);
      })
      .catch(() => {});
    const onChange = (e) => setPendingProfiles(Number(e.detail) || 0);
    window.addEventListener("profile-drafts-pending", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener("profile-drafts-pending", onChange);
    };
  }, [userRole]);
  // Unread staff chat messages (all roles); errors are skipped quietly
  const [staffChatUnread, setStaffChatUnread] = useState(0);
  useEffect(() => {
    if (!userRole) return undefined;
    let cancelled = false;
    const poll = () => {
      apiFetch(`${API_BASE}/manager/staff-chat/unread`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data) setStaffChatUnread(Number(data.unread) || 0);
        })
        .catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 30000);
    // The chat page announces when it has marked messages as read
    window.addEventListener("staff-chat-read", poll);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("staff-chat-read", poll);
    };
  }, [userRole]);
  const badgeCounts = { pendingProfiles, staffChatUnread };

  // What this manager may see (e.g. the Managers list)
  const [myView, setMyView] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getMyView().then((view) => {
      if (!cancelled) setMyView(view);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Filter navigation items based on user role
  const filteredNavigation = navigationItems.filter(
    (item) =>
      item.roles.includes(userRole) &&
      !(item.hideUnless && myView && myView[item.hideUnless] === false),
  );
  const itemLabel = (item) =>
    isSupervisor(userRole) && item.supervisorName ? item.supervisorName : item.name;
  const sections = [...new Set(filteredNavigation.map((item) => item.section))];

  if (loading) {
    return null;
  }

  return (
    <>
      {/* Mobile / tablet backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-plum-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col text-white shadow-pop transition-transform duration-300 lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background:
            "radial-gradient(circle at 0% 0%, rgba(212, 165, 116, 0.16), transparent 40%), linear-gradient(180deg, #20070d 0%, #2e0e16 45%, #4a1c25 100%)",
        }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/Logo.png"
              alt=""
              className="h-8 w-8 shrink-0 rounded-lg object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="truncate font-serif text-lg leading-tight font-semibold">
                Manager Portal
              </p>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-gold-200 uppercase">
                Dashboard
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section} className="mb-5 last:mb-0">
              <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-white/40 uppercase">
                {section}
              </p>
              <div className="space-y-1">
                {filteredNavigation
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <NavLink
                      key={item.name}
                      to={item.href}
                      end={item.end}
                      onClick={() => {
                        if (window.innerWidth < 1024) onClose();
                      }}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-white/10 text-white shadow-[inset_3px_0_0_#d4a574]"
                            : "text-white/65 hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            name={item.icon}
                            className={`h-[18px] w-[18px] shrink-0 ${
                              isActive
                                ? "text-gold-400"
                                : "text-white/50 group-hover:text-white/80"
                            }`}
                          />
                          <span className="truncate">{itemLabel(item)}</span>
                          {item.badge && badgeCounts[item.badge] > 0 && (
                            <span className="ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-gold-400 px-1.5 py-0.5 text-[10px] font-semibold text-plum-950 tabular-nums">
                              {badgeCounts[item.badge] > 99 ? "99+" : badgeCounts[item.badge]}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 px-5 py-4">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-white/40 uppercase">
            Role
          </p>
          <p className="mt-1 text-sm font-medium text-gold-200 capitalize">
            {userRole}
          </p>
        </div>
      </aside>
    </>
  );
}
