// src/components/Layout/Header.jsx
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import Icon from "../ui/Icon";
import { Avatar } from "../ui";
import { navigationItems } from "./navItems";
import { isSupervisor } from "../../lib/roles";

export default function Header({ onMenuClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [manager, setManager] = useState(null);

  useEffect(() => {
    const managerData = localStorage.getItem("manager");
    if (managerData) {
      setManager(JSON.parse(managerData));
    }
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("manager");
    navigate("/manager/login");
  };

  // Longest matching link wins (e.g. /manager/owner/staff over /manager/owner)
  const current = navigationItems
    .filter((item) => location.pathname.startsWith(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const displayName = manager?.full_name || manager?.username;

  return (
    <header className="fixed top-0 right-0 left-0 z-20 h-16 border-b border-plum-100/80 bg-white/85 backdrop-blur-xl lg:left-64">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onMenuClick}
            className="btn-icon -ml-2 lg:hidden"
            aria-label="Open menu"
          >
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <div className="min-w-0">
            <p className="hidden text-[10px] font-semibold tracking-[0.2em] text-plum-400 uppercase sm:block">
              {current?.section || "Manager"}
            </p>
            <p className="truncate text-sm font-semibold text-gray-900 sm:text-base">
              {(isSupervisor(manager?.role) && current?.supervisorName) ||
                current?.name ||
                "Manager Portal"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="max-w-[200px] truncate text-sm font-medium text-gray-900">
              {displayName}
            </p>
            <p className="text-xs text-gray-500 capitalize">{manager?.role}</p>
          </div>
          <Avatar name={displayName} />
          <button
            type="button"
            onClick={handleLogout}
            className="btn-icon hover:!bg-red-50 hover:!text-red-600"
            title="Logout"
            aria-label="Logout"
          >
            <Icon name="logout" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
