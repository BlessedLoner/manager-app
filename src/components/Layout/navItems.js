// src/components/Layout/navItems.js
// Navigation items with the roles allowed to see them.
// "supervisor" is above "admin" and sees everything an admin sees.
export const navigationItems = [
  {
    name: "Dashboard",
    href: "/manager/dashboard",
    icon: "dashboard",
    section: "Overview",
    roles: ["supervisor", "admin", "manager", "viewer"],
  },
  {
    name: "Conversations",
    href: "/manager/conversations",
    icon: "chat",
    section: "Overview",
    roles: ["supervisor", "admin", "manager", "viewer"],
  },
  {
    name: "Message Analytics",
    href: "/manager/message-analytics",
    icon: "mail",
    section: "Overview",
    roles: ["supervisor", "admin", "manager"],
  },
  {
    name: "Queue Dashboard",
    href: "/manager/queue-dashboard",
    icon: "queue",
    section: "Overview",
    roles: ["supervisor", "admin"],
  },
  {
    name: "Profile Review",
    href: "/manager/profile-review",
    icon: "userCheck",
    section: "Profiles",
    roles: ["supervisor"],
    badge: "pendingProfiles",
  },
  {
    name: "Queue control",
    href: "/manager/queue-control",
    icon: "pause",
    section: "Supervisor",
    roles: ["supervisor"],
  },
  {
    name: "Teams & access",
    href: "/manager/manager-access",
    icon: "sliders",
    section: "Supervisor",
    roles: ["supervisor"],
  },
  {
    // Supervisors see every manager's thread; everyone else has one thread
    // with the supervisors.
    name: "Supervisor chat",
    supervisorName: "Manager chats",
    href: "/manager/staff-chat",
    icon: "messages",
    section: "Team",
    roles: ["supervisor", "admin", "manager", "viewer"],
    badge: "staffChatUnread",
  },
  {
    name: "Operators",
    href: "/manager/operators",
    icon: "users",
    section: "Team",
    roles: ["supervisor", "admin", "manager"],
  },
  {
    name: "Managers",
    href: "/manager/managers",
    icon: "briefcase",
    section: "Team",
    roles: ["supervisor", "admin"],
    // Hidden when a supervisor turned off "Can see the Managers list"
    hideUnless: "can_see_managers",
  },
  {
    name: "Reports",
    href: "/manager/reports",
    icon: "flag",
    section: "Safety",
    roles: ["supervisor", "admin"],
  },
  {
    name: "Blocked Profiles",
    href: "/manager/blocked-profiles",
    icon: "ban",
    section: "Safety",
    roles: ["supervisor", "admin"],
  },
  {
    name: "Security Alerts",
    href: "/manager/security-alerts",
    icon: "shield",
    section: "Safety",
    roles: ["supervisor", "admin"],
  },
];
