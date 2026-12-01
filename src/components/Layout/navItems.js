// src/components/Layout/navItems.js
// Navigation items with the roles allowed to see them
export const navigationItems = [
  {
    name: "Dashboard",
    href: "/manager/dashboard",
    icon: "dashboard",
    section: "Overview",
    roles: ["admin", "manager", "viewer"],
  },
  {
    name: "Conversations",
    href: "/manager/conversations",
    icon: "chat",
    section: "Overview",
    roles: ["admin", "manager", "viewer"],
  },
  {
    name: "Message Analytics",
    href: "/manager/message-analytics",
    icon: "mail",
    section: "Overview",
    roles: ["admin", "manager"],
  },
  {
    name: "Queue Dashboard",
    href: "/manager/queue-dashboard",
    icon: "queue",
    section: "Overview",
    roles: ["admin"],
  },
  {
    name: "Operators",
    href: "/manager/operators",
    icon: "users",
    section: "Team",
    roles: ["admin", "manager"],
  },
  {
    name: "Managers",
    href: "/manager/managers",
    icon: "briefcase",
    section: "Team",
    roles: ["admin"],
  },
  {
    name: "Reports",
    href: "/manager/reports",
    icon: "flag",
    section: "Safety",
    roles: ["admin"],
  },
  {
    name: "Blocked Profiles",
    href: "/manager/blocked-profiles",
    icon: "ban",
    section: "Safety",
    roles: ["admin"],
  },
  {
    name: "Security Alerts",
    href: "/manager/security-alerts",
    icon: "shield",
    section: "Safety",
    roles: ["admin"],
  },
];
